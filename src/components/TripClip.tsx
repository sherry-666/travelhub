'use client';
import { useEffect, useState } from 'react';

/** One photo in a trip's reveal clip. */
export type ClipPhoto = { src: string; shows: string };
/** Quiz trip id → its clip photos, in order. */
export type TripClips = Record<string, ClipPhoto[]>;
/** Quiz trip id → the music under its clip: the file, and the second to start from. */
export type TripMusicMap = Record<string, { src: string; start: number; shows: string }>;

const LENGTH = 10_000; // the whole clip, in ms
const FADE = 700;

/**
 * Find my trip → Reveal: a 10-second clip of real photos of the matched trip. Each photo shows for
 * an equal share of the 10 seconds with a slow zoom and pan, the next one fades in over it, and the
 * trip's name rises in on the last photo. Skip ends it early. `onDone` runs when it ends either way.
 * The music itself is played by the quiz (it has to start on the Reveal tap); `sound` adds its
 * mute button and names the piece.
 */
export function TripClip({ photos, name, zh, label, skip, onDone, sound }: {
  photos: ClipPhoto[]; name: string; zh: string; label: string; skip: string; onDone: () => void;
  sound?: { muted: boolean; toggle: () => void; label: string; shows: string };
}) {
  const n = photos.length;
  const slide = Math.round(LENGTH / n);
  const [i, setI] = useState(0);

  useEffect(() => {
    const t = setTimeout(() => (i + 1 < n ? setI(i + 1) : onDone()), slide);
    return () => clearTimeout(t);
  }, [i, n, slide, onDone]);

  return (
    <figure role="group" aria-label={label} className="relative w-full aspect-[16/10] sm:aspect-video rounded-[22px] overflow-hidden bg-ink text-white m-0">
      {photos.map((p, k) => (
        <div key={p.src} className="absolute inset-0 transition-opacity ease-out" style={{ opacity: k <= i ? 1 : 0, transitionDuration: `${FADE}ms`, zIndex: k }} aria-hidden={k !== i}>
          {/* eslint-disable-next-line @next/next/no-img-element -- local photo, already sized at build time */}
          <img src={p.src} alt={p.shows} draggable={false}
            className={`w-full h-full object-cover ${k <= i ? `lx-kb lx-kb-${k % 4}` : ''}`}
            style={{ ['--kb-dur' as string]: `${slide + FADE}ms` }} />
        </div>
      ))}
      <div className="absolute inset-0 z-10 bg-gradient-to-t from-ink/75 via-ink/10 to-ink/35 pointer-events-none" />
      <div className="absolute z-20 left-4 right-4 top-3 flex items-center gap-3">
        <div className="flex-1 flex gap-1.5" aria-hidden="true">
          {photos.map((p, k) => (
            <div key={p.src} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
              {k < i && <div className="h-full bg-white" />}
              {k === i && <div key={i} className="h-full bg-white lx-bar" style={{ animationDuration: `${slide}ms` }} />}
            </div>
          ))}
        </div>
        {sound && (
          <button type="button" onClick={sound.toggle} aria-label={sound.label} title={sound.label} aria-pressed={sound.muted}
            className="h-9 w-9 grid place-items-center rounded-full bg-white/20 text-white hover:bg-white/30">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              {sound.muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13" />}
            </svg>
          </button>
        )}
        <button type="button" onClick={onDone}
          className="h-9 px-4 rounded-full bg-white/90 text-ink text-[14px] font-semibold hover:bg-white">{skip}</button>
      </div>
      <figcaption className="absolute z-20 left-5 right-5 bottom-4 flex flex-col gap-1">
        {i === n - 1 && (
          <span className="lx-rise flex flex-col">
            <span className="font-serif text-[30px] sm:text-[40px] leading-tight">{name}</span>
            <span lang="zh" className="font-hanzi text-[15px] text-white/85">{zh}</span>
          </span>
        )}
        <span key={i} className="lx-rise text-[13px] text-white/85">{photos[i].shows}</span>
        {sound?.shows && <span className="text-[12px] text-white/65">♪ {sound.shows}</span>}
      </figcaption>
    </figure>
  );
}
