'use client';
import { useRef, useState } from 'react';
import { FavoritesQuiz, type CityLinks } from './FavoritesQuiz';
import type { TripClips, TripMusicMap } from './TripClip';
import type { Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

/**
 * Explore page: a "Find my trip" button (floating on larger screens) that opens the
 * favourites quiz in a modal.
 */
export function TripFinder({ d, lang, cities, clips, music, videos }: {
  d: Dict; lang: Locale; cities: CityLinks; clips: TripClips; music: TripMusicMap; videos: Record<string, string>;
}) {
  const dlg = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [run, setRun] = useState(0); // a new key each time it opens, so the quiz starts fresh

  const show = () => { setRun((n) => n + 1); setOpen(true); dlg.current?.showModal(); };
  const hide = () => dlg.current?.close();

  return (
    <>
      <button type="button" onClick={show} aria-haspopup="dialog"
        className="self-center sm:fixed sm:z-40 sm:right-6 sm:bottom-6 h-12 sm:h-14 pl-4 pr-5 rounded-full bg-cobalt text-white font-semibold text-[15px] inline-flex items-center gap-2.5 shadow-[0_8px_24px_rgba(16,34,63,.28)] hover:bg-cobalt-dark">
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M15.5 8.5l-2 5-5 2 2-5z" />
        </svg>
        {d.explore.findTitle}
      </button>
      <dialog ref={dlg} onClose={() => setOpen(false)} aria-label={d.explore.findTitle}
        onClick={(e) => { if (e.target === e.currentTarget) hide(); }}
        className="m-auto w-[min(960px,calc(100vw-24px))] lg:w-[82vw] lg:max-w-[1500px] max-h-[calc(100dvh-24px)] rounded-[26px] bg-white p-0 text-ink backdrop:bg-ink/50">
        <div className="relative p-5 sm:p-10 lg:p-16 lg:min-h-[82dvh] lg:flex lg:flex-col lg:justify-center">
          <button type="button" onClick={hide} aria-label={d.explore.close}
            className="absolute right-3 top-3 w-10 h-10 rounded-full bg-white border border-line inline-flex items-center justify-center text-muted hover:text-ink hover:border-mist">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
          {open && <div className="flex justify-center pt-8 sm:pt-2"><div className="w-full flex flex-col items-center [&>*]:w-full">
            <FavoritesQuiz key={run} d={d} lang={lang} cities={cities} clips={clips} music={music} videos={videos} />
          </div></div>}
        </div>
      </dialog>
    </>
  );
}
