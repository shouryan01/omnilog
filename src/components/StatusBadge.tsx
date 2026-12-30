import type { MediaType, TrackingStatus } from '@/shared/types';
import { getStatusLabel, MEDIA_TYPE_LABELS } from '@/lib/format';

const STATUS_DOT: Record<TrackingStatus, string> = {
  in_progress: 'bg-[var(--active)]',
  completed: 'bg-[var(--completed)]',
  backlog: 'bg-zinc-400 dark:bg-zinc-500',
  paused: 'bg-sky-500 dark:bg-sky-400',
  dropped: 'bg-zinc-600 dark:bg-zinc-600',
};

export function StatusBadge({
  status,
  mediaType,
  className = '',
}: {
  status: TrackingStatus;
  mediaType?: MediaType | 'all';
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-muted)] ${className}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${STATUS_DOT[status]}`} />
      {getStatusLabel(status, mediaType)}
    </span>
  );
}

export function MediaTypeBadge({
  mediaType,
  className = '',
}: {
  mediaType: MediaType;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-[var(--text-muted)] uppercase ${className}`}
    >
      {MEDIA_TYPE_LABELS[mediaType]}
    </span>
  );
}
