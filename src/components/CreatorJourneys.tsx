'use client';
import Link from 'next/link';
import { useState } from 'react';
import { fmt, mmss, placesLabel, type Dict } from '@/lib/i18n';
import { uniquePlaces } from '@/lib/places';
import type { VideoCardData } from '@/lib/view';
import type { Tag } from '@/lib/types';
import type { FpTrip } from './FootprintMap';
import { VideoCover } from './VideoCard';
import { TagIcons } from './TagIcons';

export type JourneyVideo = VideoCardData & {
  cityIds: string[]; tripId: string | null;
  stops: { seq: number; poiId: string; cityId: string; name: string; zh: string; startSec: number | null; href: string; tags: Tag[] }[];
};

// Prefer a curated trip. Only infer a season from explicit season AND episode numbers.
function groupJourneys(videos: JourneyVideo[], trips: FpTrip[], d: Dict) {
  type Group = { title: string; entries: { video: JourneyVideo; episode?: number }[] };
  const groups = new Map<string, Group>();
  for (const video of videos) {
    const trip = trips.find(t => t.id === video.tripId);
    const season = video.title.match(/\bS(\d+)[,\s]+EP(\d+)\b/i);
    const episode = season?.[2] ?? video.title.match(/\bep\s*(\d+)\b/i)?.[1];
    const key = trip ? 'trip-' + trip.id : season ? 'season-' + season[1] : 'video-' + video.id;
    const title = trip?.name ?? (season ? fmt(d.creator.season, { n: season[1] }) : '');
    const group: Group = groups.get(key) ?? { title, entries: [] };
    group.entries.push({ video, episode: episode ? Number(episode) : undefined });
    groups.set(key, group);
  }
  for (const { entries } of groups.values()) {
    if (entries.every(e => e.episode != null)) entries.sort((a, b) => a.episode! - b.episode!);
    else entries.reverse(); // The data layer supplies newest videos first.
  }
  return groups;
}

function VideoPlacesCard({ video, city, d, collapsed, photo }: {
  video: JourneyVideo; city: string | null; d: Dict; collapsed: boolean; photo?: string;
}) {
  const [open, setOpen] = useState(!collapsed);
  const [expanded, setExpanded] = useState(false);
  // Each place once, in the order it first appears in the video (not a travel route), with all its times.
  const places = uniquePlaces(city ? video.stops.filter(s => s.cityId === city) : video.stops);
  const count = placesLabel(d, places.length);
  return (
    <article className="bg-white border border-line rounded-card p-4 sm:p-5">
      <h3>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}
          className="w-full text-left flex gap-3 items-center text-ink hover:text-cobalt">
          <span className="relative shrink-0 w-[28%] max-w-36 aspect-video overflow-hidden rounded-xl">
            <VideoCover v={video} photo={photo} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="font-semibold leading-snug text-[15px] line-clamp-2">{video.title}</span>
            <span className="block text-sm text-muted mt-1">{video.cityLabel} · {count} · {mmss(video.durationSec)}</span>
          </span>
          <svg className={open ? 'rotate-180' : ''} aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2"><path d="m3 6 5 5 5-5" /></svg>
        </button>
      </h3>
      {open && <>
        <ol className="mt-3 border-t border-line-soft">
          {places.slice(0, expanded ? places.length : 4).map(({ first: s, times }) => (
            <li key={s.poiId} className="flex gap-2.5 items-center py-3 min-h-[68px] not-last:border-b not-last:border-line-soft">
              <span aria-hidden="true" className="flex items-center justify-center shrink-0 size-6 rounded-full bg-ground text-cobalt">
                <svg viewBox="0 0 20 20" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M10 18s-5.5-4.9-5.5-9.5a5.5 5.5 0 0 1 11 0C15.5 13.1 10 18 10 18z" /><circle cx="10" cy="8.5" r="2" /></svg>
              </span>
              <Link href={s.href} className="flex-1 min-w-0 wrap-anywhere text-ink no-underline hover:underline">
                <span className="block font-semibold text-[15px] leading-snug">{s.name}</span>
                {s.zh && <span lang="zh" className="font-hanzi text-[13px] text-muted">{s.zh}</span>}
              </Link>
              <span className="hidden sm:flex"><TagIcons tags={s.tags} labels={d.tags} size={24} /></span>
              <span className="flex flex-wrap justify-end gap-1.5 shrink-0 max-w-[45%]">
                {times.map(t => <Link key={t} href={`${video.href}?t=${t}`} aria-label={`${s.name} · ${fmt(d.video.play, { t: mmss(t) })}`}
                  className="flex items-center gap-1 h-10 rounded-full text-cobalt font-semibold bg-ground px-2.5 text-[13px] no-underline tabular-nums hover:bg-cobalt hover:text-white">
                  <svg width="10" height="12" aria-hidden="true" viewBox="0 0 10 12" fill="currentColor"><path d="M1 1 9 6 1 11Z" /></svg>
                  {mmss(t)}
                </Link>)}
              </span>
            </li>
          ))}
        </ol>
        <div className="flex flex-wrap gap-2 mt-2">
          {places.length > 4 && <button type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}
            className="grow min-h-10 px-3 py-2 rounded-full bg-ground text-cobalt text-sm font-semibold">
            {expanded ? d.creator.fewer : fmt(d.creator.seeStops, { n: places.length })}
          </button>}
          <Link className="grow py-2.5 px-3 text-center rounded-full bg-cobalt text-white hover:bg-cobalt-dark hover:text-white text-sm font-semibold no-underline" href={video.href}>
            {d.creator.watch}
          </Link>
        </div>
      </>}
    </article>
  );
}

export function CreatorJourneys({ videos, city, trips, d, photos, selectedSeries }: {
  photos: Map<string, string | undefined>; selectedSeries?: string;
  videos: JourneyVideo[]; city: string | null; trips: FpTrip[]; d: Dict;
}) {
  const groups = groupJourneys(videos, trips, d);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 items-start gap-4">
      {[...groups].map(([key, { title, entries }]) => (
        <div key={key} className="contents">
          {title && title !== selectedSeries && <h2 className="col-span-full font-serif text-2xl">{title}</h2>}
          {entries.map(({ video }, i) => (
            <VideoPlacesCard key={video.id} video={video} city={city} d={d} photo={photos.get(city ?? video.cityIds[0])}
              collapsed={videos.length > 3 && (title ? i > 0 : video !== videos[0])} />
          ))}
        </div>
      ))}
    </div>
  );
}
