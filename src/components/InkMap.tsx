'use client';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { Locale } from '@/lib/types';
import type { MapPoint } from './MapView';

// The illustrated map is drawn in a 600 x 430 frame: China's 520 x 370 box plus a margin of
// 40 left/right and 30 top/bottom for the ink fade (see scripts/big-map/). Keep both in step
// if the picture is redrawn. Label positions below are in the inner 520 x 370 box.
const PADX = 40, PADY = 30;
const W = 520 + 2 * PADX, H = 370 + 2 * PADY;
const project = (lng: number, lat: number) => [(lng - 72.5) * 8.2 + PADX, (54.5 - lat) * 10 + PADY] as const;
const MAX_ZOOM = 4;

// Moving sea ripples, kept to the sea by public/maps/sea-mask.png (scripts/big-map/sea_mask.py).
const RIPPLE = 'M2 4q1.6-1.4 3.2 0t3.2 0 3.2 0M30 9q1.6-1.4 3.2 0t3.2 0M12 15q1.6-1.4 3.2 0t3.2 0 3.2 0 3.2 0M42 19.5q1.6-1.4 3.2 0t3.2 0 3.2 0';
// A line-drawn auspicious cloud (xiangyun), as on blue-and-white porcelain.
const CLOUD = 'M20 60 H150 C162 60 168 52 164 44 C160 36 148 38 150 46 C151 51 157 51 157 47 M150 46 C150 30 132 22 118 28 C112 18 96 14 86 22 C78 12 58 14 54 28 C42 26 32 36 38 46 C42 52 50 50 50 44 C50 40 45 39 44 42 M86 22 C80 26 80 34 88 36 C93 37 95 32 92 30 M118 28 C112 32 112 40 120 41 C125 41 126 36 123 35';
// [top %, width %, seconds to cross, start offset in seconds, resting left % when motion is off]
const CLOUDS = [[9, 18, 62, -10, 12], [44, 15, 80, -52, 55], [66, 12, 70, -31, 28]] as const;

type Feature = { x: number; y: number; kind: 'mtn' | 'water'; name: Record<Locale, string> };
const FEATURES: Feature[] = [
  { x: 110.7, y: 261, kind: 'mtn', name: { en: 'HIMALAYAS', es: 'HIMALAYA', fr: 'HIMALAYA' } },
  { x: 127, y: 213, kind: 'mtn', name: { en: 'TIBETAN PLATEAU', es: 'MESETA TIBETANA', fr: 'PLATEAU TIBÉTAIN' } },
  { x: 110.7, y: 185, kind: 'mtn', name: { en: 'KUNLUN MTS', es: 'MONTES KUNLUN', fr: 'MONTS KUNLUN' } },
  { x: 98.4, y: 113, kind: 'mtn', name: { en: 'TIAN SHAN', es: 'TIAN SHAN', fr: 'TIAN SHAN' } },
  { x: 86, y: 156, kind: 'mtn', name: { en: 'TAKLAMAKAN', es: 'TAKLAMAKÁN', fr: 'TAKLAMAKAN' } },
  { x: 279, y: 122, kind: 'mtn', name: { en: 'GOBI', es: 'GOBI', fr: 'GOBI' } },
  { x: 258, y: 212, kind: 'mtn', name: { en: 'QINLING', es: 'QINLING', fr: 'QINLING' } },
  { x: 206, y: 256, kind: 'mtn', name: { en: 'HENGDUAN MTS', es: 'MONTES HENGDUAN', fr: 'MONTS HENGDUAN' } },
  { x: 398, y: 55, kind: 'mtn', name: { en: 'GREATER KHINGAN', es: 'GRAN KHINGAN', fr: 'GRAND KHINGAN' } },
  { x: 345, y: 247, kind: 'water', name: { en: 'Yangtze', es: 'Yangtsé', fr: 'Yangzi' } },
  { x: 312, y: 135, kind: 'water', name: { en: 'Yellow River', es: 'Río Amarillo', fr: 'Fleuve Jaune' } },
  { x: 227, y: 184, kind: 'water', name: { en: 'Qinghai Lake', es: 'Lago Qinghai', fr: 'Lac Qinghai' } },
];

type View = { z: number; x: number; y: number };
const clamp = (v: View): View => {
  const z = Math.min(MAX_ZOOM, Math.max(1, v.z));
  const lim = 100 - 100 * z;
  return { z, x: Math.min(0, Math.max(lim, v.x)), y: Math.min(0, Math.max(lim, v.y)) };
};

export const INK_FRAME = { W, H } as const;

/** Home page big map: a hand-made ink-wash picture of China with zoom, pan and clickable pins. */
export function InkMap({ points, onPointClick, label, lang, t, className = '', popup, popupFor, onPopupClose, children, plain, overlay, popupAnchor, popupAuto, popupLeaving }: {
  points: MapPoint[]; onPointClick?: (id: string) => void; label: string; lang: Locale;
  t: { zoomIn: string; zoomOut: string; zoomReset: string }; className?: string;
  /** Content of a small card anchored at the point whose id is popupFor. */
  popup?: React.ReactNode; popupFor?: string | null; onPopupClose?: () => void;
  children?: React.ReactNode;
  /** Leave out the mountain and river names and the drifting clouds. */
  plain?: boolean;
  /** Drawn on the picture, in the 600 x 430 frame; gets the zoom. */
  overlay?: (z: number) => React.ReactNode;
  /** Where to anchor the card when popupFor isn't one of the points, in the 600 x 430 frame. */
  popupAnchor?: { x: number; y: number; label: string } | null;
  /** The card came up by itself (a teaser), not from a click: no dialog role; popupLeaving fades it out. */
  popupAuto?: boolean; popupLeaving?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const rippleId = useId();
  const pop = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Close the card on Esc, or on a press anywhere outside it that isn't another dot.
  useEffect(() => {
    if (!popupFor || !onPopupClose) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onPopupClose(); };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element | null;
      if (pop.current?.contains(t) || t?.closest?.('.lx-marker, [data-ink-pick]')) return;
      onPopupClose();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [popupFor, onPopupClose]);
  const [view, setView] = useState<View>({ z: 1, x: 0, y: 0 });
  const [live, setLive] = useState(false);
  const viewRef = useRef(view);
  useEffect(() => { viewRef.current = view; }, [view]);
  const ptrs = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x0: number; y0: number; sx: number; sy: number; moved: boolean } | null>(null);
  const pinch = useRef<{ d0: number; z0: number; fx: number; fy: number } | null>(null);
  const moved = useRef(false);
  const city = points.find((p) => p.label && p.active);
  const [cityX, cityY] = city ? project(city.lng, city.lat) : [W / 2, H / 2];
  const centerCity = useCallback((z: number) => {
    const next = clamp({ z, x: 50 - cityX / W * z * 100, y: 50 - cityY / H * z * 100 });
    viewRef.current = next;
    setView(next);
    setLive(false);
  }, [cityX, cityY]);

  // The city carousel can select a pin outside a zoomed viewport.
  useEffect(() => {
    if (viewRef.current.z <= 1) return;
    const frame = requestAnimationFrame(() => centerCity(viewRef.current.z));
    return () => cancelAnimationFrame(frame);
  }, [centerCity]);

  const frac = (cx: number, cy: number) => {
    const r = box.current!.getBoundingClientRect();
    return [(cx - r.left) / r.width, (cy - r.top) / r.height] as const;
  };
  const zoomTo = useCallback((z2: number, fx: number, fy: number, isLive = false) => {
    const { z, x, y } = viewRef.current;
    const nz = Math.min(MAX_ZOOM, Math.max(1, z2));
    const k = nz / z;
    const next = clamp({ z: nz, x: fx * 100 - (fx * 100 - x) * k, y: fy * 100 - (fy * 100 - y) * k });
    viewRef.current = next;
    setView(next);
    setLive(isLive);
  }, []);

  // Ctrl/Cmd + wheel and trackpad pinch zoom; a plain wheel keeps scrolling the page.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomTo(viewRef.current.z * Math.exp(-e.deltaY * 0.01), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, true);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const pts = [...ptrs.current.values()];
    if (pts.length === 1) {
      drag.current = { x0: e.clientX, y0: e.clientY, sx: viewRef.current.x, sy: viewRef.current.y, moved: false };
    } else if (pts.length === 2) {
      const [a, b] = pts;
      const [fx, fy] = frac((a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch.current = { d0: Math.hypot(a.x - b.x, a.y - b.y) || 1, z0: viewRef.current.z, fx, fy };
      drag.current = null;
      moved.current = true;
    }
  }
  function onPointerMove(e: React.PointerEvent) {
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch.current && ptrs.current.size >= 2) {
      const [a, b] = [...ptrs.current.values()];
      zoomTo(pinch.current.z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch.current.d0, pinch.current.fx, pinch.current.fy, true);
      return;
    }
    const g = drag.current;
    if (!g || viewRef.current.z <= 1) return;
    const dx = e.clientX - g.x0, dy = e.clientY - g.y0;
    if (!g.moved && Math.hypot(dx, dy) < 5) return;
    if (!g.moved) {
      g.moved = true; moved.current = true;
      try { box.current?.setPointerCapture(e.pointerId); } catch { /* not capturable */ }
    }
    const r = box.current!.getBoundingClientRect();
    const next = clamp({ z: viewRef.current.z, x: g.sx + dx / r.width * 100, y: g.sy + dy / r.height * 100 });
    viewRef.current = next;
    setView(next);
    setLive(true);
  }
  function onPointerUp(e: React.PointerEvent) {
    ptrs.current.delete(e.pointerId);
    if (ptrs.current.size < 2) pinch.current = null;
    if (ptrs.current.size === 0) {
      drag.current = null;
      if (moved.current) setTimeout(() => { moved.current = false; }, 0);
      setLive(false);
    }
  }
  function onDoubleClick(e: React.MouseEvent) {
    const [fx, fy] = frac(e.clientX, e.clientY);
    zoomTo(viewRef.current.z >= MAX_ZOOM - 0.5 ? 1 : viewRef.current.z * 2, fx, fy);
  }

  const { z, x, y } = view;
  const q = Math.pow(z, 0.75); // labels grow a little when zoomed, not with the full zoom
  const zoomed = z > 1.001;
  const changeZoom = (level: number) => {
    if (city) centerCity(Math.min(MAX_ZOOM, Math.max(1, level)));
    else zoomTo(level, 0.5, 0.5);
  };
  const btn = 'w-11 h-11 flex items-center justify-center bg-white text-cobalt hover:bg-line-soft';

  // Where the chosen dot sits in the visible frame, in px, after zoom and pan.
  let card: React.ReactNode = null;
  const pt = popupFor ? points.find((p) => p.id === popupFor) : undefined;
  const anchor = pt ? { label: pt.ariaLabel, xy: project(pt.lng, pt.lat) } : popupFor && popupAnchor ? { label: popupAnchor.label, xy: [popupAnchor.x, popupAnchor.y] as const } : undefined;
  if (anchor && popup && size.w > 0) {
    const [px, py] = anchor.xy;
    const ax = (x / 100 + px / W * z) * size.w, ay = (y / 100 + py / H * z) * size.h;
    if (ax >= 0 && ax <= size.w && ay >= 0 && ay <= size.h) {
      const m = 10, cw = Math.min(250, size.w - 2 * m);
      const left = Math.min(Math.max(ax - cw / 2, m), size.w - cw - m);
      const below = ay < size.h * 0.45;
      const room = below ? size.h - ay - 16 - m : ay - 16 - m;
      card = (
        <div ref={pop} key={popupFor ?? ''} role={popupAuto ? undefined : 'dialog'} aria-label={popupAuto ? undefined : anchor.label}
          onPointerDown={(e) => e.stopPropagation()} onDoubleClick={(e) => e.stopPropagation()}
          className={`lx-pop absolute z-10 cursor-auto overflow-auto${popupLeaving ? ' lx-pop-out' : ''}`}
          style={{ left, width: cw, maxHeight: Math.max(room, 96), transformOrigin: `${Math.round(ax - left)}px ${below ? '-16px' : 'calc(100% + 16px)'}`, ...(below ? { top: ay + 16 } : { bottom: size.h - ay + 16 }) }}>
          {popup}
        </div>
      );
    }
  }

  return (
    <div ref={box} role="region" aria-label={label}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
      className={`relative w-full aspect-[600/430] overflow-hidden rounded-[18px] select-none ${zoomed ? 'cursor-grab' : 'cursor-zoom-in'} ${className}`}
      style={{ touchAction: zoomed ? 'none' : 'pan-y' }}>
      <div className="absolute inset-0 origin-top-left"
        style={{ transform: `translate(${x}%, ${y}%) scale(${z})`, transition: live ? 'none' : 'transform 0.28s ease' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/maps/china-ink-blue.webp" alt="" draggable={false} className="absolute inset-0 w-full h-full" />
        <div className="lx-sea absolute inset-0 pointer-events-none" aria-hidden="true">
          <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible">
            <defs>
              <pattern id={rippleId} width="60" height="22" patternUnits="userSpaceOnUse">
                <path d={RIPPLE} fill="none" stroke="#2F5FA8" strokeWidth="0.45" strokeLinecap="round" />
              </pattern>
            </defs>
            <g className="lx-sea-a"><rect x="0" y="0" width={W + 120} height={H} fill={`url(#${rippleId})`} /></g>
            <g className="lx-sea-b"><rect x="-30" y="5" width={W + 120} height={H} fill={`url(#${rippleId})`} /></g>
          </svg>
        </div>
        {overlay?.(z)}
        {!plain && <>
        <svg viewBox={`${-PADX} ${-PADY} ${W} ${H}`} className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
          {FEATURES.map((f) => (
            <text key={f.name.en} x={f.x} y={f.y} textAnchor="middle" fill="#3F5F94" stroke="#F5F8FC" strokeWidth={1.8 / q}
              paintOrder="stroke" strokeLinejoin="round" letterSpacing={f.kind === 'mtn' ? 1.1 / q : 0}
              style={{ fontFamily: 'var(--font-sans)', fontWeight: 600, fontSize: (f.kind === 'mtn' ? 4.6 : 5.4) / q, fontStyle: f.kind === 'mtn' ? 'normal' : 'italic' }}>
              {f.name[lang] ?? f.name.en}
            </text>
          ))}
        </svg>
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          {CLOUDS.map(([top, w, dur, delay, rest]) => (
            <svg key={top} viewBox="16 10 156 54" className="lx-cloud absolute"
              style={{ top: `${top}%`, left: `${rest}%`, width: `${w}%`, animationDuration: `${dur}s`, animationDelay: `${delay}s` }}>
              <path d={CLOUD} fill="#F5F8FC" fillOpacity="0.8" stroke="#1F4FA8" strokeOpacity="0.72" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ))}
        </div>
        </>}
        {points.map((p) => {
          const [px, py] = project(p.lng, p.lat);
          const size = p.size ?? 16;
          return (
            <button key={p.id} type="button" data-point={p.id} className="lx-marker lx-ink absolute" aria-label={p.ariaLabel} aria-current={p.active || undefined}
              onClick={(e) => { e.stopPropagation(); if (!moved.current) onPointClick?.(p.id); }}
              style={{ left: `${px / W * 100}%`, top: `${py / H * 100}%`, transform: `translate(-50%, -50%) scale(${1 / z})`, zIndex: p.active ? 2 : 1 }}>
              {p.pulse && <>
                <span className="lx-ripple" style={{ animationDuration: `${p.period ?? 6}s`, animationDelay: `${p.delay ?? 0}s` }} />
                <span className="lx-ripple" style={{ animationDuration: `${p.period ?? 6}s`, animationDelay: `${(p.delay ?? 0) + 0.9}s` }} />
              </>}
              <span className={`dot${p.twinkle ? (p.pulse ? ' lx-twinkle' : ' lx-twinkle-soft') : ''}`}
                style={{ position: 'relative', width: size, height: size, background: p.color ?? '#1F4FA8', boxShadow: p.active && !p.label ? '0 0 0 6px rgba(31,79,168,.22)' : undefined, animationDuration: `${((p.period ?? 6) * (p.pulse ? 1 : 1.4)).toFixed(2)}s`, animationDelay: `${p.delay ?? 0}s` }} />
              {p.label && <span className="label">{p.label}</span>}
              {p.tag && p.active && !popup && <span className="tag">{p.tag}</span>}
            </button>
          );
        })}
      </div>
      <div className="lx-zoom absolute right-3 bottom-3 flex flex-col rounded-[14px] overflow-hidden border border-line shadow-[0_2px_10px_rgba(16,34,63,0.18)] bg-white">
        <button type="button" aria-label={t.zoomIn} className={btn} onClick={() => changeZoom(z * 1.6)}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M9 3v12M3 9h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        <button type="button" aria-label={t.zoomOut} className={`${btn} border-t border-line`} onClick={() => changeZoom(z / 1.6)}>
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        {zoomed && (
          <button type="button" aria-label={t.zoomReset} className={`${btn} border-t border-line`} onClick={() => { const v = { z: 1, x: 0, y: 0 }; viewRef.current = v; setView(v); setLive(false); }}>
            <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 7V3h4M15 7V3h-4M3 11v4h4M15 11v4h-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
          </button>
        )}
      </div>
      {children}
      {card}
      {zoomed && (
        <span className="absolute left-3 bottom-3 bg-white/90 text-cobalt text-[13px] font-semibold px-2.5 py-1.5 rounded-full border border-line">
          {z.toFixed(1).replace('.0', '')}×
        </span>
      )}
    </div>
  );
}
