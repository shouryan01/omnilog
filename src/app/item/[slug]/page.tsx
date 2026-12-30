'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import {
  TRACKING_STATUSES,
  type PublicItem,
  type TrackingStatus,
} from '@/shared/types';
import { deleteItem, getItemByIdOrSlug, updateItem } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  formatFuzzyDate,
  formatRuntime,
  getCreatorRoleLabel,
  getStatusLabel,
  SOURCE_LABELS,
} from '@/lib/format';
import { useLibraryBus } from '@/lib/library-bus';
import { EmptyState } from '@/components/EmptyState';
import { MediaSkeleton } from '@/components/MediaSkeleton';
import { StarRatingDisplay, StarRatingPicker } from '@/components/StarRating';
import { MediaTypeBadge, StatusBadge } from '@/components/StatusBadge';

export default function ItemDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const router = useRouter();
  const { authenticated } = useAuth();
  const { version, bump } = useLibraryBus();

  const [item, setItem] = useState<PublicItem | null | undefined>(undefined);

  // Editable owner fields
  const [status, setStatus] = useState<TrackingStatus>('backlog');
  const [rating, setRating] = useState<number | null>(null);
  const [startedAt, setStartedAt] = useState('');
  const [completedAt, setCompletedAt] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getItemByIdOrSlug(slug).then((data) => {
      if (cancelled) return;
      setItem(data);
      if (data) {
        setStatus(data.status);
        setRating(data.ratingHalfStars);
        setStartedAt(data.startedAt ?? '');
        setCompletedAt(data.completedAt ?? '');
        setNotes(data.notes ?? '');
      }
    });
    return () => {
      cancelled = true;
    };
  }, [slug, version]);

  if (item === undefined) {
    return (
      <div className="flex flex-col gap-6">
        <div className="aspect-[21/9] w-full rounded-2xl skeleton-surface" />
        <div className="grid gap-8 md:grid-cols-[240px_1fr]">
          <div className="aspect-[2/3] rounded-xl skeleton-surface" />
          <div className="flex flex-col gap-4">
            <div className="h-10 w-64 rounded-lg skeleton-surface" />
            <div className="h-24 w-full rounded-lg skeleton-surface" />
          </div>
        </div>
      </div>
    );
  }

  if (item === null) {
    return (
      <EmptyState
        title="Item not found"
        description="This entry may have been removed or the URL slug doesn't exist."
        action={
          <Link
            href="/library"
            className="rounded-full bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)]"
          >
            Return to Library
          </Link>
        }
      />
    );
  }

  const currentItem = item;
  const startedFormatted = formatFuzzyDate(
    currentItem.startedAt,
    currentItem.startedPrecision,
  );
  const completedFormatted = formatFuzzyDate(
    currentItem.completedAt,
    currentItem.completedPrecision,
  );

  const metaPairs: Array<{ label: string; value: string }> = [];
  if (currentItem.subtitleOrCreator) {
    metaPairs.push({
      label: getCreatorRoleLabel(currentItem.mediaType),
      value: currentItem.subtitleOrCreator,
    });
  }
  if (currentItem.releaseYear) {
    metaPairs.push({ label: 'Year', value: String(currentItem.releaseYear) });
  }
  const runtime = formatRuntime(currentItem.extra?.runtimeMinutes);
  if (runtime) metaPairs.push({ label: 'Runtime', value: runtime });
  if (currentItem.extra?.seasons) {
    metaPairs.push({
      label: 'Seasons',
      value: String(currentItem.extra.seasons),
    });
  }
  if (currentItem.extra?.episodes) {
    metaPairs.push({
      label: 'Episodes',
      value: String(currentItem.extra.episodes),
    });
  }
  if (currentItem.extra?.pages) {
    metaPairs.push({
      label: 'Pages',
      value: String(currentItem.extra.pages),
    });
  }
  if (currentItem.extra?.platforms?.length) {
    metaPairs.push({
      label: 'Platforms',
      value: currentItem.extra.platforms.join(', '),
    });
  }
  if (currentItem.extra?.studioOrPublisher) {
    metaPairs.push({
      label:
        currentItem.mediaType === 'book'
          ? 'Publisher'
          : currentItem.mediaType === 'game'
            ? 'Publisher'
            : 'Studio / Network',
      value: currentItem.extra.studioOrPublisher,
    });
  }
  if (currentItem.extra?.isbn) {
    metaPairs.push({ label: 'ISBN', value: currentItem.extra.isbn });
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSavedNotice(false);

    const trimmedStarted = startedAt.trim();
    const trimmedCompleted = completedAt.trim();
    const dateRegex = /^\d{4}(-\d{2}(-\d{2})?)?$/;

    if (trimmedStarted && !dateRegex.test(trimmedStarted)) {
      setError('Started date must be YYYY, YYYY-MM, or YYYY-MM-DD.');
      return;
    }
    if (trimmedCompleted && !dateRegex.test(trimmedCompleted)) {
      setError('Completed date must be YYYY, YYYY-MM, or YYYY-MM-DD.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateItem(currentItem.id, {
        status,
        ratingHalfStars: rating,
        startedAt: trimmedStarted || null,
        completedAt: trimmedCompleted || null,
        notes: notes.trim() || null,
      });
      setItem(updated);
      setSavedNotice(true);
      bump();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save changes.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    const confirmed = window.confirm(
      `Remove "${currentItem.title}" from your Omnilog archive?`,
    );
    if (!confirmed) return;
    await deleteItem(currentItem.id);
    bump();
    router.push('/library');
  }

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/library"
        className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Library
      </Link>

      {/* Backdrop placeholder skeleton */}
      <MediaSkeleton
        mediaType={currentItem.mediaType}
        variant="backdrop"
        title={currentItem.title}
      />

      {/* Main split */}
      <div className="grid gap-8 md:grid-cols-[230px_1fr] lg:gap-10">
        {/* Left poster column */}
        <div className="flex flex-col gap-4">
          <div className="mx-auto w-48 md:mx-0 md:w-full">
            <MediaSkeleton
              mediaType={currentItem.mediaType}
              title={currentItem.title}
            />
          </div>

          {currentItem.externalUrl && (
            <a
              href={currentItem.externalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
            >
              View on {SOURCE_LABELS[currentItem.externalSource]}
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        {/* Right details column */}
        <div className="flex min-w-0 flex-col gap-7">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <MediaTypeBadge mediaType={currentItem.mediaType} />
              <StatusBadge
                status={currentItem.status}
                mediaType={currentItem.mediaType}
              />
              {currentItem.genres.map((genre) => (
                <span
                  key={genre}
                  className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-subtle)]"
                >
                  {genre}
                </span>
              ))}
            </div>

            <h1 className="text-3xl font-semibold leading-tight tracking-tight text-[var(--text)] sm:text-4xl">
              {currentItem.title}
            </h1>

            {currentItem.subtitleOrCreator && (
              <p className="text-sm text-[var(--text-muted)]">
                {getCreatorRoleLabel(currentItem.mediaType)}:{' '}
                <span className="font-medium text-[var(--text)]">
                  {currentItem.subtitleOrCreator}
                </span>
                {currentItem.releaseYear ? ` · ${currentItem.releaseYear}` : ''}
              </p>
            )}
          </div>

          {currentItem.overview && (
            <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
              {currentItem.overview}
            </p>
          )}

          {/* Metadata grid */}
          {metaPairs.length > 0 && (
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:grid-cols-3">
              {metaPairs.map((pair) => (
                <div key={pair.label} className="flex flex-col gap-0.5">
                  <dt className="text-[11px] font-medium text-[var(--text-subtle)] uppercase tracking-wider">
                    {pair.label}
                  </dt>
                  <dd className="text-sm font-medium text-[var(--text)]">
                    {pair.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {/* Tracking panel: read-only for visitors, inline editor for owner */}
          {authenticated ? (
            <form
              onSubmit={handleSave}
              className="flex flex-col gap-5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-[var(--text)]">
                    Owner Tracking
                  </h2>
                  <p className="text-xs text-[var(--text-subtle)]">
                    Update status, fuzzy dates, half-star rating &amp; personal notes.
                  </p>
                </div>
                {savedNotice && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    <Check className="h-3 w-3" />
                    Saved
                  </span>
                )}
              </div>

              {error && (
                <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Status
                  <select
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as TrackingStatus)
                    }
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
                  >
                    {TRACKING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {getStatusLabel(s, currentItem.mediaType)}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Rating
                  <div className="flex h-[38px] items-center">
                    <StarRatingPicker value={rating} onChange={setRating} />
                  </div>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Started (YYYY / YYYY-MM / YYYY-MM-DD)
                  <input
                    type="text"
                    value={startedAt}
                    onChange={(event) => setStartedAt(event.target.value)}
                    placeholder="e.g. 2026-11"
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm tabular-nums text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Completed (YYYY / YYYY-MM / YYYY-MM-DD)
                  <input
                    type="text"
                    value={completedAt}
                    onChange={(event) => setCompletedAt(event.target.value)}
                    placeholder="e.g. 2026-12-03"
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm tabular-nums text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                Personal notes
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Thoughts, highlights, or one-line takeaway…"
                  className="resize-y rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm leading-relaxed text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 px-3 py-2 text-xs font-medium text-rose-600 transition-colors hover:bg-rose-500/10 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[var(--text)] px-4 py-2 text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-60"
                >
                  {saving ? 'Saving…' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold tracking-tight text-[var(--text)]">
                  Log Summary
                </h2>
                <StarRatingDisplay
                  halfStars={currentItem.ratingHalfStars}
                  size="md"
                />
              </div>

              <div className="flex flex-wrap gap-6 text-xs text-[var(--text-muted)]">
                <div>
                  <span className="block text-[10px] font-medium tracking-wider text-[var(--text-subtle)] uppercase">
                    Started
                  </span>
                  <span className="mt-0.5 block font-medium tabular-nums text-[var(--text)]">
                    {startedFormatted ?? '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] font-medium tracking-wider text-[var(--text-subtle)] uppercase">
                    Completed
                  </span>
                  <span className="mt-0.5 block font-medium tabular-nums text-[var(--text)]">
                    {completedFormatted ?? '—'}
                  </span>
                </div>
              </div>

              {currentItem.notes ? (
                <blockquote className="border-l-2 border-[var(--accent)] pl-3.5 text-sm leading-relaxed text-[var(--text-muted)] italic">
                  {currentItem.notes}
                </blockquote>
              ) : (
                <p className="text-xs text-[var(--text-subtle)]">
                  No personal notes logged yet.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
