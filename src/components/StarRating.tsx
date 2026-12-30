'use client';

import { Star } from 'lucide-react';
import { formatRating } from '@/lib/format';

interface StarRatingDisplayProps {
  halfStars: number | null;
  size?: 'sm' | 'md';
  showValue?: boolean;
}

export function StarRatingDisplay({
  halfStars,
  size = 'sm',
  showValue = true,
}: StarRatingDisplayProps) {
  if (halfStars === null) return null;

  const iconClass = size === 'sm' ? 'h-3 w-3' : 'h-4 w-4';
  const stars = [1, 2, 3, 4, 5];

  return (
    <div
      className="inline-flex items-center gap-1"
      aria-label={`Rated ${formatRating(halfStars)} out of 5 stars`}
    >
      <div className="inline-flex items-center gap-0.5">
        {stars.map((starIndex) => {
          const filledAmount = Math.max(
            0,
            Math.min(1, (halfStars - (starIndex - 1) * 2) / 2),
          );
          return (
            <span key={starIndex} className={`relative inline-block ${iconClass}`}>
              <Star
                className={`${iconClass} text-[var(--border-strong)]`}
                strokeWidth={1.75}
              />
              {filledAmount > 0 && (
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${filledAmount * 100}%` }}
                >
                  <Star
                    className={`${iconClass} fill-[var(--rating)] text-[var(--rating)]`}
                    strokeWidth={1.75}
                  />
                </span>
              )}
            </span>
          );
        })}
      </div>
      {showValue && (
        <span
          className={`tabular-nums font-medium text-[var(--text-muted)] ${
            size === 'sm' ? 'text-[11px]' : 'text-xs'
          }`}
        >
          {formatRating(halfStars)}
        </span>
      )}
    </div>
  );
}

interface StarRatingPickerProps {
  value: number | null;
  onChange: (value: number | null) => void;
}

export function StarRatingPicker({ value, onChange }: StarRatingPickerProps) {
  const stars = [1, 2, 3, 4, 5];

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="inline-flex items-center gap-1">
        {stars.map((starIndex) => {
          const leftValue = starIndex * 2 - 1;
          const rightValue = starIndex * 2;
          const filledAmount = value
            ? Math.max(0, Math.min(1, (value - (starIndex - 1) * 2) / 2))
            : 0;

          return (
            <div key={starIndex} className="relative h-6 w-6">
              <Star
                className="h-6 w-6 text-[var(--border-strong)]"
                strokeWidth={1.6}
              />
              {filledAmount > 0 && (
                <span
                  className="pointer-events-none absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${filledAmount * 100}%` }}
                >
                  <Star
                    className="h-6 w-6 fill-[var(--rating)] text-[var(--rating)]"
                    strokeWidth={1.6}
                  />
                </span>
              )}
              <button
                type="button"
                aria-label={`Rate ${leftValue / 2} stars`}
                onClick={() => onChange(value === leftValue ? null : leftValue)}
                className="absolute inset-y-0 left-0 w-1/2 cursor-pointer"
              />
              <button
                type="button"
                aria-label={`Rate ${rightValue / 2} stars`}
                onClick={() => onChange(value === rightValue ? null : rightValue)}
                className="absolute inset-y-0 right-0 w-1/2 cursor-pointer"
              />
            </div>
          );
        })}
      </div>
      <span className="min-w-[2.5rem] text-xs font-medium tabular-nums text-[var(--text-muted)]">
        {value ? `${formatRating(value)} / 5` : 'Unrated'}
      </span>
      {value !== null && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-xs text-[var(--text-subtle)] underline-offset-2 hover:text-[var(--text)] hover:underline"
        >
          Clear
        </button>
      )}
    </div>
  );
}
