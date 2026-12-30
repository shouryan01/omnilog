import { BookOpen, Clapperboard, Gamepad2, Music, Tv } from 'lucide-react';
import type { MediaType } from '@/shared/types';
import { getMediaAspectLabel, MEDIA_TYPE_LABELS } from '@/lib/format';

interface MediaSkeletonProps {
  mediaType: MediaType;
  variant?: 'poster' | 'backdrop' | 'thumb';
  title?: string;
  showLabel?: boolean;
  className?: string;
}

const TYPE_ICON: Record<MediaType, typeof Clapperboard> = {
  game: Gamepad2,
  movie: Clapperboard,
  show: Tv,
  book: BookOpen,
  music: Music,
};

/**
 * Sleek neutral skeleton placeholders preserving exact final aspect ratios
 * (2:3 posters, 21:9 backdrops, thumbs) until real CDN cover artwork drops in.
 */
export function MediaSkeleton({
  mediaType,
  variant = 'poster',
  title,
  showLabel = true,
  className = '',
}: MediaSkeletonProps) {
  const Icon = TYPE_ICON[mediaType];

  if (variant === 'thumb') {
    return (
      <div
        aria-hidden="true"
        className={`skeleton-surface flex aspect-[2/3] w-11 shrink-0 items-center justify-center rounded-md border border-[var(--border)] ${className}`}
      >
        <Icon className="h-4 w-4 text-[var(--text-subtle)]" strokeWidth={1.6} />
      </div>
    );
  }

  if (variant === 'backdrop') {
    return (
      <div
        aria-label={title ? `Backdrop placeholder for ${title}` : 'Backdrop placeholder'}
        className={`skeleton-surface relative flex aspect-[21/9] w-full items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] ${className}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[var(--bg)] via-transparent to-transparent opacity-90" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[var(--bg)]/50 via-transparent to-[var(--bg)]/50" />
        <div className="relative z-10 flex flex-col items-center gap-2 px-4 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface)]/75 backdrop-blur-md">
            <Icon className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.6} />
          </span>
          <span className="rounded-full border border-[var(--border)] bg-[var(--surface)]/70 px-2.5 py-0.5 text-[10px] font-medium tracking-wider text-[var(--text-subtle)] uppercase backdrop-blur-md">
            16:9 Backdrop
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      aria-label={title ? `Cover placeholder for ${title}` : 'Cover placeholder'}
      className={`skeleton-surface relative flex aspect-[2/3] w-full flex-col justify-between rounded-lg border border-[var(--border)] p-2.5 ${className}`}
    >
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/5 to-transparent dark:from-black/40" />

      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)]/70 backdrop-blur-md">
          <Icon className="h-3 w-3 text-[var(--text-muted)]" strokeWidth={1.75} />
        </span>
        {showLabel && (
          <span className="rounded bg-[var(--surface)]/70 px-1.5 py-0.5 text-[9px] font-semibold tracking-wider text-[var(--text-muted)] uppercase backdrop-blur-md">
            {MEDIA_TYPE_LABELS[mediaType]}
          </span>
        )}
      </div>

      {/* Minimal poster placeholder bars */}
      <div className="relative z-10 mt-auto flex flex-col gap-1.5 pb-1">
        <div className="h-1.5 w-3/4 rounded-full bg-[var(--skeleton-line)]/80" />
        <div className="flex items-center justify-between gap-2">
          <div className="h-1.5 w-1/3 rounded-full bg-[var(--skeleton-line)]/60" />
          <span className="text-[8px] font-medium tracking-wider text-[var(--text-subtle)] uppercase opacity-80">
            {getMediaAspectLabel(mediaType)}
          </span>
        </div>
      </div>
    </div>
  );
}
