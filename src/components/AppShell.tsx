'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Lock, LogOut, Moon, Plus, Sun } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';
import { useLibraryBus } from '@/lib/library-bus';
import { useTheme } from '@/lib/theme';
import { BeaverSlot } from './BeaverSlot';
import { QuickAddModal } from './QuickAddModal';

const NAV_ITEMS = [
  { href: '/', label: 'Home' },
  { href: '/library', label: 'Library' },
  { href: '/timeline', label: 'Timeline' },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const { authenticated, logout } = useAuth();
  const { openQuickAdd } = useLibraryBus();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/80 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="group flex items-center gap-2.5 text-[var(--text)] outline-none"
            >
              <BeaverSlot variant="logo" />
              <span className="text-sm font-semibold tracking-tight">
                Omnilog
              </span>
            </Link>

            <nav aria-label="Primary navigation" className="flex items-center gap-0.5">
              {NAV_ITEMS.map((item) => {
                const isActive =
                  item.href === '/'
                    ? pathname === '/'
                    : pathname.startsWith(item.href);

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--surface-subtle)] text-[var(--text)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {authenticated && (
              <button
                type="button"
                onClick={openQuickAdd}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text)] px-3 py-1.5 text-xs font-semibold text-[var(--bg)] transition-opacity hover:opacity-90"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            )}

            <div
              role="group"
              aria-label="Theme toggle"
              className="inline-flex items-center rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5"
            >
              <button
                type="button"
                onClick={() => setTheme('light')}
                aria-label="Light theme"
                aria-pressed={theme === 'light'}
                title="Light mode"
                className={`inline-flex h-6 w-6 items-center justify-center rounded transition-colors ${
                  theme === 'light'
                    ? 'bg-[var(--surface-subtle)] text-[var(--text)]'
                    : 'text-[var(--text-subtle)] hover:text-[var(--text)]'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-label="Dark theme"
                aria-pressed={theme === 'dark'}
                title="Dark mode"
                className={`inline-flex h-6 w-6 items-center justify-center rounded transition-colors ${
                  theme === 'dark'
                    ? 'bg-[var(--surface-subtle)] text-[var(--text)]'
                    : 'text-[var(--text-subtle)] hover:text-[var(--text)]'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
              </button>
            </div>

            {authenticated && (
              <button
                type="button"
                onClick={() => logout()}
                aria-label="Sign out"
                title="Sign out"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7 sm:px-6 sm:py-9">
        {children}
      </main>

      <footer className="mt-12 border-t border-[var(--border)]">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-7 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <BeaverSlot variant="footer" />
              <span className="text-xs font-medium text-[var(--text-muted)]">
                Omnilog · Games, movies, shows &amp; books
              </span>
              <span className="rounded border border-dashed border-[var(--border-strong)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-subtle)]">
                Music · Soon
              </span>
            </div>
            <p className="max-w-xl text-[11px] leading-relaxed text-[var(--text-subtle)]">
              <span className="mr-1.5 inline-flex items-center rounded border border-[var(--border-strong)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-[var(--text-muted)]">
                TMDB
              </span>
              This product uses the TMDB API but is not endorsed or certified by TMDB.
              Metadata planned via TMDB, IGDB, Open Library, and Google Books.
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--text-subtle)]">
            {!authenticated ? (
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-[11px] font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                <Lock className="h-3 w-3" />
                Owner Login
              </Link>
            ) : (
              <button
                type="button"
                onClick={openQuickAdd}
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--text)] px-3 py-1.5 text-[11px] font-semibold text-[var(--bg)] transition-opacity hover:opacity-90"
              >
                <Plus className="h-3 w-3" />
                Add
              </button>
            )}
          </div>
        </div>
      </footer>

      <QuickAddModal />
    </div>
  );
}
