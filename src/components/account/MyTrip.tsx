'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { fill } from '@/lib/i18nAccount';
import { indexCatalog, ytThumb, type Catalog, type CCity, type CatalogIndex } from '@/lib/catalogTypes';
import { mmss } from '@/lib/i18n';
import { fpOf, type Fav, type TripState } from '@/lib/trip';
import type { Tag } from '@/lib/types';
import { useAccount } from './AccountProvider';
import { Heart } from './Heart';
import { ChevIcon, InkDeco, PlayIcon } from './icons';
import { cityItem, creatorItem, momentItem, placeItem, videoItem } from './items';

type Tab = 'all' | 'cities' | 'places' | 'videos' | 'creators';
type Sort = 'recent' | 'az';

/** The page's own view of the saved list: only items that still exist on the site. */
function useTrip(state: TripState, ix: CatalogIndex) {
  return useMemo(() => {
    const ok = (f: Fav) =>
      f.type === 'city' ? ix.city.has(f.id)
        : f.type === 'place' ? ix.place.has(f.id)
          : f.type === 'video' ? ix.video.has(f.id)
            : f.type === 'creator' ? ix.creator.has(f.id)
              : !!f.videoId && ix.video.has(f.videoId);
    const favs = state.favs.filter(ok);
    const cityOf = (f: Fav) => f.type === 'city' ? f.id
      : f.type === 'place' ? ix.place.get(f.id)!.city
        : f.type === 'video' ? ix.video.get(f.id)!.city
          : f.type === 'moment' ? (f.poiId && ix.place.get(f.poiId)?.city) || ix.video.get(f.videoId!)!.city : null;
    const latest = new Map<string, number>();
    for (const f of favs) {
      const c = cityOf(f);
      if (c && ix.city.has(c)) latest.set(c, Math.max(latest.get(c) ?? 0, f.at));
    }
    return {
      favs, cityOf, latest,
      cities: [...latest.keys()],
      places: favs.filter((f) => f.type === 'place'),
      videos: favs.filter((f) => f.type === 'video'),
      moments: favs.filter((f) => f.type === 'moment'),
      creators: favs.filter((f) => f.type === 'creator'),
    };
  }, [state, ix]);
}

export function MyTrip({ catalog }: { catalog: Catalog }) {
  const { lang, t, ready, user, enabled, state, openSignIn } = useAccount();
  const ix = useMemo(() => indexCatalog(catalog), [catalog]);
  const T = useTrip(state, ix);
  const [tab, setTab] = useState<Tab>('all');
  const [sort, setSort] = useState<Sort>('recent');
  const [cityF, setCityF] = useState('all');
  const [tagF, setTagF] = useState<'all' | Tag>('all');
  const [open, setOpen] = useState<Set<string> | null>(null);
  const L = (p: string) => `/${lang}${p}`;

  const empty = ready && !T.favs.length;
  const sorted = (ids: string[]) => sort === 'az'
    ? [...ids].sort((a, b) => ix.city.get(a)!.name.localeCompare(ix.city.get(b)!.name))
    : [...ids].sort((a, b) => (T.latest.get(b) ?? 0) - (T.latest.get(a) ?? 0));
  const cityOK = (id: string | null) => cityF === 'all' || cityF === id;
  const openSet = open ?? new Set(sorted(T.cities).slice(0, 1));
  const status = (id: string) => {
    const fp = fpOf(state, id);
    return fp?.status === 'been' ? t.been : fp?.status === 'want' ? t.want : '';
  };

  const placeRow = (f: Fav, showCity = false) => {
    const p = ix.place.get(f.id)!;
    const c = ix.city.get(p.city);
    const tag = p.tags[0];
    return (
      <div className="gc-row" key={f.id}>
        <Link className="gc-th" href={L(`/sight/${p.id}`)} tabIndex={-1} aria-hidden="true" style={{ background: c?.tint }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c?.img && <img src={c.img} alt="" loading="lazy" />}
        </Link>
        <Link className="gc-tx" href={L(`/sight/${p.id}`)}>
          <b>{p.name}</b>
          <small><span className="gc-zh" lang="zh">{p.zh}</span>{tag && <span className={`gc-tag gc-${tag}`}>{TAGL[lang][tag]}</span>}{showCity && c ? ` · ${c.name}` : ''}</small>
        </Link>
        <Heart item={placeItem(p.id, p.city)} label={p.name} />
      </div>
    );
  };
  const momentsOf = (videoId: string) => T.moments.filter((m) => m.videoId === videoId).sort((a, b) => (a.sec ?? 0) - (b.sec ?? 0));
  const momentRow = (m: Fav) => {
    const v = ix.video.get(m.videoId!)!;
    const p = m.poiId ? ix.place.get(m.poiId) : undefined;
    const cr = ix.creator.get(v.creator);
    return (
      <div className="gc-moment" key={m.id}>
        <Link className="gc-tx" href={L(`/video/${v.id}?t=${m.sec ?? 0}`)}>
          <b>{p ? <><span lang="zh">{p.zh}</span> · {p.name}</> : t.moment}</b>
          <small>{cr?.name ?? ''} · {v.title}</small>
        </Link>
        <Link className="gc-play" href={L(`/video/${v.id}?t=${m.sec ?? 0}`)} aria-label={`▶ ${mmss(m.sec ?? 0)}`}><PlayIcon />{mmss(m.sec ?? 0)}</Link>
        <Heart small item={momentItem(v.id, m.sec ?? 0, v.city, v.creator, m.poiId)} label={t.thisMoment} />
      </div>
    );
  };
  /** A saved video, or a video that only has saved moments, followed by its moments. */
  const videoRow = (videoId: string) => {
    const v = ix.video.get(videoId)!;
    const cr = ix.creator.get(v.creator);
    const thumb = ytThumb(v.yt);
    return (
      <div key={videoId}>
        <div className="gc-row">
          <Link className="gc-th gc-v" href={L(`/video/${v.id}`)} tabIndex={-1} aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {thumb && <img src={thumb} alt="" loading="lazy" />}<span className="gc-d">{mmss(v.dur)}</span>
          </Link>
          <Link className="gc-tx" href={L(`/video/${v.id}`)}><b>{v.title}</b><small>{cr?.name}</small></Link>
          <Heart item={videoItem(v.id, v.city, v.creator)} label={t.thisVideo} />
        </div>
        {momentsOf(videoId).map(momentRow)}
      </div>
    );
  };
  const videoIdsIn = (pred: (city: string | null) => boolean) => {
    const ids: string[] = [];
    for (const f of [...T.videos, ...T.moments].sort((a, b) => b.at - a.at)) {
      const id = f.type === 'video' ? f.id : f.videoId!;
      if (!ids.includes(id) && pred(T.cityOf(f))) ids.push(id);
    }
    return ids;
  };

  const filterRow = (cities: string[]) => cities.length > 1 && (
    <div className="gc-fchips" role="group" aria-label={t.allCities}>
      {['all', ...sorted(cities)].map((id) => (
        <button key={id} type="button" className="gc-fc" aria-pressed={cityF === id} onClick={() => setCityF(id)}>
          {id === 'all' ? t.allCities : ix.city.get(id)!.name}
        </button>
      ))}
    </div>
  );
  const sortSel = (
    <select className="gc-sel" aria-label={t.sort} value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
      <option value="recent">{t.recent}</option>
      <option value="az">{t.az}</option>
    </select>
  );

  function group(id: string) {
    const c = ix.city.get(id)!;
    const pl = T.places.filter((f) => ix.place.get(f.id)!.city === id);
    const sights = pl.filter((f) => !ix.place.get(f.id)!.food), food = pl.filter((f) => ix.place.get(f.id)!.food);
    const vids = videoIdsIn((cid) => cid === id);
    const parts = [
      sights.length && (sights.length === 1 ? t.sight1 : fill(t.sightN, { n: sights.length })),
      food.length && (food.length === 1 ? t.rest1 : fill(t.restN, { n: food.length })),
      vids.length && (vids.length === 1 ? t.video1 : fill(t.videoN, { n: vids.length })),
    ].filter(Boolean);
    const st = status(id);
    const isOpen = openSet.has(id);
    const bodyId = `gc-grp-${id}`;
    const toggle = () => { const n = new Set(openSet); if (isOpen) n.delete(id); else n.add(id); setOpen(n); };
    return (
      <div key={id} className={`gc-grp${isOpen ? ' gc-open' : ''}`}>
        <button type="button" className="gc-grp-h" aria-expanded={isOpen} aria-controls={bodyId} onClick={toggle} style={{ background: c.tint }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {c.img && <img src={c.img} alt="" loading="lazy" />}
          <span className="gc-brush" lang="zh" aria-hidden="true">{c.seal || c.zh.charAt(0)}</span>
          <span className="gc-t">
            <b>{c.name}<span lang="zh">{c.zh}</span></b>
            <small>{[parts.length ? parts.join(' · ') : t.savedCity, st].filter(Boolean).join(' · ')}</small>
          </span>
          <span className="gc-chev"><ChevIcon /></span>
        </button>
        {isOpen && (
          <div className="gc-grp-b" id={bodyId}>
            {sights.length > 0 && <><div className="gc-sub">{t.sights}</div>{sights.map((f) => placeRow(f))}</>}
            {food.length > 0 && <><div className="gc-sub">{t.restaurants}</div>{food.map((f) => placeRow(f))}</>}
            {vids.length > 0 && <><div className="gc-sub">{t.videosMoments}</div>{vids.map(videoRow)}</>}
            {!pl.length && !vids.length && <p className="gc-none">{t.savedCityOnly}</p>}
            <Link className="gc-btn gc-sec gc-block" style={{ marginTop: 10, height: 44 }} href={L(`/city/${id}`)}>{fill(t.cityGuide, { c: c.name })}</Link>
          </div>
        )}
      </div>
    );
  }

  const cityTile = (c: CCity) => {
    const savedCity = T.favs.some((f) => f.type === 'city' && f.id === c.id);
    return (
      <div key={c.id} className="gc-ctile" style={{ background: c.tint }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {c.img && <img src={c.img} alt="" loading="lazy" />}
        {status(c.id) && <span className="gc-st">{status(c.id)}</span>}
        <Link className="gc-a" href={L(`/city/${c.id}`)} aria-label={c.name} />
        {savedCity && <Heart onImage small item={cityItem(c.id)} label={c.name} />}
        <span className="gc-nm"><b>{c.name}</b><small lang="zh">{c.zh}</small></span>
      </div>
    );
  };

  let body: React.ReactNode = null;
  if (!ready) body = <p className="gc-none" style={{ padding: '24px 16px' }}>{t.loading}</p>;
  else if (empty) {
    body = (
      <div className="gc-empty">
        <InkDeco className="gc-deco" />
        <h3>{t.emptyTitle}</h3><p>{t.emptyLede}</p>
        <div className="gc-btns">
          <Link className="gc-btn gc-pri" href={L('/destinations')}>{t.explore}</Link>
          <Link className="gc-btn gc-sec" href={L('/destinations')}>{t.findTrip}</Link>
        </div>
      </div>
    );
  } else {
    const tabs: [Tab, string, number?][] = [['all', t.all], ['cities', t.cities, T.cities.length], ['places', t.places, T.places.length],
      ['videos', t.videos, T.videos.length], ['creators', t.creators, T.creators.length]];
    let inner: React.ReactNode = null;
    if (tab === 'all') {
      const list = sorted(T.cities).filter(cityOK);
      const loose = T.creators.length > 0 && cityF === 'all';
      inner = <>
        <div className="gc-tools">{sortSel}</div>
        {filterRow(T.cities)}
        {list.map(group)}
        {loose && <div className="gc-grp"><div className="gc-grp-b"><div className="gc-sub">{t.creators}</div>{creatorRows()}</div></div>}
      </>;
    } else if (tab === 'cities') {
      inner = T.cities.length ? <div className="gc-cgrid">{sorted(T.cities).map((id) => cityTile(ix.city.get(id)!))}</div> : <p className="gc-none gc-pad">{t.nothing}</p>;
    } else if (tab === 'places') {
      const list = T.places
        .filter((f) => { const p = ix.place.get(f.id)!; return (tagF === 'all' || p.tags.includes(tagF)) && cityOK(p.city); })
        .sort((a, b) => sort === 'az' ? ix.place.get(a.id)!.name.localeCompare(ix.place.get(b.id)!.name) : b.at - a.at);
      const placeCities = T.cities.filter((id) => T.places.some((f) => ix.place.get(f.id)!.city === id));
      inner = <>
        <div className="gc-tools" role="group" aria-label={t.places}>
          {(['all', 'food', 'nature', 'culture'] as const).map((k) => (
            <button key={k} type="button" className="gc-fc" aria-pressed={tagF === k} onClick={() => setTagF(k)}>{k === 'all' ? t.all : TAGL[lang][k]}</button>
          ))}
          {sortSel}
        </div>
        {filterRow(placeCities)}
        <div style={{ padding: '4px 16px' }}>{list.length ? list.map((f) => placeRow(f, true)) : <p className="gc-none">{t.nothing}</p>}</div>
      </>;
    } else if (tab === 'videos') {
      const vidCities = T.cities.filter((id) => videoIdsIn((c) => c === id).length);
      const ids = videoIdsIn((c) => cityOK(c));
      inner = <>
        {filterRow(vidCities)}
        {ids.length ? ids.map((id) => {
          const v = ix.video.get(id)!, cr = ix.creator.get(v.creator), c = v.city ? ix.city.get(v.city) : undefined;
          const thumb = ytThumb(v.yt)?.replace('mqdefault', 'hqdefault');
          return (
            <div className="gc-vcard" key={id}>
              <div style={{ position: 'relative' }}>
                <Link className="gc-ph" href={L(`/video/${id}`)} aria-label={v.title}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {thumb && <img src={thumb} alt="" loading="lazy" />}<span className="gc-dur">{mmss(v.dur)}</span>
                </Link>
                <Heart onImage item={videoItem(v.id, v.city, v.creator)} label={t.thisVideo} />
              </div>
              <div className="gc-vmeta">
                {cr && <Avatar c={cr} size={36} />}
                <Link href={L(`/video/${id}`)} className="gc-vt"><b>{v.title}</b><small>{[cr?.name, c?.name].filter(Boolean).join(' · ')}</small></Link>
              </div>
              {momentsOf(id).map(momentRow)}
            </div>
          );
        }) : <p className="gc-none gc-pad">{t.nothing}</p>}
      </>;
    } else {
      inner = T.creators.length ? creatorRows() : <p className="gc-none gc-pad">{t.nothing}</p>;
    }
    body = <>
      <div className="gc-ttabs" role="tablist" aria-label={t.myTrip}>
        {tabs.map(([k, l, n]) => (
          <button key={k} type="button" role="tab" className="gc-ttab" aria-selected={tab === k}
            onClick={() => { setTab(k); setCityF('all'); }}>{l}{n != null && <small>{n}</small>}</button>
        ))}
      </div>
      <div role="tabpanel">{inner}</div>
    </>;
  }

  function creatorRows() {
    return [...T.creators].sort((a, b) => b.at - a.at).map((f) => {
      const cr = ix.creator.get(f.id)!;
      return (
        <div className="gc-crow" key={f.id}>
          <Avatar c={cr} size={52} />
          <Link className="gc-tx" href={L(`/creator/${cr.id}`)}><b>{cr.name}</b><small>{fill(t.creatorVideos, { n: cr.n })}</small></Link>
          <Heart item={creatorItem(cr.id)} label={cr.name} />
        </div>
      );
    });
  }

  return (
    <div className="gc-pg">
      <section className="gc-trip-hero">
        <InkDeco className="gc-deco" />
        <h1>{t.myTrip}</h1>
        <p>{t.tripLede}</p>
        {ready && !empty && (
          <div className="gc-counts">
            <div><b>{T.cities.length}</b><span>{t.cities}</span></div>
            <div><b>{T.places.length}</b><span>{t.places}</span></div>
            <div><b>{T.videos.length}</b><span>{t.videos}</span></div>
          </div>
        )}
      </section>
      {ready && !user && !empty && (
        <div className="gc-guest">
          <span>{t.guestNote}</span>
          {enabled && <button type="button" className="gc-btn gc-sec" onClick={openSignIn}>{t.signIn}</button>}
        </div>
      )}
      {body}
      <div style={{ height: 56 }} />
    </div>
  );
}

function Avatar({ c, size }: { c: { avatar: string | null; initials: string; tint: string }; size: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return c.avatar ? <img className="gc-cav" src={c.avatar} alt="" style={{ width: size, height: size }} loading="lazy" />
    : <span className="gc-cav gc-ini" aria-hidden="true" style={{ width: size, height: size, background: c.tint, fontSize: size * 0.32 }}>{c.initials}</span>;
}

const TAGL: Record<'en' | 'es' | 'fr', Record<Tag, string>> = {
  en: { food: 'Food', nature: 'Nature', culture: 'Culture' },
  es: { food: 'Comida', nature: 'Naturaleza', culture: 'Cultura' },
  fr: { food: 'Cuisine', nature: 'Nature', culture: 'Culture' },
};
