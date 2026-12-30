'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import {
  ACTIVE_MEDIA_TYPES,
  SORT_OPTIONS,
  TRACKING_STATUSES,
  type ActiveMediaType,
  type PublicItem,
  type SortOption,
  type TrackingStatus,
} from '@/shared/types';
import { listItems } from '@/lib/api';
import {
  getStatusLabel,
  MEDIA_TYPE_PLURAL_LABELS,
  SORT_LABELS,
} from '@/lib/format';
import { useLibraryBus } from '@/lib/library-bus';
import { EmptyState } from '@/components/EmptyState';
import { PosterCard } from '@/components/PosterCard';

function parseType(value: string | null): ActiveMediaType | 'all' {
  if (value && (ACTIVE_MEDIA_TYPES as readonly string[]).includes(value)) {
    return value as ActiveMediaType;
  }
  return 'all';
}

function parseStatus(value: string | null): TrackingStatus | 'all' {
  if (value && (TRACKING_STATUSES as readonly string[]).includes(value)) {
    return value as TrackingStatus;
  }
  return 'all';
}

function parseSort(value: string | null): SortOption {
  if (value && (SORT_OPTIONS as readonly string[]).includes(value)) {
    return value as SortOption;
  }
  return 'updated';
}

function LibraryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { version } = useLibraryBus();

  const [type, setType] = useState<ActiveMediaType | 'all'>(() =>
    parseType(searchParams.get('type')),
  );
  const [status, setStatus] = useState<TrackingStatus | 'all'>(() =>
    parseStatus(searchParams.get('status')),
  );
  const [sort, setSort] = useState<SortOption>(() =>
    parseSort(searchParams.get('sort')),
  );
  const [query, setQuery] = useState(() => searchParams.get('q') ?? '');
  const [items, setItems] = useState<PublicItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setType(parseType(searchParams.get('type')));
    setStatus(parseStatus(searchParams.get('status')));
    setSort(parseSort(searchParams.get('sort')));
    setQuery(searchParams.get('q') ?? '');
  }, [searchParams]);

  function updateUrl(next: {
    type?: ActiveMediaType | 'all';
    status?: TrackingStatus | 'all';
    sort?: SortOption;
    q?: string;
  }) {
    const params = new URLSearchParams();
    const nextType = next.type ?? type;
    const nextStatus = next.status ?? status;
    const nextSort = next.sort ?? sort;
    const nextQ = next.q !== undefined ? next.q : query;

    if (nextType !== 'all') params.set('type', nextType);
    if (nextStatus !== 'all') params.set('status', nextStatus);
    if (nextSort !== 'updated') params.set('sort', nextSort);
    if (nextQ.trim()) params.set('q', nextQ.trim());

    const qs = params.toString();
    router.replace(qs ? `/library?${qs}` : '/library', { scroll: false });
  }

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    listItems({
      type,
      status,
      q: query,
      sort,
      limit: 100,
    })
      .then((res) => {
        if (!cancelled) {
          setItems(res.items);
          setTotal(res.total);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [type, status, query, sort, version]);

  const hasFilters = type !== 'all' || status !== 'all' || query.trim() !== '';

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
          Library
        </h1>
        <p className="text-xs text-[var(--text-subtle)]">
          {total} {total === 1 ? 'item' : 'items'}
          {type !== 'all' ? ` in ${MEDIA_TYPE_PLURAL_LABELS[type]}` : ''}
          {status !== 'all' ? ` · ${getStatusLabel(status, type)}` : ''}
        </p>
      </div>

      {/* Type filter pills */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setType('all');
            updateUrl({ type: 'all' });
          }}
          className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
            type === 'all'
              ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
          }`}
        >
          All
        </button>

        {ACTIVE_MEDIA_TYPES.map((mediaType) => (
          <button
            key={mediaType}
            type="button"
            onClick={() => {
              setType(mediaType);
              updateUrl({ type: mediaType });
            }}
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
              type === mediaType
                ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
                : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
            }`}
          >
            {MEDIA_TYPE_PLURAL_LABELS[mediaType]}
          </button>
        ))}

        <span
          aria-disabled="true"
          title="Music tracking is planned for a future release"
          className="cursor-not-allowed rounded-full border border-dashed border-[var(--border-strong)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-subtle)] opacity-70"
        >
          Music · Soon
        </span>
      </div>

      {/* Status tabs + Search + Sort */}
      <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => {
              setStatus('all');
              updateUrl({ status: 'all' });
            }}
            className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              status === 'all'
                ? 'bg-[var(--surface-subtle)] text-[var(--text)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            All Statuses
          </button>
          {TRACKING_STATUSES.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => {
                setStatus(s);
                updateUrl({ status: s });
              }}
              className={`shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                status === s
                  ? 'bg-[var(--surface-subtle)] text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              {getStatusLabel(s, type)}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-subtle)]" />
            <input
              type="search"
              value={query}
              onChange={(event) => {
                const value = event.target.value;
                setQuery(value);
                updateUrl({ q: value });
              }}
              placeholder="Search title, creator, genre…"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-1.5 pr-8 pl-8.5 text-xs text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none transition-colors focus:border-[var(--accent)]"
            />
            {query && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  updateUrl({ q: '' });
                }}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-subtle)] hover:text-[var(--text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <label className="flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text-subtle)]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <select
              aria-label="Sort items"
              value={sort}
              onChange={(event) => {
                const next = event.target.value as SortOption;
                setSort(next);
                updateUrl({ sort: next });
              }}
              className="bg-transparent text-xs font-medium text-[var(--text)] outline-none"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {SORT_LABELS[option]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {/* Poster grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="flex flex-col gap-2.5">
              <div className="aspect-[2/3] rounded-xl skeleton-surface" />
              <div className="h-3.5 w-3/4 rounded skeleton-surface" />
              <div className="h-3 w-1/2 rounded skeleton-surface" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No matching logs found"
          description="Try broadening your filters or search query to see more of your archive."
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setType('all');
                  setStatus('all');
                  setQuery('');
                  router.replace('/library', { scroll: false });
                }}
                className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-1.5 text-xs font-medium text-[var(--text)] transition-colors hover:border-[var(--border-strong)]"
              >
                Clear filters
              </button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item) => (
            <PosterCard
              key={item.id}
              item={item}
              showStatus={status === 'all'}
              showDate={sort === 'completed'}
              showRating
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function LibraryPage() {
  return (
    <Suspense
      fallback={
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {Array.from({ length: 10 }).map((_, index) => (
            <div key={index} className="aspect-[2/3] rounded-xl skeleton-surface" />
          ))}
        </div>
      }
    >
      <LibraryContent />
    </Suspense>
  );
}
