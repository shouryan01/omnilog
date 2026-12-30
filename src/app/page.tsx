'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, RotateCcw } from 'lucide-react';
import {
  ACTIVE_MEDIA_TYPES,
  type PublicItem,
  type PublicSummary,
} from '@/shared/types';
import { getSummary, listItems, resetPreviewData } from '@/lib/api';
import {
  formatFuzzyDate,
  MEDIA_TYPE_PLURAL_LABELS,
} from '@/lib/format';
import { useLibraryBus } from '@/lib/library-bus';
import { EmptyState } from '@/components/EmptyState';
import { MediaSkeleton } from '@/components/MediaSkeleton';
import { PosterCard } from '@/components/PosterCard';
import { StarRatingDisplay } from '@/components/StarRating';
import { MediaTypeBadge, StatusBadge } from '@/components/StatusBadge';

export default function HomePage() {
  const { version, bump } = useLibraryBus();
  const [summary, setSummary] = useState<PublicSummary | null>(null);
  const [backlog, setBacklog] = useState<PublicItem[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      getSummary(),
      listItems({ status: 'backlog', sort: 'updated', limit: 5 }),
    ]).then(([sum, bl]) => {
      if (!cancelled) {
        setSummary(sum);
        setBacklog(bl.items);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [version]);

  if (!summary) {
    return (
      <div className="flex flex-col gap-10">
        <div className="h-8 w-64 rounded-lg skeleton-surface" />
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl skeleton-surface" />
          ))}
        </div>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="aspect-[2/3] rounded-xl skeleton-surface" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-12">
      {/* Currently Consuming — straight to your media, above the fold */}
      <section className="flex flex-col gap-5">
        <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-2xl font-semibold leading-none tracking-tight text-[var(--text)]">
                Right now
              </h1>
              <p className="mt-1.5 text-xs tabular-nums text-[var(--text-subtle)]">
                {summary.counts.byStatus.in_progress} active ·{' '}
                {summary.counts.byStatus.completed} finished ·{' '}
                {summary.counts.byStatus.backlog} queued
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {ACTIVE_MEDIA_TYPES.map((type) => (
              <Link
                key={type}
                href={`/library?type=${type}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                <span>{MEDIA_TYPE_PLURAL_LABELS[type]}</span>
                <span className="tabular-nums text-[var(--text-subtle)]">
                  {summary.counts.byType[type]}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {summary.now.length === 0 ? (
          <EmptyState
            title="Nothing active right now"
            description="Mark a game, movie, show, or book as active to keep it pinned at the top."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {summary.now.map((item) => {
              const startedLabel = formatFuzzyDate(
                item.startedAt,
                item.startedPrecision,
              );
              return (
                <Link
                  key={item.id}
                  href={`/item/${item.slug}`}
                  className="group flex gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--border-strong)]"
                >
                  <div className="w-24 shrink-0">
                    <MediaSkeleton
                      mediaType={item.mediaType}
                      title={item.title}
                      showLabel={false}
                      className="rounded-lg p-2"
                    />
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col justify-between gap-2 py-0.5">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <MediaTypeBadge mediaType={item.mediaType} />
                        <StatusBadge
                          status={item.status}
                          mediaType={item.mediaType}
                        />
                      </div>
                      <h2 className="truncate text-base font-semibold tracking-tight text-[var(--text)] transition-colors group-hover:text-[var(--accent)]">
                        {item.title}
                      </h2>
                      <p className="truncate text-xs text-[var(--text-muted)]">
                        {item.subtitleOrCreator ?? '—'}
                        {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                      </p>
                      {item.notes && (
                        <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-subtle)]">
                          &ldquo;{item.notes}&rdquo;
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      {item.ratingHalfStars !== null ? (
                        <StarRatingDisplay halfStars={item.ratingHalfStars} />
                      ) : (
                        <span className="text-[11px] text-[var(--text-subtle)]">
                          Unrated
                        </span>
                      )}
                      {startedLabel && (
                        <span className="text-[11px] tabular-nums text-[var(--text-subtle)]">
                          Since {startedLabel}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* Recently Completed */}
      <section className="flex flex-col gap-5">
        <div className="flex items-baseline justify-between gap-4">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold tracking-tight text-[var(--text)]">
              Recently finished
            </h2>
          </div>
          <Link
            href="/timeline"
            className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
          >
            Full timeline
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {summary.recent.length === 0 ? (
          <EmptyState
            title="Nothing finished yet"
            description="Completed entries show up here with finish dates and half-star ratings."
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 md:grid-cols-4">
            {summary.recent.map((item) => (
              <PosterCard
                key={item.id}
                item={item}
                showDate
                showRating
              />
            ))}
          </div>
        )}
      </section>

      {/* Up Next / Backlog */}
      {backlog.length > 0 && (
        <section className="flex flex-col gap-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-base font-semibold tracking-tight text-[var(--text)]">
              Up next
            </h2>
            <Link
              href="/library?status=backlog"
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
            >
              All queued ({summary.counts.byStatus.backlog})
              <ArrowRight className="h-3 w-3" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-5">
            {backlog.map((item) => (
              <PosterCard
                key={item.id}
                item={item}
                showRating={false}
              />
            ))}
          </div>
        </section>
      )}

      {/* Subtle footer utility strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-5 text-xs text-[var(--text-subtle)]">
        <span className="tabular-nums">
          {summary.counts.total} total logs ·{' '}
          {summary.counts.byStatus.paused} paused ·{' '}
          {summary.counts.byStatus.dropped} dropped
        </span>
        <button
          type="button"
          onClick={() => {
            resetPreviewData();
            bump();
          }}
          className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--text-subtle)] transition-colors hover:text-[var(--text)]"
        >
          <RotateCcw className="h-3 w-3" />
          Reset demo data
        </button>
      </div>
    </div>
  );
}
