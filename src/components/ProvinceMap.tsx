'use client';
import { useRef, useState } from 'react';
import Link from 'next/link';
import styles from './InkHero.module.css';
import { InkMap } from './InkMap';
import { ProvinceIcon } from './ProvinceIcon';
import { PROVINCE_BORDERS, PROVINCE_SHAPES } from '@/lib/provinceShapes';
import NAMES from '@/lib/provinceNames.json';
import { href, tr, type Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

type Name = { zh: string; en: string; es?: string; fr?: string; name: string; dx?: number; dy?: number; intro: Record<Locale, string>; place: { en: string; es?: string; fr?: string } };
const N = NAMES as Record<string, Name>;
export type ProvinceCities = Record<string, { href: string; name: string }[]>;

// Bigger provinces get bigger names, in the 600 x 430 frame's units.
const fontSize = (area: number) => (area > 3000 ? 8 : area > 1200 ? 6.2 : area > 400 ? 5.2 : 4.4);

export function ProvinceMap({ d, lang, cities, initial }: { d: Dict; lang: Locale; cities: ProvinceCities; initial?: string }) {
  const [sel, setSel] = useState(initial && Object.hasOwn(N, initial) ? initial : 'yunnan');
  const [hover, setHover] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  function selectProvince(id: string) {
    setSel(id);
    window.history.replaceState(null, '', `#provinces/${id}`);
  }
  // A press that turns into a drag (panning the zoomed map) doesn't pick a province.
  const down = useRef<{ x: number; y: number } | null>(null);
  const real = (n: Name) => n[lang] ?? n.en;

  const overlay = (z: number) => {
    const q = Math.pow(z, 0.75); // names grow a little when zoomed, not with the full zoom
    return (
      <svg viewBox="0 0 600 430" className={styles.provinces} aria-hidden="true">
        <g data-ink-pick="">
          {Object.entries(PROVINCE_SHAPES).map(([id, s]) => {
            const on = sel === id;
            return (
              <path key={id} data-province={id} data-active={on} d={s.d} fill={on ? '#BD402B' : '#1F4FA8'}
                fillOpacity={on ? 0.32 : hover === id ? 0.14 : 0}
                className="cursor-pointer transition-[fill-opacity] duration-150"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(id)} onPointerLeave={() => setHover(null)}
                onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
                onClick={(e) => {
                  e.stopPropagation();
                  const p = down.current;
                  if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) return;
                  selectProvince(id);
                }} />
            );
          })}
        </g>
        <path d={PROVINCE_BORDERS} fill="none" stroke="#1F4FA8" strokeOpacity="0.48" strokeWidth={0.6 / q}
          strokeDasharray={`${2 / q} ${1.2 / q}`} strokeLinecap="round" pointerEvents="none" />
        <g pointerEvents="none" style={{ fontFamily: 'var(--font-serif)' }}>
          {Object.entries(PROVINCE_SHAPES).map(([id, s]) => {
            const n = N[id];
            if (!n) return null;
            const f = fontSize(s.area) / q, lh = f * 1.1;
            const x = s.lx + (n.dx ?? 0) / q, y = s.ly + (n.dy ?? 0) / q;
            // Preserve the original literal names and their hand-set line breaks.
            const lines = n.name.split('\n');
            const y0 = y - ((lines.length - 1) * lh) / 2 + f * 0.35;
            return (
              <g key={id} data-selected={sel === id || hover === id} lang="en" data-zoomed={z > 1.4}>
                {n.dx != null && <line x1={s.lx} y1={s.ly} x2={x} y2={y} stroke="#1F4FA8" strokeWidth={0.5 / q} />}
                <text x={x} y={y0} textAnchor="middle" fontSize={f} fill={sel === id ? '#982F1E' : '#10223F'}
                  stroke="#F5F8FC" strokeWidth={1.6 / q} paintOrder="stroke" strokeLinejoin="round">
                  {lines.map((l, i) => <tspan key={i} x={x} dy={i ? '1.1em' : 0}>{l}</tspan>)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    );
  };

  const n = N[sel];
  const list = cities[sel] ?? [];
  const options = Object.entries(N).sort(([, a], [, b]) => real(a).localeCompare(real(b), lang));

  return (
    <>
      <div className={`${styles.map} ${styles.provinceMap}`}>
        <InkMap key={reset} points={[]} lang={lang} label={d.lists.provAria} plain overlay={overlay} t={d.home} />
      </div>
      <div className={styles.region}>
        <div className="flex gap-3 items-center">
          <ProvinceIcon id={sel} size={52} />
          <select aria-label={d.explore.tabProvinces} value={sel} className="flex-1 min-w-0 bg-white border border-line rounded-lg h-12 px-2 text-base font-semibold text-cobalt"
            onChange={(e) => { selectProvince(e.target.value); setReset((k) => k + 1); }}>
            {options.map(([id, name]) => <option key={id} value={id}>{real(name)} · {name.zh}</option>)}
          </select>
        </div>
        <div aria-live="polite" className="flex flex-col gap-3 mt-3">
          <h2 className="font-serif text-2xl leading-tight text-ink">
            <span className="sr-only">{real(n)} · </span>
            <span lang="en">{n.name.replaceAll('\n', ' ')}</span>
          </h2>
          <figure className={styles.landscape}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img key={sel} src={`/provinces/${sel}.webp`} alt={tr(n.place, lang)} />
            <figcaption>
              <span>{tr(n.place, lang)}</span>
              <Link href={`${href(lang, '/credits')}#photo-${sel}`} aria-label={d.photos.seeCredits}>©</Link>
            </figcaption>
          </figure>
          <p>{n.intro[lang]}</p>
          {list.length > 0 && (
            <div>
              <h3 className="text-sm font-bold mb-1">{d.home.modeGuides}</h3>
              <ul className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-semibold">
                {list.map((c) => <li key={c.href}><Link className="hover:underline" href={c.href}>{c.name} →</Link></li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
