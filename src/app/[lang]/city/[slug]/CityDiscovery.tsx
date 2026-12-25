'use client';

import Link from 'next/link';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Pager } from '@/components/Pager';
import { SearchBox } from '@/components/SearchBox';
import { Avatar } from '@/components/VideoCard';
import { Heart } from '@/components/account/Heart';
import { useAccount } from '@/components/account/AccountProvider';
import { placeItem } from '@/components/account/items';
import type { SightCardData } from '@/components/SightGrid';
import { fmt, mmss, placesLabel, type Dict } from '@/lib/i18n';
import { plain, search } from '@/lib/search';
import { TAGS, type Locale } from '@/lib/types';
import type { VideoCardData } from '@/lib/view';
import styles from './discovery.module.css';

type Photo = { src: string; artist: string; page: string; licence: string; licenceUrl?: string };
/** `also`: its other names, only used to search. */
type Sight = SightCardData & { also: string[]; photo?: Photo; mentions: { videoId: string; times: number[] }[] };
type Props = {
  cityId: string; name: string; zh: string; lang: Locale; d: Dict; cards: VideoCardData[];
  sights: Sight[]; videoPanel: ReactNode; mapPanel: ReactNode;
};

const copy = {
  en: { only: 'Only in', places: 'Places', map: 'Map', all: 'All places', most: 'Most filmed', saved: 'Saved', clips: 'Watch clips', empty: 'No places here yet.', search: 'Search places', none: 'No matching places.', close: 'Close', captions: ['Hongyadong after dark', 'A train through a building', 'Hotpot in an air-raid shelter'] },
  es: { only: 'Solo en', places: 'Lugares', map: 'Mapa', all: 'Todos', most: 'Más filmados', saved: 'Guardados', clips: 'Ver clips', empty: 'Aún no hay lugares.', search: 'Buscar lugares', none: 'Ningún lugar coincide.', close: 'Cerrar', captions: ['Hongyadong de noche', 'Un tren que atraviesa un edificio', 'Hot pot en un refugio antiaéreo'] },
  fr: { only: 'Uniquement à', places: 'Lieux', map: 'Carte', all: 'Tous', most: 'Les plus filmés', saved: 'Favoris', clips: 'Voir les extraits', empty: 'Aucun lieu pour le moment.', search: 'Chercher un lieu', none: 'Aucun lieu correspondant.', close: 'Fermer', captions: ['Hongyadong de nuit', 'Un train à travers un immeuble', 'Fondue dans un abri antiaérien'] },
};
const highlights = [
  { id: 'hongyadong', zh: '洪崖洞', file: 'hero.jpg', artist: 'Jonashtand', page: 'https://commons.wikimedia.org/wiki/File:202308_Hongya_Cave_at_night_from_Qiansimen_Bridge.jpg' },
  { id: 'liziba', zh: '李子坝站', file: 'rail.webp', artist: 'David290', page: 'https://commons.wikimedia.org/wiki/File:李子坝站轻轨穿楼_0023.png' },
  { id: 'chongqing-dixia-zhicheng-hotpot', zh: '防空洞火锅', file: 'hotpot.webp', artist: 'Pexels', page: 'https://www.pexels.com/video/35636021/' },
];
const ids = ['sights-h', 'routes-h', 'who-h', 'map-h'];
const pageSize = 6;

export function CityDiscovery({ cityId, name, zh, lang, d, sights, cards, videoPanel, mapPanel }: Props) {
  const t = copy[lang];
  const { saved } = useAccount();
  const [tab, setTab] = useState(0);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const [pageIndex, setPage] = useState(0);
  const [selected, select] = useState<Sight>();
  const dialog = useRef<HTMLDialogElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const creators = cards.filter((c, i) => cards.findIndex(v => v.creatorId === c.creatorId) === i);
  const byVideo = new Map(cards.map(v => [v.id, v]));
  const creator = tab === 2 ? creators[index] : undefined;
  const labels = [t.places, d.nav.routes, d.nav.creators, t.map];
  const hasVideos = cards.length > 0;
  const hasMap = !!mapPanel;
  const available = [true, hasVideos, hasVideos, hasMap];

  // Preserve links from video detail pages, including direct visits to #routes-h.
  useEffect(() => {
    function sync() {
      const next = ids.indexOf(location.hash.slice(1));
      if (next < 0) return;
      setTab((next === 3 ? hasMap : hasVideos) ? next : 0);
      setPage(0);
      top.current?.scrollIntoView();
    }
    sync();
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, [hasMap, hasVideos]);

  const places = sights.slice().sort((a,b) => Number(!!b.photo) - Number(!!a.photo));
  const featured = cityId === 'chongqing' ? highlights.flatMap((h,i) => {
    const p = places.find(p => p.id === h.id);
    return p ? [{ p, title: t.captions[i], label: h.zh, src: '/city-features/' + h.file }] : [];
  }) : places.filter(p => p.photo).slice(0,3).map(p => ({ p, title: p.name, label: p.zh, src: p.photo!.src }));

  const filters = [['all', t.all], ['most', t.most], ['saved', t.saved],
    ...TAGS.filter(tag => sights.some(p => p.tags.includes(tag))).map(tag => [tag, d.tags[tag]])];
  const inTab = creator ? places.map(p => ({ ...p, mentions: p.mentions.filter(m => byVideo.get(m.videoId)?.creatorId === creator.creatorId) }))
    .filter(p => p.mentions.length) : filter === 'most' ? sights.slice().sort((a,b) => b.mentions.length - a.mentions.length)
    : places.filter(p => filter === 'all' || (filter === 'saved' ? saved('place', p.id) : p.tags.some(tag => tag === filter)));
  const q = creator || !plain(query) ? '' : query.trim();
  const found = q ? search(inTab.map(p => ({ p, kind: 'sight' as const, names: [p.name, p.zh, ...p.also].map(plain) })), q) : undefined;
  const list = found ? found.hits.map(h => h.p) : inTab;
  const pages = Math.ceil(list.length / pageSize);
  const page = Math.max(0, Math.min(pageIndex, pages - 1));
  function open(p: Sight) {
    select(p);
    dialog.current?.showModal();
  }

  return <>
    {featured.length > 0 && <section>
      <h2 className="font-serif text-3xl mb-4">{t.only} {name} <span className={styles.ink} lang="zh">{cityId === 'chongqing' ? '山城' : zh}</span></h2>
      <div className={styles.highlights}>
        {featured.map(({ p, title, label, src }) => {
          const content = <><span lang="zh">{label}</span>{title}</>;
          const style = { backgroundImage: `linear-gradient(0deg,#07172ef2,transparent 74%), url("${src}")` };
          return p.mentions.length ? <button key={p.id} style={style} onClick={() => open(p)}>{content}</button>
            : <Link key={p.id} href={p.href} style={style}>{content}</Link>;
        })}
      </div>
    </section>}
    <div ref={top} className={styles.discovery}>
      <nav className={styles.tabs} aria-label={name}>
        {labels.map((label,i) => available[i] && <button key={i} id={ids[i]} aria-pressed={tab === i} onClick={() => {
          setTab(i); setPage(0); history.replaceState(history.state, '', '#' + ids[i]);
          top.current?.scrollIntoView();
        }}>{label}</button>)}
      </nav>
      {tab === 1 ? videoPanel : tab === 3 ? mapPanel : <>
        {creator ? <>
          <h2 className="font-serif text-2xl">{d.city.whoCame}</h2>
          <div className={styles.people}>{creators.map((v,i) =>
            <button key={v.creatorId} aria-pressed={index === i} onClick={() => { setIndex(i); setPage(0); }}>
              <Avatar initials={v.initials} tint={v.tint} src={v.avatar} size={56} />{v.creatorName}
            </button>)}</div>
          <p><Link href={creator.creatorHref}>{creator.creatorName} ↗</Link> · {placesLabel(d, list.length)}</p>
        </> : <>
          {sights.length > pageSize && <SearchBox label={t.search} value={query} onChange={v => { setQuery(v); setPage(0); }} />}
          <div className={styles.filters}>
            {filters.map(([key,label]) => <button key={key} aria-pressed={key === filter} onClick={() => { setFilter(key); setPage(0); }}>{label}</button>)}
          </div>
        </>}
        <p role="status" className={found ? 'text-muted' : 'sr-only'}>
          {found && (list.length ? fmt(found.close ? d.lists.searchClose : d.lists.searchCount, { q, n: list.length }) : t.none)}
        </p>
        {!found && !list.length && <p className="text-muted">{t.empty}</p>}
        <ul className="grid gap-4 md:grid-cols-2">
          {list.slice(page * pageSize, (page + 1) * pageSize).map(p => {
            const count = p.mentions.reduce((n,m) => n + Math.max(1,m.times.length), 0);
            return <li key={p.id} className={styles.item}>
              {p.photo && <Link aria-label={p.name} href={p.href} className={styles.photo} style={{ backgroundImage: `url("${p.photo.src}")` }} />}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <Link href={p.href} className="no-underline text-ink">
                    <span lang="zh" className={styles.ink}>{p.zh}</span>
                    <h3 className="font-serif text-xl leading-tight">{p.name}</h3>
                  </Link>
                  <Heart item={placeItem(p.id,cityId)} label={p.name} small className="-my-1 -mr-2 shrink-0" />
                </div>
                <p className="text-muted text-[13px] line-clamp-2 my-1">{p.summary}</p>
                <div className="flex flex-wrap gap-x-3 text-xs items-center text-muted">
                  {count > 0 && <button className="text-cobalt font-bold py-2" onClick={() => open(p)}>▶︎ {t.clips} · {count}</button>}
                  {p.meta}
                  {p.tripUrl && <a href={p.tripUrl} target="_blank" rel="noopener noreferrer">Trip.com ↗</a>}
                </div>
              </div>
            </li>;
          })}
        </ul>
        <Pager page={page} pages={pages} d={d} setPage={n => { setPage(n); top.current?.scrollIntoView(); }} />
      </>}
    </div>
    <dialog ref={dialog} className={styles.dialog} aria-label={selected?.name} onClick={e => { if (e.target === dialog.current) dialog.current.close(); }}>
      {selected && <div className="p-5">
        <button className="float-right text-2xl size-10" aria-label={t.close} onClick={() => dialog.current?.close()}>×</button>
        <span className={styles.ink} lang="zh">{selected.zh}</span>
        <h3 className="font-serif text-2xl mb-4"><Link href={selected.href}>{selected.name} ↗</Link></h3>
        {selected.mentions.map(m => {
          const v = byVideo.get(m.videoId)!;
          return <div key={v.id} className="py-3 border-t border-line flex gap-3 text-sm">
            <Avatar initials={v.initials} tint={v.tint} src={v.avatar} size={34} />
            <div><Link href={v.href} className="font-semibold">{v.creatorName} · {v.title}</Link>
              <div className="flex gap-2 flex-wrap">{m.times.map(sec => <Link key={sec} className="py-2 text-cobalt" href={v.href+'?t='+sec}>▶︎ {mmss(sec)}</Link>)}</div>
            </div>
          </div>;
        })}
      </div>}
    </dialog>
    {(featured.length > 0 || places.some(p => p.photo)) && <details className="text-xs text-muted">
      <summary>{d.photos.photo}</summary>
      {cityId === 'chongqing' && highlights.map(h => <p key={h.id}><a href={h.page}>{h.zh} · {h.artist}</a> {h.artist !== 'Pexels' && <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a>}</p>)}
      {places.map(p => p.photo && <p key={p.id}><a href={p.photo.page}>{p.name} · {p.photo.artist}</a> <a href={p.photo.licenceUrl}>{p.photo.licence}</a></p>)}
    </details>}
  </>;
}
