'use client';
import type { Ref } from 'react';

/**
 * Find my trip → Reveal for a trip that has a real video clip (portrait, with its own music).
 * It fills the result card's video side. The <video> element is handed to the quiz through
 * `video`, so the quiz can start it from the Reveal tap itself (browsers only play sound after a
 * tap); this draws the frame around it with a mute button and Skip.
 */
export function TripVideo({ video, src, label, skip, onDone, muted, toggleMute, muteLabel }: {
  video: Ref<HTMLVideoElement>; src?: string; label: string; skip: string; onDone: () => void;
  muted: boolean; toggleMute: () => void; muteLabel: string;
}) {
  return (
    <figure role="group" aria-label={label} className="relative w-full h-full rounded-[22px] overflow-hidden bg-ink text-white m-0">
      <video ref={video} src={src} playsInline preload="none" onEnded={onDone} aria-label={label}
        className="w-full h-full object-cover object-top" />
      <div className="absolute z-20 right-3 bottom-3 flex items-center gap-2">
        <button type="button" onClick={toggleMute} aria-label={muteLabel} title={muteLabel} aria-pressed={muted}
          className="h-9 w-9 grid place-items-center rounded-full bg-white/20 text-white hover:bg-white/30">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
            {muted ? <path d="M17 9l5 6M22 9l-5 6" /> : <path d="M16.5 8.5a5 5 0 0 1 0 7M19.5 5.5a9 9 0 0 1 0 13" />}
          </svg>
        </button>
        <button type="button" onClick={onDone}
          className="h-9 px-4 rounded-full bg-white/90 text-ink text-[14px] font-semibold hover:bg-white">{skip}</button>
      </div>
    </figure>
  );
}
