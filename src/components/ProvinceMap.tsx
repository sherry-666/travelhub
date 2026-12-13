'use client';
import { useCallback, useRef, useState } from 'react';
import Link from 'next/link';
import { InkMap } from './InkMap';
import { ProvinceIcon } from './ProvinceIcon';
import { PROVINCE_BORDERS, PROVINCE_SHAPES } from '@/lib/provinceShapes';
import NAMES from '@/lib/provinceNames.json';
import type { Dict } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

type Name = { zh: string; en: string; es?: string; fr?: string; name: string; dx?: number; dy?: number; intro?: Record<Locale, string> };
const N = NAMES as Record<string, Name>;
export type ProvinceCities = Record<string, { href: string; name: string }[]>;

// Bigger provinces get bigger names, in the 600 x 430 frame's units.
const fontSize = (area: number) => (area > 3000 ? 8 : area > 1200 ? 6.2 : area > 400 ? 5.2 : 4.4);

/** Explore page: China's provinces on the ink map, each named for what its Chinese name means. */
export function ProvinceMap({ d, lang, cities }: { d: Dict; lang: Locale; cities: ProvinceCities }) {
  const [sel, setSel] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const close = useCallback(() => setSel(null), []);
  // A press that turns into a drag (panning the zoomed map) doesn't pick a province.
  const down = useRef<{ x: number; y: number } | null>(null);
  const real = (n: Name) => n[lang] ?? n.en;

  const overlay = (z: number) => {
    const q = Math.pow(z, 0.75); // names grow a little when zoomed, not with the full zoom
    return (
      <svg viewBox="0 0 600 430" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <g data-ink-pick="">
          {Object.entries(PROVINCE_SHAPES).map(([id, s]) => {
            const has = !!cities[id]?.length;
            const on = sel === id || hover === id;
            return (
              <path key={id} d={s.d} fill="#1F4FA8" fillOpacity={sel === id ? 0.26 : on ? 0.16 : has ? 0.08 : 0}
                className="cursor-pointer transition-[fill-opacity] duration-150"
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(id)} onPointerLeave={() => setHover(null)}
                onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
                onClick={(e) => {
                  e.stopPropagation();
                  const p = down.current;
                  if (p && Math.hypot(e.clientX - p.x, e.clientY - p.y) > 5) return;
                  setSel((v) => (v === id ? null : id));
                }} />
            );
          })}
        </g>
        <path d={PROVINCE_BORDERS} fill="none" stroke="#1F4FA8" strokeOpacity="0.75" strokeWidth={0.6 / q}
          strokeDasharray={`${2 / q} ${1.2 / q}`} strokeLinecap="round" pointerEvents="none" />
        <g pointerEvents="none" style={{ fontFamily: 'var(--font-serif)' }}>
          {Object.entries(PROVINCE_SHAPES).map(([id, s]) => {
            const n = N[id];
            if (!n) return null;
            const f = fontSize(s.area) / q, lh = f * 1.1;
            const x = s.lx + (n.dx ?? 0) / q, y = s.ly + (n.dy ?? 0) / q;
            const lines = n.name.split('\n');
            const y0 = y - ((lines.length - 1) * lh) / 2 + f * 0.35;
            return (
              <g key={id}>
                {n.dx != null && <line x1={s.lx} y1={s.ly} x2={x} y2={y} stroke="#1F4FA8" strokeWidth={0.5 / q} />}
                <text x={x} y={y0} textAnchor="middle" fontSize={f} fill={sel === id ? '#1F4FA8' : '#10223F'}
                  stroke="#F5F8FC" strokeWidth={1.6 / q} paintOrder="stroke" strokeLinejoin="round">
                  {lines.map((l, i) => <tspan key={i} x={x} dy={i ? lh : 0}>{l}</tspan>)}
                </text>
              </g>
            );
          })}
        </g>
      </svg>
    );
  };

  const n = sel ? N[sel] : null;
  const s = sel ? PROVINCE_SHAPES[sel] : null;
  const list = (sel && cities[sel]) || [];
  const popup = n && (
    <div className="flex flex-col gap-1.5 text-ink">
      <div className="flex items-center gap-2.5">
        <ProvinceIcon id={sel ?? ''} size={42} />
        <div className="flex flex-col gap-0.5 min-w-0">
          <p className="font-serif text-[18px] leading-tight">{n.name.replace('\n', ' ')}</p>
          <p className="text-[12.5px] text-muted"><span lang="zh" className="font-hanzi">{n.zh}</span> · {real(n)}</p>
        </div>
      </div>
      {n.intro && <p className="text-[13px] leading-snug">{n.intro[lang] ?? n.intro.en}</p>}
      {list.length ? (
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[13.5px] font-semibold">
          {list.map((c) => <li key={c.href}><Link href={c.href}>{c.name}</Link></li>)}
        </ul>
      ) : <p className="text-[12.5px] text-muted">{d.lists.provNone}</p>}
    </div>
  );

  return (
    <section className="flex flex-col gap-4" aria-labelledby="prov-map-title">
      <div className="flex flex-col gap-1">
        <h2 id="prov-map-title" className="font-serif text-3xl">{d.lists.provTitle}</h2>
        <p className="text-[15px] text-muted">{d.lists.provSub}</p>
      </div>
      <InkMap points={[]} lang={lang} label={d.lists.provAria} plain overlay={overlay}
        t={{ zoomIn: d.home.zoomIn, zoomOut: d.home.zoomOut, zoomReset: d.home.zoomReset }}
        popup={popup} popupFor={sel} onPopupClose={close}
        popupAnchor={n && s ? { x: s.lx, y: s.ly, label: `${n.name.replace('\n', ' ')}, ${real(n)}` } : null} />
      {/* The same names as a list, for screen readers and for anyone who prefers text. */}
      <ul className="sr-only">
        {Object.keys(PROVINCE_SHAPES).map((id) => N[id] && (
          <li key={id}>{N[id].name.replace('\n', ' ')}: {real(N[id])} ({N[id].zh}){cities[id]?.length ? `. ${cities[id].map((c) => c.name).join(', ')}` : ''}</li>
        ))}
      </ul>
    </section>
  );
}
