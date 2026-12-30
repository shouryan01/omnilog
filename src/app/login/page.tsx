'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Lock } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { BeaverSlot } from '@/components/BeaverSlot';

export default function LoginPage() {
  const router = useRouter();
  const { authenticated, login, logout } = useAuth();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    const result = await login(password);
    setSubmitting(false);
    if (!result.ok) {
      setError(result.error ?? 'Invalid passphrase.');
      return;
    }
    router.push('/');
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 py-8 sm:py-16">
      <Link
        href="/"
        className="inline-flex w-fit items-center gap-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:text-[var(--text)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <div className="flex flex-col gap-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8">
        <div className="flex flex-col items-start gap-3">
          <BeaverSlot variant="logo" />
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[var(--text)]">
              Owner Login
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[var(--text-muted)]">
              Preview mode: enter any passphrase to unlock Quick Add, inline
              editing, and delete controls (stored locally in your browser).
            </p>
          </div>
        </div>

        {authenticated ? (
          <div className="flex flex-col gap-4">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300">
              You are signed in as the owner in preview mode.
            </div>
            <div className="flex gap-2">
              <Link
                href="/"
                className="flex-1 rounded-xl bg-[var(--text)] px-4 py-2 text-center text-xs font-medium text-[var(--bg)] transition-opacity hover:opacity-90"
              >
                Go Home
              </Link>
              <button
                type="button"
                onClick={() => logout()}
                className="rounded-xl border border-[var(--border)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text)]"
              >
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-700 dark:text-rose-300">
                {error}
              </div>
            )}

            <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--text-muted)]">
              Passphrase
              <input
                type="password"
                autoFocus
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter any passphrase for preview…"
                className="rounded-xl border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-subtle)] outline-none focus:border-[var(--accent)]"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--text)] px-4 py-2.5 text-sm font-medium text-[var(--bg)] transition-opacity hover:opacity-90 disabled:opacity-60"
            >
              <Lock className="h-3.5 w-3.5" />
              Unlock Owner Mode
            </button>

            <p className="text-[11px] leading-relaxed text-[var(--text-subtle)]">
              Backend target: <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 text-[10px]">OWNER_PASSWORD_HASH</code>{' '}
              verified server-side with an HMAC-signed <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 text-[10px]">HttpOnly</code>{' '}
              cookie on Vercel.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
