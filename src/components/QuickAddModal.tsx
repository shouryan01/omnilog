'use client';

import { useEffect, useState } from 'react';
import { Check, Loader2, Plus, Search, X } from 'lucide-react';
import {
  ACTIVE_MEDIA_TYPES,
  TRACKING_STATUSES,
  type ActiveMediaType,
  type SearchCandidate,
  type TrackingStatus,
} from '@/shared/types';
import { createItem, searchProviders } from '@/lib/api';
import {
  getCreatorRoleLabel,
  getStatusLabel,
  MEDIA_TYPE_PLURAL_LABELS,
  SOURCE_LABELS,
} from '@/lib/format';
import { useLibraryBus } from '@/lib/library-bus';
import { MediaSkeleton } from './MediaSkeleton';

type ModalTab = ActiveMediaType | 'manual';

export function QuickAddModal() {
  const { quickAddOpen, closeQuickAdd, bump } = useLibraryBus();
  const [tab, setTab] = useState<ModalTab>('movie');
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchCandidate[]>([]);
  const [loading, setLoading] = useState(false);
  const [initialStatus, setInitialStatus] = useState<TrackingStatus>('backlog');
  const [addingId, setAddingId] = useState<string | null>(null);
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  // Manual form state
  const [manualType, setManualType] = useState<ActiveMediaType>('movie');
  const [manualTitle, setManualTitle] = useState('');
  const [manualCreator, setManualCreator] = useState('');
  const [manualYear, setManualYear] = useState('');
  const [manualOverview, setManualOverview] = useState('');
  const [manualGenres, setManualGenres] = useState('');
  const [manualSuccess, setManualSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!quickAddOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeQuickAdd();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickAddOpen, closeQuickAdd]);

  useEffect(() => {
    if (!quickAddOpen || tab === 'manual') return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    searchProviders(tab, query)
      .then((data) => {
        if (!cancelled) setResults(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Search failed.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [quickAddOpen, tab, query]);

  if (!quickAddOpen) return null;

  async function handleAddCandidate(candidate: SearchCandidate) {
    setError(null);
    setAddingId(candidate.externalId);
    try {
      await createItem({
        mediaType: candidate.mediaType,
        title: candidate.title,
        subtitleOrCreator: candidate.subtitleOrCreator,
        releaseYear: candidate.releaseYear,
        overview: candidate.overview,
        genres: candidate.genres,
        externalSource: candidate.externalSource,
        externalId: candidate.externalId,
        externalUrl: candidate.externalUrl,
        extra: candidate.extra,
        status: initialStatus,
      });
      setAddedIds((prev) => ({
        ...prev,
        [`${candidate.externalSource}:${candidate.externalId}`]: true,
      }));
      bump();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item.');
    } finally {
      setAddingId(null);
    }
  }

  async function handleManualSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setManualSuccess(null);
    const trimmedYear = manualYear.trim();
    const parsedYear = trimmedYear ? Number(trimmedYear) : null;
    if (
      parsedYear !== null &&
      (!Number.isInteger(parsedYear) || parsedYear < 1800 || parsedYear > 2100)
    ) {
      setError('Release year must be between 1800 and 2100.');
      return;
    }

    try {
      const created = await createItem({
        mediaType: manualType,
        title: manualTitle,
        subtitleOrCreator: manualCreator || null,
        releaseYear: parsedYear,
        overview: manualOverview || null,
        genres: manualGenres
          .split(',')
          .map((g) => g.trim())
          .filter(Boolean),
        externalSource: 'manual',
        status: initialStatus,
      });
      bump();
      setManualSuccess(`Added "${created.title}" to your library.`);
      setManualTitle('');
      setManualCreator('');
      setManualYear('');
      setManualOverview('');
      setManualGenres('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add item.');
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-12 backdrop-blur-xs sm:pt-20"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-add-title"
      onClick={closeQuickAdd}
    >
      <div
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <div>
            <h2
              id="quick-add-title"
              className="text-base font-semibold tracking-tight text-[var(--text)]"
            >
              Add to Omnilog
            </h2>
            <p className="text-xs text-[var(--text-subtle)]">
              Preview mode — searches mock provider results &amp; saves to localStorage.
            </p>
          </div>
          <button
            type="button"
            onClick={closeQuickAdd}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs + initial status */}
        <div className="flex flex-col gap-3 border-b border-[var(--border)] px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            {ACTIVE_MEDIA_TYPES.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setTab(type);
                  setError(null);
                  setManualSuccess(null);
                }}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  tab === type
                    ? 'bg-[var(--text)] text-[var(--bg)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                }`}
              >
                {MEDIA_TYPE_PLURAL_LABELS[type]}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setTab('manual');
                setError(null);
                setManualSuccess(null);
              }}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                tab === 'manual'
                  ? 'bg-[var(--text)] text-[var(--bg)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
              }`}
            >
              Manual
            </button>
          </div>

          <label className="flex shrink-0 items-center gap-2 text-xs text-[var(--text-muted)]">
            <span>Add as</span>
            <select
              value={initialStatus}
              onChange={(event) =>
                setInitialStatus(event.target.value as TrackingStatus)
              }
              className="rounded-lg border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 text-xs font-medium text-[var(--text)] outline-none focus:border-[var(--accent)]"
            >
              {TRACKING_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {getStatusLabel(status, tab === 'manual' ? manualType : tab)}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          {manualSuccess && (
            <div className="mb-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
              {manualSuccess}
            </div>
          )}

          {tab !== 'manual' ? (
            <div className="flex flex-col gap-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-subtle)]" />
                <input
                  type="search"
                  autoFocus
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder={`Search ${MEDIA_TYPE_PLURAL_LABELS[tab].toLowerCase()} (e.g. Arrival, Hollow Knight, Exhalation)...`}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--bg)] py-2.5 pr-4 pl-10 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none transition-colors focus:border-[var(--accent)]"
                />
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-10 text-sm text-[var(--text-subtle)]">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Searching…
                </div>
              ) : results.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[var(--border)] px-4 py-10 text-center text-sm text-[var(--text-muted)]">
                  No mock results matched &ldquo;{query}&rdquo;. Try another query or use the{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setManualType(tab);
                      setManualTitle(query);
                      setTab('manual');
                    }}
                    className="font-medium text-[var(--accent)] underline underline-offset-2"
                  >
                    Manual tab
                  </button>
                  .
                </div>
              ) : (
                <ul className="flex flex-col divide-y divide-[var(--border)]">
                  {results.map((candidate) => {
                    const key = `${candidate.externalSource}:${candidate.externalId}`;
                    const isAdded = Boolean(addedIds[key]);
                    const isAdding = addingId === candidate.externalId;

                    return (
                      <li
                        key={key}
                        className="flex items-center gap-3.5 py-3 first:pt-1 last:pb-1"
                      >
                        <MediaSkeleton
                          mediaType={candidate.mediaType}
                          variant="thumb"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline gap-2">
                            <span className="truncate text-sm font-medium text-[var(--text)]">
                              {candidate.title}
                            </span>
                            {candidate.releaseYear && (
                              <span className="shrink-0 text-xs tabular-nums text-[var(--text-subtle)]">
                                {candidate.releaseYear}
                              </span>
                            )}
                          </div>
                          <p className="truncate text-xs text-[var(--text-muted)]">
                            {candidate.subtitleOrCreator ?? 'Unknown creator'} ·{' '}
                            {SOURCE_LABELS[candidate.externalSource]}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={isAdded || isAdding}
                          onClick={() => handleAddCandidate(candidate)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                            isAdded
                              ? 'border border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                              : 'bg-[var(--text)] text-[var(--bg)] hover:opacity-90 disabled:opacity-60'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" />
                              Added
                            </>
                          ) : isAdding ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              Add
                            </>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="flex flex-col gap-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Media type
                  <select
                    value={manualType}
                    onChange={(event) =>
                      setManualType(event.target.value as ActiveMediaType)
                    }
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] outline-none focus:border-[var(--accent)]"
                  >
                    {ACTIVE_MEDIA_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {MEDIA_TYPE_PLURAL_LABELS[type]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Release year
                  <input
                    type="number"
                    min={1800}
                    max={2100}
                    value={manualYear}
                    onChange={(event) => setManualYear(event.target.value)}
                    placeholder="2026"
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                Title *
                <input
                  required
                  type="text"
                  value={manualTitle}
                  onChange={(event) => setManualTitle(event.target.value)}
                  placeholder="Enter a title"
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  {getCreatorRoleLabel(manualType)}
                  <input
                    type="text"
                    value={manualCreator}
                    onChange={(event) => setManualCreator(event.target.value)}
                    placeholder="Optional"
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                  Genres (comma-separated)
                  <input
                    type="text"
                    value={manualGenres}
                    onChange={(event) => setManualGenres(event.target.value)}
                    placeholder="Sci-Fi, Drama"
                    className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                Overview
                <textarea
                  rows={3}
                  value={manualOverview}
                  onChange={(event) => setManualOverview(event.target.value)}
                  placeholder="Short description or synopsis (optional)"
                  className="resize-none rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3 py-2 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
                />
              </label>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--text)] px-4 py-2 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
                >
                  <Plus className="h-4 w-4" />
                  Save Manual Entry
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
