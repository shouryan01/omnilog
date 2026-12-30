import {
  createItemInputSchema,
  type ActiveMediaType,
  type CreateItemInput,
  type ListItemsParams,
  type ListItemsResponse,
  type MediaType,
  type PublicItem,
  type PublicSummary,
  type SearchCandidate,
  type TimelineYearGroup,
  type TrackingStatus,
  type UpdateItemInput,
  updateItemInputSchema,
} from '@/shared/types';
import { groupItemsByTimeline, inferDatePrecision, slugify } from './format';
import { DEMO_SITE_URL, MOCK_SEARCH_CATALOG, SEED_ITEMS } from './mockData';

const STORAGE_KEY = 'omnilog_preview_items_v1';

/**
 * Frontend-only repository implementing the exact API contract from SPEC.md.
 * When hooking up Next.js Route Handlers + Neon Postgres later, replace these
 * implementations with fetch('/api/...') calls.
 */

function readItems(): PublicItem[] {
  if (typeof window === 'undefined') {
    return SEED_ITEMS;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return SEED_ITEMS;
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) return parsed as PublicItem[];
    return SEED_ITEMS;
  } catch {
    return SEED_ITEMS;
  }
}

function writeItems(items: PublicItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors in preview mode
  }
}

export function resetPreviewData(): PublicItem[] {
  writeItems(SEED_ITEMS);
  return SEED_ITEMS;
}

export async function getSummary(): Promise<PublicSummary> {
  const items = readItems();
  const byType: Record<MediaType, number> = {
    game: 0,
    movie: 0,
    show: 0,
    book: 0,
    music: 0,
  };
  const byStatus: Record<TrackingStatus, number> = {
    backlog: 0,
    in_progress: 0,
    completed: 0,
    paused: 0,
    dropped: 0,
  };

  for (const item of items) {
    byType[item.mediaType] += 1;
    byStatus[item.status] += 1;
  }

  const now = items
    .filter((i) => i.status === 'in_progress')
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const recent = items
    .filter((i) => i.status === 'completed')
    .sort((a, b) => {
      const aDate = a.completedAt ?? '';
      const bDate = b.completedAt ?? '';
      if (aDate !== bDate) return bDate.localeCompare(aDate);
      return b.updatedAt.localeCompare(a.updatedAt);
    })
    .slice(0, 8);

  return {
    now,
    recent,
    counts: {
      byType,
      byStatus,
      total: items.length,
    },
    siteUrl: DEMO_SITE_URL,
  };
}

export async function listItems(
  params: ListItemsParams = {},
): Promise<ListItemsResponse> {
  const {
    type = 'all',
    status = 'all',
    q = '',
    sort = 'updated',
    limit = 50,
    offset = 0,
  } = params;

  const query = q.trim().toLowerCase();
  const filtered = readItems().filter((item) => {
    if (type !== 'all' && item.mediaType !== type) return false;
    if (status !== 'all' && item.status !== status) return false;
    if (query) {
      const haystack = [
        item.title,
        item.subtitleOrCreator ?? '',
        ...item.genres,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    return true;
  });

  filtered.sort((a, b) => {
    switch (sort) {
      case 'completed': {
        const aDate = a.completedAt ?? '';
        const bDate = b.completedAt ?? '';
        if (aDate !== bDate) return bDate.localeCompare(aDate);
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      case 'rating': {
        const aRating = a.ratingHalfStars ?? -1;
        const bRating = b.ratingHalfStars ?? -1;
        if (aRating !== bRating) return bRating - aRating;
        return b.updatedAt.localeCompare(a.updatedAt);
      }
      case 'title':
        return a.title.localeCompare(b.title);
      case 'year': {
        const aYear = a.releaseYear ?? 0;
        const bYear = b.releaseYear ?? 0;
        if (aYear !== bYear) return bYear - aYear;
        return a.title.localeCompare(b.title);
      }
      case 'updated':
      default:
        return b.updatedAt.localeCompare(a.updatedAt);
    }
  });

  const safeLimit = Math.min(Math.max(limit, 1), 200);
  const sliced = filtered.slice(offset, offset + safeLimit);

  return {
    items: sliced,
    total: filtered.length,
    limit: safeLimit,
    offset,
  };
}

export async function getItemByIdOrSlug(
  idOrSlug: string,
): Promise<PublicItem | null> {
  const items = readItems();
  return (
    items.find((item) => item.id === idOrSlug || item.slug === idOrSlug) ?? null
  );
}

export async function getTimeline(
  type: ActiveMediaType | 'all' = 'all',
): Promise<TimelineYearGroup[]> {
  const items = readItems().filter((item) =>
    type === 'all' ? true : item.mediaType === type,
  );
  return groupItemsByTimeline(items);
}

export async function searchProviders(
  type: ActiveMediaType,
  q: string,
): Promise<SearchCandidate[]> {
  const query = q.trim().toLowerCase();
  const byType = MOCK_SEARCH_CATALOG.filter((c) => c.mediaType === type);
  if (!query) return byType;
  return byType.filter((c) =>
    [c.title, c.subtitleOrCreator ?? '', ...c.genres]
      .join(' ')
      .toLowerCase()
      .includes(query),
  );
}

export async function createItem(input: CreateItemInput): Promise<PublicItem> {
  const parsed = createItemInputSchema.parse(input);
  const items = readItems();

  const source = parsed.externalSource ?? 'manual';
  const extId = parsed.externalId ?? null;

  if (extId) {
    const duplicate = items.find(
      (item) => item.externalSource === source && item.externalId === extId,
    );
    if (duplicate) {
      throw new Error(`"${duplicate.title}" is already in your library.`);
    }
  }

  let slug = slugify(parsed.title, parsed.releaseYear);
  let suffix = 2;
  while (items.some((item) => item.slug === slug)) {
    slug = `${slugify(parsed.title, parsed.releaseYear)}-${suffix}`;
    suffix += 1;
  }

  const nowIso = new Date().toISOString();
  const startedAt = parsed.startedAt ?? null;
  const completedAt =
    parsed.completedAt ??
    (parsed.status === 'completed' ? nowIso.slice(0, 10) : null);

  const newItem: PublicItem = {
    id: `item-${crypto.randomUUID().slice(0, 8)}`,
    slug,
    mediaType: parsed.mediaType,
    title: parsed.title,
    subtitleOrCreator: parsed.subtitleOrCreator ?? null,
    releaseYear: parsed.releaseYear ?? null,
    overview: parsed.overview ?? null,
    genres: parsed.genres ?? [],
    coverUrl: null, // Intentionally null in skeleton preview mode
    backdropUrl: null,
    externalSource: source,
    externalId: extId,
    externalUrl: parsed.externalUrl ?? null,
    extra: parsed.extra ?? null,
    status: parsed.status,
    ratingHalfStars: parsed.ratingHalfStars ?? null,
    startedAt,
    startedPrecision:
      parsed.startedPrecision ?? inferDatePrecision(startedAt),
    completedAt,
    completedPrecision:
      parsed.completedPrecision ?? inferDatePrecision(completedAt),
    notes: parsed.notes ?? null,
    createdAt: nowIso,
    updatedAt: nowIso,
    url: `${DEMO_SITE_URL}/item/${slug}`,
  };

  writeItems([newItem, ...items]);
  return newItem;
}

export async function updateItem(
  id: string,
  input: UpdateItemInput,
): Promise<PublicItem> {
  const parsed = updateItemInputSchema.parse(input);
  const items = readItems();
  const index = items.findIndex((item) => item.id === id);
  if (index === -1) {
    throw new Error('Item not found.');
  }

  const current = items[index];
  const nextStartedAt =
    parsed.startedAt !== undefined ? parsed.startedAt : current.startedAt;
  const nextCompletedAt =
    parsed.completedAt !== undefined ? parsed.completedAt : current.completedAt;

  const updated: PublicItem = {
    ...current,
    ...parsed,
    startedAt: nextStartedAt,
    startedPrecision:
      parsed.startedPrecision !== undefined
        ? parsed.startedPrecision
        : parsed.startedAt !== undefined
          ? inferDatePrecision(nextStartedAt)
          : current.startedPrecision,
    completedAt: nextCompletedAt,
    completedPrecision:
      parsed.completedPrecision !== undefined
        ? parsed.completedPrecision
        : parsed.completedAt !== undefined
          ? inferDatePrecision(nextCompletedAt)
          : current.completedPrecision,
    updatedAt: new Date().toISOString(),
  };

  const nextItems = [...items];
  nextItems[index] = updated;
  writeItems(nextItems);
  return updated;
}

export async function deleteItem(id: string): Promise<void> {
  const items = readItems();
  writeItems(items.filter((item) => item.id !== id));
}
