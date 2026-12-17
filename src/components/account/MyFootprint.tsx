'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { InkMap } from '@/components/InkMap';
import { fill } from '@/lib/i18nAccount';
import { indexCatalog, type Catalog, type CCity } from '@/lib/catalogTypes';
import { CUSTOM_STAMP_IDS, stampFor, stampSVG } from '@/lib/stamps';
import { beenCityIds, fpOf, isWant, type TripState } from '@/lib/trip';
import type { Locale } from '@/lib/types';
import { useAccount } from './AccountProvider';
import { FootprintToggles } from './FootprintToggles';
import { HeartPath, PlusIcon, ShareIcon, XIcon } from './icons';
import { SharePoster } from './SharePoster';

const FW = 600, FH = 430;
const project = (lng: number, lat: number) => [(lng - 72.5) * 8.2 + 40, (54.5 - lat) * 10 + 30] as const;
const PROVINCES_TOTAL = 34;

type Mark = { c: CCity; been: boolean; want: boolean; fav: boolean };
type Overlay = { kind: 'city'; id: string } | { kind: 'add' } | { kind: 'stamp'; id: string } | { kind: 'share' } | null;

const monthFmt = (v: string | null | undefined, lang: Locale) => {
  if (!v) return '';
  const [y, m] = v.split('-').map(Number);
  if (!y || !m) return '';
  return new Intl.DateTimeFormat(lang, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, 1)));
};

function marks(state: TripState, cities: CCity[]): Mark[] {
  const out: Mark[] = [];
  for (const c of cities) {
    const fp = fpOf(state, c.id);
    const been = fp?.status === 'been';
    const want = !been && (fp?.status === 'want' || isWant(state, c.id));
    const fav = !!fp?.fav;
    if (been || want || fav) out.push({ c, been, want, fav });
  }
  return out;
}

export function MyFootprint({ catalog }: { catalog: Catalog }) {
  const { lang, t, ready, user, enabled, state, openSignIn } = useAccount();
  const ix = useMemo(() => indexCatalog(catalog), [catalog]);
  const [ov, setOv] = useState<Overlay>(null);
  const [picker, setPicker] = useState<{ ids: string[]; x: number; y: number } | null>(null);
  const [ptab, setPtab] = useState<'collected' | 'all'>('collected');
  const [fresh, setFresh] = useState<string | null>(null);
  const wrap = useRef<HTMLDivElement>(null);
  const passport = useRef<HTMLElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const L = (p: string) => `/${lang}${p}`;

  const ms = useMemo(() => marks(state, catalog.cities), [state, catalog.cities]);
  const beenIds = useMemo(() => beenCityIds(state).filter((id) => ix.city.has(id)), [state, ix]);
  const beenCities = useMemo(() => beenIds.map((id) => ix.city.get(id)!), [beenIds, ix]);
  const provinces = useMemo(() => new Set(beenCities.map((c) => c.prov)).size, [beenCities]);
  const placesSaved = state.favs.filter((f) => f.type === 'place' && ix.place.has(f.id)).length;

  const goPassport = useCallback((id?: string) => {
    setPtab('collected');
    if (id) setFresh(id);
    requestAnimationFrame(() => passport.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  }, []);
  useEffect(() => {
    const on = (e: Event) => goPassport((e as CustomEvent<string>).detail);
    window.addEventListener('gc-passport', on);
    return () => window.removeEventListener('gc-passport', on);
  }, [goPassport]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the #passport link is only in the address bar
    if (ready && window.location.hash === '#passport') goPassport();
  }, [ready, goPassport]);
  useEffect(() => {
    if (!fresh) return;
    const tm = setTimeout(() => setFresh(null), 3400);
    return () => clearTimeout(tm);
  }, [fresh]);

  const close = useCallback(() => setOv(null), []);

  /** Taps on dots: one city opens its card; several dots under the finger open a short list. */
  const onMark = (e: React.MouseEvent, id: string, z: number) => {
    e.stopPropagation();
    const d0 = down.current;
    if (d0 && Math.hypot(e.clientX - d0.x, e.clientY - d0.y) > 6) return;
    const box = wrap.current?.getBoundingClientRect();
    if (!box) return;
    const k = box.width / FW * z;
    const me = ix.city.get(id)!;
    const [mx, my] = project(me.lng, me.lat);
    const near = ms
      .map((m) => { const [x, y] = project(m.c.lng, m.c.lat); return [Math.hypot((x - mx) * k, (y - my) * k), m.c.id] as const; })
      .filter(([d]) => d < 20).sort((a, b) => a[0] - b[0]).map(([, cid]) => cid);
    if (near.length <= 1) { setPicker(null); setOv({ kind: 'city', id }); return; }
    const px = e.clientX - box.left, py = e.clientY - box.top;
    setPicker({ ids: near, x: Math.max(6, Math.min(px, box.width - 186)), y: Math.max(6, Math.min(py + 8, box.height - near.length * 42 - 12)) });
  };

  const overlay = (z: number) => (
    <div className="absolute inset-0" style={{ ['--iz' as string]: 1 / Math.pow(z, 0.7) }}>
      {ms.map(({ c, been, want, fav }) => {
        const [x, y] = project(c.lng, c.lat);
        const left = `${x / FW * 100}%`, top = `${y / FH * 100}%`;
        const label = [c.name, been ? t.been : want ? t.want : '', fav ? t.favourite : ''].filter(Boolean).join(', ');
        return (
          <span key={c.id}>
            <span className="gc-mk" style={{ left, top }} aria-hidden="true">
              {want && <><i className="gc-rip" /><i className="gc-want" /></>}
              {been && <i className="gc-been" />}
              {fav && <svg className={`gc-fav${been || want ? ' gc-badge' : ''}`} viewBox="0 0 24 24"><HeartPath /></svg>}
              {z > 1.9 && <span className="gc-lab">{c.name}</span>}
            </span>
            <button type="button" className="gc-mkb" style={{ left, top }} aria-label={label}
              onPointerDown={(e) => { down.current = { x: e.clientX, y: e.clientY }; }}
              onClick={(e) => onMark(e, c.id, z)} />
          </span>
        );
      })}
    </div>
  );

  const dot = (id: string) => {
    const m = ms.find((x) => x.c.id === id);
    if (m?.been) return <i className="gc-lg-b" />;
    if (m?.want) return <i className="gc-lg-w" />;
    return <i className="gc-lg-f"><svg viewBox="0 0 24 24"><HeartPath /></svg></i>;
  };

  // Passport: collected stamps in visit order, or every city (cities with their own drawing first).
  const allIds = useMemo(() => {
    const own = CUSTOM_STAMP_IDS.filter((id) => ix.city.has(id));
    const rest = catalog.cities.filter((c) => !own.includes(c.id)).sort((a, b) => a.name.localeCompare(b.name, lang)).map((c) => c.id);
    return [...own, ...rest];
  }, [catalog.cities, ix, lang]);
  const passIds = ptab === 'collected' ? beenIds : allIds;
  const stampOf = (c: CCity) => stampFor({ id: c.id, zh: c.zh, en: c.name, seal: c.seal });

  return (
    <div className="gc-pg">
      <section className="gc-fp-hero">
        <h1>{t.myFootprint}</h1>
        <p>{t.fpLede}</p>
        <button type="button" className="gc-shr" onClick={() => setOv({ kind: 'share' })}><ShareIcon />{t.share}</button>
      </section>
      {ready && !user && ms.length > 0 && (
        <div className="gc-guest">
          <span>{t.guestNote}</span>
          {enabled && <button type="button" className="gc-btn gc-sec" onClick={openSignIn}>{t.signIn}</button>}
        </div>
      )}
      <div ref={wrap} className="gc-fpmap" onClick={() => setPicker(null)}>
        <InkMap points={[]} plain label={t.mapAria} lang={lang} t={{ zoomIn: t.zoomIn, zoomOut: t.zoomOut, zoomReset: t.zoomReset }} overlay={overlay} />
        {picker && (
          <div className="gc-picker" role="menu" aria-label={t.pickCity} style={{ left: picker.x, top: picker.y }} onClick={(e) => e.stopPropagation()}>
            {picker.ids.map((id) => {
              const c = ix.city.get(id)!;
              return (
                <button key={id} type="button" role="menuitem" onClick={() => { setPicker(null); setOv({ kind: 'city', id }); }}>
                  {dot(id)}{c.name} <span className="gc-pk-zh" lang="zh">{c.zh}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      <div className="gc-legend">
        <span><i className="gc-lg-w" />{t.want}</span>
        <span><i className="gc-lg-b" />{t.been}</span>
        <span><i className="gc-lg-f"><svg viewBox="0 0 24 24"><HeartPath /></svg></i>{t.favourite}</span>
      </div>
      <div className="gc-addc"><button type="button" onClick={() => setOv({ kind: 'add' })}><PlusIcon />{t.addCity}</button></div>
      <div className="gc-stats">
        <div className="gc-stat gc-g"><b>{beenIds.length}</b><span>{t.statCities}</span></div>
        <div className="gc-stat"><b>{provinces}</b><span>{t.statProv}</span></div>
        <div className="gc-stat gc-r"><b>{placesSaved}</b><span>{t.statPlaces}</span></div>
        <div className="gc-stat gc-g"><b>{beenIds.length}</b><span>{t.statStamps}</span></div>
      </div>
      <div className="gc-explored">
        <span dangerouslySetInnerHTML={{ __html: esc(fill(provinces === 1 ? t.explored1 : t.exploredN, { n: '\u0000' })).replace('\u0000', `<b>${provinces}</b>`) }} />
        <div className="gc-bar" role="progressbar" aria-valuemin={0} aria-valuemax={PROVINCES_TOTAL} aria-valuenow={provinces} aria-label={t.statProv}>
          <i style={{ width: `${provinces / PROVINCES_TOTAL * 100}%` }} />
        </div>
      </div>

      <section className="gc-passport" id="passport" ref={passport}>
        <div className="gc-ph-t"><small>{t.passEyebrow}</small><h2>{t.passTitle}</h2><div className="gc-zh-t" lang="zh">中国旅行护照</div></div>
        <div className="gc-ptabs" role="tablist">
          <button type="button" role="tab" className="gc-ptab" aria-selected={ptab === 'collected'} onClick={() => setPtab('collected')}>{fill(t.collected, { n: beenIds.length })}</button>
          <button type="button" role="tab" className="gc-ptab" aria-selected={ptab === 'all'} onClick={() => setPtab('all')}>{t.allStamps}</button>
        </div>
        <div className="gc-sgrid" role="tabpanel">
          {passIds.map((id) => {
            const c = ix.city.get(id)!;
            const fp = fpOf(state, id);
            const got = fp?.status === 'been';
            return (
              <button key={id} type="button" className={`gc-scell${got ? '' : ' gc-lk'}${fresh === id ? ' gc-new' : ''}`}
                aria-label={got ? fill(t.stampAria, { c: c.name }) : `${fill(t.stampAria, { c: c.name })}, ${t.notCollected}`}
                onClick={() => setOv({ kind: 'stamp', id })}>
                <span className="gc-sv" dangerouslySetInnerHTML={{ __html: stampSVG(stampOf(c), { locked: !got, uid: `pp-${id}` }) }} />
                <b>{c.name}</b>
                <small>{got ? monthFmt(fp?.visitedAt, lang) || t.collectedLbl : t.notYet}</small>
              </button>
            );
          })}
        </div>
        <p className="gc-pnote">{t.passNote}</p>
      </section>
      <div style={{ height: 56 }} />

      {ov?.kind === 'city' && <CitySheet c={ix.city.get(ov.id)!} onClose={close} href={L(`/city/${ov.id}`)} />}
      {ov?.kind === 'add' && <AddCity cities={catalog.cities} onPick={(id) => setOv({ kind: 'city', id })} onClose={close} />}
      {ov?.kind === 'stamp' && (() => {
        const c = ix.city.get(ov.id)!;
        const fp = fpOf(state, ov.id);
        const got = fp?.status === 'been';
        return (
          <Dialog className="gc-sd" cardClass="gc-sd-c" label={fill(t.stampAria, { c: c.name })} onClose={close}>
            <div className="gc-grab" style={{ background: '#E2D6BC' }} />
            <button type="button" className="gc-x" onClick={close} aria-label={t.close} style={{ color: '#7A6545' }}><XIcon /></button>
            <div className="gc-big" dangerouslySetInnerHTML={{ __html: stampSVG(stampOf(c), { locked: !got, uid: `sd-${c.id}` }) }} />
            <h3>{c.name}<span lang="zh">{c.zh}</span></h3>
            {got ? <>
              <div className="gc-dt">{fp?.visitedAt ? fill(t.visited, { d: monthFmt(fp.visitedAt, lang) }) : t.visitedPlain}</div>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.img && <div className="gc-pic"><img src={c.img} alt="" /></div>}
              {fp?.note && <div className="gc-nt"><small>{t.myNote}</small>{fp.note}</div>}
            </> : <p className="gc-lockmsg">{fill(t.lockMsg, { c: c.name })}</p>}
            <Link className="gc-btn gc-pri gc-block" style={{ background: '#3B2A12' }} href={L(`/city/${c.id}`)}>{t.viewGuide}</Link>
          </Dialog>
        );
      })()}
      {ov?.kind === 'share' && (beenCities.length
        ? <SharePoster cities={beenCities} provinces={provinces} onClose={close} />
        : <NoBeen onClose={close} onAdd={() => setOv({ kind: 'add' })} />)}
    </div>
  );
}

function esc(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]!));
}

/** A modal layer: Escape and a tap outside close it, focus moves in and comes back. */
function Dialog({ className, cardClass, label, onClose, children }: {
  className: string; cardClass: string; label: string; onClose: () => void; children: React.ReactNode;
}) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    card.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus?.(); };
  }, [onClose]);
  return (
    <div className={className} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={card} className={cardClass} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{children}</div>
    </div>
  );
}

/** A bottom sheet over a dimmed page. */
function Sheet({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  const card = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    card.current?.focus();
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', k);
    return () => { document.removeEventListener('keydown', k); prev?.focus?.(); };
  }, [onClose]);
  return <>
    <div className="gc-sheetbg" onClick={onClose} />
    <div ref={card} className="gc-sheet" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>{children}</div>
  </>;
}

function CitySheet({ c, href, onClose }: { c: CCity; href: string; onClose: () => void }) {
  const { t } = useAccount();
  return (
    <Sheet label={c.name} onClose={onClose}>
      <div className="gc-grab" />
      <button type="button" className="gc-x" onClick={onClose} aria-label={t.close} style={{ top: 8 }}><XIcon /></button>
      <div className="gc-cc-ph" style={{ background: c.tint }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.img && <img src={c.img} alt="" />}
        <span className="gc-nm"><b>{c.name}</b><span lang="zh">{c.zh}</span></span>
      </div>
      <div className="gc-cc-body">
        <FootprintToggles city={{ id: c.id, name: c.name, zh: c.zh, seal: c.seal }} />
        <Link className="gc-btn gc-pri gc-block" href={href}>{t.viewGuide}</Link>
      </div>
    </Sheet>
  );
}

function AddCity({ cities, onPick, onClose }: { cities: CCity[]; onPick: (id: string) => void; onClose: () => void }) {
  const { t, lang, state } = useAccount();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...cities].sort((a, b) => a.name.localeCompare(b.name, lang))
      .filter((c) => !s || c.name.toLowerCase().includes(s) || c.zh.includes(s) || c.id.includes(s));
  }, [cities, q, lang]);
  return (
    <Sheet label={t.addCityTitle} onClose={onClose}>
      <div className="gc-grab" />
      <button type="button" className="gc-x" onClick={onClose} aria-label={t.close} style={{ top: 8 }}><XIcon /></button>
      <div className="gc-addlist">
        <h3>{t.addCityTitle}</h3>
        <input className="gc-search" type="search" placeholder={t.search} aria-label={t.search} value={q} onChange={(e) => setQ(e.target.value)} />
        {list.map((c) => {
          const fp = fpOf(state, c.id);
          const st = fp?.status === 'been' ? t.been : (fp?.status === 'want' || isWant(state, c.id)) ? t.want : '';
          return (
            <button key={c.id} type="button" className="gc-row gc-pickrow" onClick={() => onPick(c.id)}>
              <span className="gc-th" style={{ width: 44, height: 44, background: c.tint }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.img && <img src={c.img} alt="" loading="lazy" />}
              </span>
              <span className="gc-tx"><b>{c.name} <span className="gc-pk-zh" lang="zh">{c.zh}</span></b>{st && <small>{st}</small>}</span>
            </button>
          );
        })}
      </div>
    </Sheet>
  );
}

function NoBeen({ onClose, onAdd }: { onClose: () => void; onAdd: () => void }) {
  const { t } = useAccount();
  return (
    <Dialog className="gc-scrim" cardClass="gc-signin" label={t.shareTitle} onClose={onClose}>
      <button type="button" className="gc-x" onClick={onClose} aria-label={t.close}><XIcon /></button>
      <h3 style={{ marginTop: 8 }}>{t.shareTitle}</h3>
      <p>{t.noBeen}</p>
      <button type="button" className="gc-btn gc-pri gc-block" onClick={onAdd}>{t.addCity}</button>
      <button type="button" className="gc-later" onClick={onClose}>{t.close}</button>
    </Dialog>
  );
}
