import Link from 'next/link';
import type { PublicItem } from '@/shared/types';
import { formatFuzzyDate } from '@/lib/format';
import { MediaSkeleton } from './MediaSkeleton';
import { StarRatingDisplay } from './StarRating';
import { StatusBadge } from './StatusBadge';

interface PosterCardProps {
  item: PublicItem;
  showStatus?: boolean;
  showDate?: boolean;
  showRating?: boolean;
  className?: string;
}

export function PosterCard({
  item,
  showStatus = false,
  showDate = false,
  showRating = true,
  className = '',
}: PosterCardProps) {
  const completedLabel = formatFuzzyDate(
    item.completedAt,
    item.completedPrecision,
  );

  return (
    <Link
      href={`/item/${item.slug}`}
      className={`group flex flex-col gap-2.5 outline-none ${className}`}
    >
      <div className="relative overflow-hidden rounded-lg transition-all duration-200 ease-out group-hover:-translate-y-0.5 group-hover:scale-[1.015] group-hover:shadow-lg group-hover:shadow-black/15 dark:group-hover:shadow-black/50 group-focus-visible:ring-2 group-focus-visible:ring-[var(--text)] group-focus-visible:ring-offset-2 group-focus-visible:ring-offset-[var(--bg)]">
        <MediaSkeleton
          mediaType={item.mediaType}
          title={item.title}
          className="transition-colors duration-200 group-hover:border-[var(--border-strong)]"
        />
      </div>

      <div className="flex min-w-0 flex-col gap-1 px-0.5">
        <h3 className="truncate text-[13px] font-medium tracking-tight text-[var(--text)] transition-colors group-hover:text-[var(--accent-strong)]">
          {item.title}
        </h3>
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="truncate">
            {item.subtitleOrCreator ?? item.releaseYear ?? '—'}
          </span>
          {item.releaseYear && item.subtitleOrCreator && (
            <span className="shrink-0 tabular-nums text-[var(--text-subtle)]">
              {item.releaseYear}
            </span>
          )}
        </div>
        {(showStatus || (showRating && item.ratingHalfStars !== null) || (showDate && completedLabel)) && (
          <div className="mt-0.5 flex flex-wrap items-center justify-between gap-2">
            {showStatus && (
              <StatusBadge status={item.status} mediaType={item.mediaType} />
            )}
            {showRating && item.ratingHalfStars !== null && (
              <StarRatingDisplay halfStars={item.ratingHalfStars} />
            )}
            {showDate && completedLabel && (
              <span className="text-[11px] tabular-nums text-[var(--text-subtle)]">
                {completedLabel}
              </span>
            )}
          </div>
        )}
      </div>
    </Link>
  );
}
