import type {
  ActiveMediaType,
  DatePrecision,
  ExternalSource,
  MediaType,
  PublicItem,
  SortOption,
  TimelineYearGroup,
  TrackingStatus,
} from '@/shared/types';

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const MONTHS_LONG = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MEDIA_TYPE_LABELS: Record<MediaType, string> = {
  game: 'Game',
  movie: 'Movie',
  show: 'Show',
  book: 'Book',
  music: 'Music',
};

export const MEDIA_TYPE_PLURAL_LABELS: Record<MediaType, string> = {
  game: 'Games',
  movie: 'Movies',
  show: 'Shows',
  book: 'Books',
  music: 'Music',
};

export const STATUS_LABELS: Record<TrackingStatus, string> = {
  backlog: 'Backlog',
  in_progress: 'In Progress',
  completed: 'Completed',
  paused: 'Paused',
  dropped: 'Dropped',
};

export const SORT_LABELS: Record<SortOption, string> = {
  updated: 'Recently Updated',
  completed: 'Date Completed',
  rating: 'Highest Rated',
  title: 'Title (A–Z)',
  year: 'Release Year',
};

export const SOURCE_LABELS: Record<ExternalSource, string> = {
  tmdb: 'TMDB',
  igdb: 'IGDB',
  openlibrary: 'Open Library',
  googlebooks: 'Google Books',
  manual: 'Manual Entry',
};

export function getStatusLabel(
  status: TrackingStatus,
  mediaType?: MediaType | 'all',
): string {
  if (status === 'backlog') {
    if (mediaType === 'movie' || mediaType === 'show') return 'Watchlist';
    if (mediaType === 'book') return 'Readlist';
    return 'Backlog';
  }
  if (status === 'in_progress') {
    if (mediaType === 'movie' || mediaType === 'show') return 'Watching';
    if (mediaType === 'book') return 'Reading';
    if (mediaType === 'game') return 'Playing';
    return 'In Progress';
  }
  if (status === 'completed') {
    if (mediaType === 'movie' || mediaType === 'show') return 'Watched';
    if (mediaType === 'book') return 'Read';
    if (mediaType === 'game') return 'Finished';
    return 'Completed';
  }
  return STATUS_LABELS[status];
}

export function formatFuzzyDate(
  value: string | null,
  precision: DatePrecision | null,
): string | null {
  if (!value) return null;
  const parts = value.split('-');
  const year = parts[0];
  if (!year) return null;

  if (precision === 'year' || parts.length === 1) {
    return year;
  }

  const monthIdx = Number(parts[1]) - 1;
  const monthName = MONTHS_SHORT[monthIdx];
  if (!monthName) return year;

  if (precision === 'month' || parts.length === 2) {
    return `${monthName} ${year}`;
  }

  const day = Number(parts[2]);
  if (!Number.isFinite(day)) return `${monthName} ${year}`;
  return `${monthName} ${day}, ${year}`;
}

export function inferDatePrecision(value: string | null): DatePrecision | null {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return 'exact';
  if (/^\d{4}-\d{2}$/.test(value)) return 'month';
  if (/^\d{4}$/.test(value)) return 'year';
  return null;
}

export function formatRating(halfStars: number | null): string | null {
  if (halfStars === null) return null;
  const stars = halfStars / 2;
  return Number.isInteger(stars) ? `${stars}.0` : stars.toFixed(1);
}

export function slugify(title: string, releaseYear?: number | null): string {
  const base = title
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  if (releaseYear) return `${base || 'item'}-${releaseYear}`;
  return base || 'item';
}

export function getMediaAspectLabel(mediaType: MediaType): string {
  if (mediaType === 'music') return '1:1 Cover';
  return '2:3 Poster';
}

export function groupItemsByTimeline(items: PublicItem[]): TimelineYearGroup[] {
  const completed = items
    .filter((item) => item.status === 'completed')
    .sort((a, b) => {
      const aKey = a.completedAt ?? '';
      const bKey = b.completedAt ?? '';
      if (aKey !== bKey) return bKey.localeCompare(aKey);
      return b.updatedAt.localeCompare(a.updatedAt);
    });

  const yearMap = new Map<string, Map<string, PublicItem[]>>();

  for (const item of completed) {
    const year = item.completedAt ? item.completedAt.slice(0, 4) : 'Undated';
    let monthKey = `${year}-unknown`;
    if (
      item.completedAt &&
      item.completedPrecision !== 'year' &&
      item.completedAt.length >= 7
    ) {
      monthKey = item.completedAt.slice(0, 7);
    }

    if (!yearMap.has(year)) {
      yearMap.set(year, new Map());
    }
    const months = yearMap.get(year)!;
    if (!months.has(monthKey)) {
      months.set(monthKey, []);
    }
    months.get(monthKey)!.push(item);
  }

  return Array.from(yearMap.entries())
    .sort(([a], [b]) => {
      if (a === 'Undated') return 1;
      if (b === 'Undated') return -1;
      return b.localeCompare(a);
    })
    .map(([year, monthsMap]) => {
      const months = Array.from(monthsMap.entries())
        .sort(([a], [b]) => {
          const aUnknown = a.endsWith('-unknown');
          const bUnknown = b.endsWith('-unknown');
          if (aUnknown && !bUnknown) return 1;
          if (!aUnknown && bUnknown) return -1;
          return b.localeCompare(a);
        })
        .map(([monthKey, monthItems]) => {
          let label = year === 'Undated' ? 'No date recorded' : `Sometime in ${year}`;
          if (!monthKey.endsWith('-unknown')) {
            const monthIdx = Number(monthKey.slice(5, 7)) - 1;
            label = MONTHS_LONG[monthIdx] ?? monthKey;
          }
          return {
            monthKey,
            label,
            items: monthItems,
          };
        });

      const count = months.reduce((sum, group) => sum + group.items.length, 0);
      return { year, months, count };
    });
}

export function getCreatorRoleLabel(mediaType: ActiveMediaType | MediaType): string {
  switch (mediaType) {
    case 'movie':
      return 'Director';
    case 'show':
      return 'Creator';
    case 'game':
      return 'Developer';
    case 'book':
      return 'Author';
    case 'music':
      return 'Artist';
  }
}

export function formatRuntime(minutes?: number): string | null {
  if (!minutes) return null;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (!hrs) return `${mins}m`;
  if (!mins) return `${hrs}h`;
  return `${hrs}h ${mins}m`;
}
