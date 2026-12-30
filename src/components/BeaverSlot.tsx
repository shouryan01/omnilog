interface BeaverSlotProps {
  variant?: 'logo' | 'empty' | 'footer';
  className?: string;
}

/**
 * Monochrome beaver mascot mark ("collecting logs").
 * Styled in neutral obsidian/graphite/silver to match the dark SaaS aesthetic;
 * swap with final custom artwork later with zero layout rework.
 */
function BeaverIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 88"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {/* Log */}
      <g>
        <rect x="8" y="54" width="80" height="17" rx="8.5" fill="var(--mark-mid)" />
        <rect x="10" y="56" width="66" height="4" rx="2" fill="#fafafa" opacity="0.1" />
        {/* End grain rings */}
        <circle cx="79.5" cy="62.5" r="8.5" fill="var(--mark-light)" />
        <circle cx="79.5" cy="62.5" r="5.5" stroke="var(--mark-mid)" strokeWidth="1.4" opacity="0.85" />
        <circle cx="79.5" cy="62.5" r="2.6" stroke="var(--mark-dark)" strokeWidth="1.2" opacity="0.65" />
        <circle cx="79.5" cy="62.5" r="1" fill="var(--mark-dark)" />
        <path d="M22 61h10M44 65h12" stroke="var(--mark-dark)" strokeWidth="1.8" strokeLinecap="round" opacity="0.35" />
      </g>

      {/* Ears */}
      <circle cx="30" cy="24" r="6.5" fill="var(--mark-dark)" />
      <circle cx="30" cy="24" r="3.4" fill="var(--mark-light)" />
      <circle cx="66" cy="24" r="6.5" fill="var(--mark-dark)" />
      <circle cx="66" cy="24" r="3.4" fill="var(--mark-light)" />

      {/* Body peeking over log */}
      <path d="M27 56c0-17 9.4-30 21-30s21 13 21 30H27Z" fill="var(--mark-mid)" />
      {/* Head */}
      <ellipse cx="48" cy="36" rx="19" ry="15.5" fill="var(--mark-mid)" />
      <ellipse cx="48" cy="27.5" rx="10" ry="4" fill="#fafafa" opacity="0.1" />

      {/* Muzzle cheeks */}
      <ellipse cx="42.2" cy="42.5" rx="7" ry="5.2" fill="var(--mark-light)" />
      <ellipse cx="53.8" cy="42.5" rx="7" ry="5.2" fill="var(--mark-light)" />

      {/* Buck teeth */}
      <rect x="44.6" y="45.5" width="3.1" height="5.8" rx="1" fill="#fafafa" stroke="var(--mark-dark)" strokeWidth="0.6" />
      <rect x="48.3" y="45.5" width="3.1" height="5.8" rx="1" fill="#fafafa" stroke="var(--mark-dark)" strokeWidth="0.6" />

      {/* Nose */}
      <ellipse cx="48" cy="38.5" rx="5.5" ry="3.8" fill="var(--mark-dark)" />
      <ellipse cx="46.4" cy="37.2" rx="1.6" ry="0.9" fill="#fafafa" opacity="0.3" />

      {/* Eyes */}
      <circle cx="38.5" cy="33" r="2.9" fill="var(--mark-dark)" />
      <circle cx="37.6" cy="32" r="1" fill="#fafafa" />
      <circle cx="57.5" cy="33" r="2.9" fill="var(--mark-dark)" />
      <circle cx="56.6" cy="32" r="1" fill="#fafafa" />

      {/* Whiskers */}
      <g stroke="var(--mark-dark)" strokeWidth="1.2" strokeLinecap="round" opacity="0.55">
        <path d="M29 41l6 1.2M28 45l6.5-0.4" />
        <path d="M67 41l-6 1.2M68 45l-6.5-0.4" />
      </g>

      {/* Paws */}
      <ellipse cx="34" cy="55.5" rx="5.2" ry="3.6" fill="var(--mark-dark)" />
      <ellipse cx="62" cy="55.5" rx="5.2" ry="3.6" fill="var(--mark-dark)" />
    </svg>
  );
}

/**
 * Sleek monochrome log mark for subtle inline accents.
 */
export function LogMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 28 16"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect x="1" y="2" width="26" height="12" rx="6" fill="var(--mark-mid)" />
      <circle cx="21" cy="8" r="6" fill="var(--mark-light)" />
      <circle cx="21" cy="8" r="3.4" stroke="var(--mark-mid)" strokeWidth="1.2" opacity="0.85" />
      <circle cx="21" cy="8" r="1.2" fill="var(--mark-dark)" />
      <path d="M5 7h6M6 10h4" stroke="var(--mark-dark)" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
}

export function BeaverSlot({ variant = 'logo', className = '' }: BeaverSlotProps) {
  if (variant === 'logo') {
    return (
      <span
        aria-hidden="true"
        className={`relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-strong)] bg-[var(--surface-subtle)] transition-transform duration-200 group-hover:scale-105 ${className}`}
      >
        <BeaverIllustration className="h-7 w-7" />
      </span>
    );
  }

  if (variant === 'footer') {
    return (
      <span
        aria-hidden="true"
        className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] ${className}`}
      >
        <BeaverIllustration className="h-6 w-6" />
      </span>
    );
  }

  return (
    <div
      aria-label="Beaver mascot illustration"
      className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-4 ${className}`}
    >
      <BeaverIllustration className="h-20 w-24" />
      <span className="text-[10px] font-medium tracking-wider text-[var(--text-subtle)] uppercase">
        No logs here yet
      </span>
    </div>
  );
}
