'use client';

/** Search field for a list that is already on the page. The whole pill shows the focus ring, not the input in it. */
export function SearchBox({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex gap-2 items-center border border-line focus-within:border-sky focus-within:ring-2 focus-within:ring-sky px-4 rounded-full bg-white sm:max-w-sm text-muted">
      <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="10" cy="10" r="7" /><path d="m15 15 6 6" />
      </svg>
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label}
        autoComplete="off" className="min-w-0 w-full h-11 text-ink placeholder:text-muted-2 outline-none!" />
    </label>
  );
}
