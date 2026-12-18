'use client';
import { useState } from 'react';
import { MAX_NOTE, fpOf, isWant, validVisitedAt } from '@/lib/trip';
import { useAccount } from './AccountProvider';
import { BeenIcon, FavIcon, WantIcon } from './icons';

export type FpCity = { id: string; name: string; zh: string; seal?: string };

/** Want to go / Been there / Favourite for one city, plus the private visit date and note once Been. */
export function FootprintToggles({ city, details = true }: { city: FpCity; details?: boolean }) {
  const { t, state, setFootprint } = useAccount();
  const fp = fpOf(state, city.id);
  const been = fp?.status === 'been';
  const want = !been && (fp?.status === 'want' || isWant(state, city.id));
  const fav = !!fp?.fav;
  return (
    <>
      <div className="gc-tg3">
        <button type="button" className="gc-tg gc-w" aria-pressed={want} onClick={() => void setFootprint(city, { want: !want })}>{details ? <WantIcon /> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4c5-4 9 4 15 0v10c-6 4-10-4-15 0" /></svg>}{t.want}</button>
        <button type="button" className="gc-tg gc-b" aria-pressed={been} onClick={() => void setFootprint(city, { been: !been })}><BeenIcon />{t.been}</button>
        <button type="button" className="gc-tg gc-f" aria-pressed={fav} onClick={() => void setFootprint(city, { fav: !fav }, { quiet: true })}><FavIcon />{t.favourite}</button>
      </div>
      {details && <p className="gc-cc-hint">{been ? t.hintBeen : want ? t.hintWant : t.hintNone}</p>}
      {details && been && <VisitDetails key={city.id} city={city} visitedAt={fp?.visitedAt ?? ''} note={fp?.note ?? ''} />}
    </>
  );
}

function VisitDetails({ city, visitedAt, note }: { city: FpCity; visitedAt: string; note: string }) {
  const { t, setFootprint } = useAccount();
  const [d, setD] = useState(visitedAt.slice(0, 7));
  const [n, setN] = useState(note);
  // Follow changes made elsewhere (another tab, the server) without an effect.
  const [seen, setSeen] = useState({ visitedAt, note });
  if (seen.visitedAt !== visitedAt || seen.note !== note) {
    setSeen({ visitedAt, note });
    if (seen.visitedAt !== visitedAt) setD(visitedAt.slice(0, 7));
    if (seen.note !== note) setN(note);
  }
  const dateId = `gc-vd-${city.id}`, noteId = `gc-vn-${city.id}`;
  return (
    <div className="gc-opt">
      <div className="gc-two">
        <div>
          <label htmlFor={dateId}>{t.when} <span className="gc-optl">{t.optional}</span></label>
          <input id={dateId} type="month" value={d} max={new Date().toISOString().slice(0, 7)}
            onChange={(e) => {
              const v = e.target.value;
              setD(v);
              if (v === '' || validVisitedAt(v)) void setFootprint(city, { visitedAt: v || null }, { quiet: true });
            }} />
        </div>
        <div>
          <label htmlFor={noteId}>{t.note} <span className="gc-optl">{t.optional}</span></label>
          <textarea id={noteId} value={n} maxLength={MAX_NOTE} placeholder={t.notePh} onChange={(e) => setN(e.target.value)}
            onBlur={() => { if (n !== note) void setFootprint(city, { note: n.trim() || null }, { quiet: true }); }} />
        </div>
      </div>
      <p className="gc-pv">{t.privateNote}</p>
    </div>
  );
}
