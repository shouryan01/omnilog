'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ACTIVE_MEDIA_TYPES,
  type ActiveMediaType,
  type TimelineYearGroup,
} from '@/shared/types';
import { getTimeline } from '@/lib/api';
import { formatFuzzyDate, MEDIA_TYPE_PLURAL_LABELS } from '@/lib/format';
import { useLibraryBus } from '@/lib/library-bus';
import { EmptyState } from '@/components/EmptyState';
import { MediaSkeleton } from '@/components/MediaSkeleton';
import { StarRatingDisplay } from '@/components/StarRating';
import { MediaTypeBadge } from '@/components/StatusBadge';

export default function TimelinePage() {
  const { version } = useLibraryBus();
  const [type, setType] = useState<ActiveMediaType | 'all'>('all');
  const [groups, setGroups] = useState<TimelineYearGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getTimeline(type)
      .then((data) => {
        if (!cancelled) setGroups(data);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [type, version]);

  const totalCompleted = groups.reduce((sum, g) => sum + g.count, 0);

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--text)]">
            Timeline
          </h1>
          <p className="mt-1 text-xs text-[var(--text-subtle)]">
            {totalCompleted} completed {totalCompleted === 1 ? 'log' : 'logs'} grouped
            by year and month (supports exact, month, and year-only dates).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setType('all')}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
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
              onClick={() => setType(mediaType)}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                type === mediaType
                  ? 'border-[var(--text)] bg-[var(--text)] text-[var(--bg)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text)]'
              }`}
            >
              {MEDIA_TYPE_PLURAL_LABELS[mediaType]}
            </button>
          ))}
        </div>
      </div>

      {/* Groups */}
      {loading ? (
        <div className="flex flex-col gap-6">
          {[1, 2].map((i) => (
            <div key={i} className="h-32 rounded-2xl skeleton-surface" />
          ))}
        </div>
      ) : groups.length === 0 ? (
        <EmptyState
          title="No completed entries for this filter"
          description="Finish a game, movie, show, or book to populate your chronological log."
        />
      ) : (
        <div className="flex flex-col gap-12">
          {groups.map((yearGroup) => (
            <section key={yearGroup.year} className="relative flex flex-col gap-6">
              <div className="flex items-center gap-3 border-b border-[var(--border)] pb-2.5">
                <h2 className="text-xl font-semibold tracking-tight tabular-nums text-[var(--text)]">
                  {yearGroup.year}
                </h2>
                <span className="rounded-full bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--text-muted)]">
                  {yearGroup.count} {yearGroup.count === 1 ? 'log' : 'logs'}
                </span>
              </div>

              <div className="relative flex flex-col gap-7 pl-4 sm:pl-6 before:absolute before:top-2 before:bottom-2 before:left-1 before:w-px before:bg-[var(--border-strong)] sm:before:left-2">
                {yearGroup.months.map((monthGroup) => (
                  <div
                    key={monthGroup.monthKey}
                    className="relative grid gap-4 md:grid-cols-[140px_1fr]"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 -left-[15px] h-2.5 w-2.5 rounded-full border-2 border-[var(--text-muted)] bg-[var(--bg)] sm:-left-[20px]"
                    />
                    <div className="pt-0.5">
                      <h3 className="text-xs font-semibold tracking-wider text-[var(--text-muted)] uppercase">
                        {monthGroup.label}
                      </h3>
                    </div>

                    <ul className="flex flex-col divide-y divide-[var(--border)] rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4">
                      {monthGroup.items.map((item) => {
                        const dateLabel = formatFuzzyDate(
                          item.completedAt,
                          item.completedPrecision,
                        );
                        return (
                          <li key={item.id}>
                            <Link
                              href={`/item/${item.slug}`}
                              className="group flex items-start gap-4 py-4"
                            >
                              <MediaSkeleton
                                mediaType={item.mediaType}
                                variant="thumb"
                              />
                              <div className="flex min-w-0 flex-1 flex-col gap-1">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex min-w-0 items-center gap-2">
                                    <span className="truncate text-sm font-semibold tracking-tight text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
                                      {item.title}
                                    </span>
                                    <MediaTypeBadge mediaType={item.mediaType} />
                                  </div>
                                  {dateLabel && (
                                    <span className="shrink-0 text-[11px] tabular-nums text-[var(--text-subtle)]">
                                      {dateLabel}
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-muted)]">
                                  <span>
                                    {item.subtitleOrCreator ?? '—'}
                                    {item.releaseYear
                                      ? ` · ${item.releaseYear}`
                                      : ''}
                                  </span>
                                  <StarRatingDisplay
                                    halfStars={item.ratingHalfStars}
                                  />
                                </div>
                                {item.notes && (
                                  <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-subtle)]">
                                    {item.notes}
                                  </p>
                                )}
                              </div>
                            </Link>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
