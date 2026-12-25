'use client';
import { useEffect, useRef, useState } from 'react';
import styles from './InkHero.module.css';
import { InkMap } from './InkMap';
import { ProvinceIcon } from './ProvinceIcon';
import { PROVINCE_BORDERS, PROVINCE_SHAPES } from '@/lib/provinceShapes';
import NAMES from '@/lib/provinceNames.json';
import { fmt, type Dict } from '@/lib/i18n';
import { chooseProvince } from './useProvince';
import type { Locale } from '@/lib/types';

type Name = { zh: string; name: string; dx?: number; dy?: number };
const N = NAMES as Record<string, Name>;
/** One province in the list: `count` is "12 cities", empty when it has none yet. */
export type ProvinceOption = { id: string; name: string; zh: string; count: string };

// Bigger provinces get bigger names, in the 600 x 430 frame's units.
const fontSize = (area: number) => (area > 3000 ? 8 : area > 1200 ? 6.2 : area > 400 ? 5.2 : 4.4);

/** The map of provinces with the list of them. The chosen one's guide and cities are below it (ProvinceGuide). */
export function ProvinceMap({ d, lang, options, province: sel }: { d: Dict; lang: Locale; options: ProvinceOption[]; province?: string }) {
  const [hover, setHover] = useState<string | null>(null);
  const [reset, setReset] = useState(0);
  // A press that turns into a drag (panning the zoomed map) doesn't pick a province.
  const down = useRef<{ x: number; y: number } | null>(null);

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
                  chooseProvince(id);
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

  // From the list, the map also zooms back out so the province is in view.
  const choose = (id?: string) => { chooseProvince(id); setReset((k) => k + 1); };
  const chosen = options.find((o) => o.id === sel);
  // Picked on the map or from a link: bring it into view inside the list. Only the list scrolls, never the page.
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const box = list.current, on = box?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!box || !on) return;
    const a = box.getBoundingClientRect(), b = on.getBoundingClientRect();
    if (b.top < a.top || b.bottom > a.bottom) box.scrollTop += b.top - a.top - (a.height - b.height) / 2;
  }, [sel]);

  return (
    <>
      <div className={`${styles.map} ${styles.provinceMap}`}>
        <InkMap key={reset} points={[]} lang={lang} label={d.lists.provAria} plain overlay={overlay} t={d.home} />
      </div>
      <div className={styles.region}>
        <select aria-label={d.explore.tabProvinces} value={sel ?? ''} className={styles.provinceSelect} onChange={(e) => choose(e.target.value || undefined)}>
          <option value="">{d.explore.allChina}</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name} · {o.zh}</option>)}
        </select>
        <ul ref={list} className={styles.provinceList} aria-label={d.explore.tabProvinces}>
          <li><button type="button" aria-pressed={!sel} onClick={() => choose()}><span>{d.explore.allChina}</span></button></li>
          {options.map((o) => (
            <li key={o.id}>
              <button type="button" aria-pressed={sel === o.id} onClick={() => choose(o.id)}>
                <ProvinceIcon id={o.id} size={30} />
                <span>{o.name} <span lang="zh">{o.zh}</span></span>
                <small>{o.count}</small>
              </button>
            </li>
          ))}
        </ul>
        {chosen && (
          <button type="button" className={styles.toGuide} onClick={() => document.getElementById('province-guide')?.scrollIntoView({ block: 'start' })}>
            {fmt(d.explore.see, { x: chosen.name })} <span aria-hidden="true">↓</span>
          </button>
        )}
      </div>
    </>
  );
}
