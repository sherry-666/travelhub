'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useId, useRef, useState } from 'react';
import { LOCALES, type Locale } from '@/lib/types';

/** Language dropdown. Each choice opens the same page under /en, /es or /fr, keeping its query. */
export function LangMenu({ lang, rest, names }: { lang: Locale; rest: string; names: Record<Locale, string> }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const router = useRouter();
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    box.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus();
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  const go = (e: React.MouseEvent, l: Locale) => {
    e.preventDefault();
    setOpen(false);
    if (l !== lang) router.push(`/${l}${rest}${window.location.search}${window.location.hash}`);
  };

  return (
    <div ref={box} className="relative shrink-0">
      <button ref={btn} type="button" aria-haspopup="true" aria-expanded={open} aria-controls={menuId} aria-label={`Language: ${names[lang]}`}
        onClick={() => setOpen((o) => !o)}
        className="h-11 pl-3 pr-2.5 inline-flex items-center gap-1.5 rounded-full bg-[#E8EEF7] text-ink text-[14px] font-semibold hover:bg-[#DDE6F3]">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
        </svg>
        <span className="hidden sm:inline">{names[lang]}</span>
        <span className="sm:hidden">{lang.toUpperCase()}</span>
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" className={`transition-transform ${open ? 'rotate-180' : ''}`}>
          <path d="M2.5 4.5L6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul id={menuId} role="list" className="absolute right-0 mt-2 min-w-[168px] py-1.5 rounded-2xl bg-white border border-line shadow-[0_12px_32px_rgba(20,40,80,.14)] z-40">
          {LOCALES.map((l) => (
            <li key={l}>
              <Link href={`/${l}${rest}`} hrefLang={l} lang={l} aria-current={l === lang ? 'true' : undefined} onClick={(e) => go(e, l)}
                className={`no-underline flex items-center justify-between gap-3 px-4 h-10 text-[15px] hover:bg-ground focus:bg-ground outline-none ${l === lang ? 'text-ink font-semibold' : 'text-muted'}`}>
                <span>{names[l]}</span>
                <span className="text-[12px] text-muted-2">{l.toUpperCase()}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
