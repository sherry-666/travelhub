import 'server-only';
import provincesJson from '../../data/seed/provinces.json';
import citiesJson from '../../data/seed/cities.json';
import poisJson from '../../data/seed/pois.json';
import creatorsJson from '../../data/seed/creators.json';
import tripsJson from '../../data/seed/trips.json';
import videosJson from '../../data/seed/videos.json';
import stopsJson from '../../data/seed/video_stops.json';
import type { City, Creator, Poi, Province, Trip, Video, VideoStop } from './types';

// Data access layer. Today it reads the JSON seed files in data/seed/.
// To move to Postgres + PostGIS (db/schema.sql), keep these function
// signatures and swap the bodies for SQL queries.

const provinces = provincesJson as Province[];
const cities = citiesJson as City[];
const pois = poisJson as Poi[];
const creators = creatorsJson as Creator[];
const trips = tripsJson as Trip[];
const stops = (stopsJson as VideoStop[]).filter((s) => s.reviewStatus === 'approved');

// Sample videos store "hours ago" so the home map always shows recent activity.
// Real videos (from the YouTube pipeline) carry a real publishedAt.
const SAMPLE_NOW = Date.now();
const videos: Video[] = (videosJson as Video[])
  .filter((v) => v.status === 'published')
  .map((v) => ({
    ...v,
    publishedAt: v.publishedAt ?? new Date(SAMPLE_NOW - (v.publishedHoursAgo ?? 0) * 3600_000).toISOString(),
  }))
  .sort((a, b) => Date.parse(b.publishedAt!) - Date.parse(a.publishedAt!));

const byId = <T extends { id: string }>(list: T[]) => new Map(list.map((x) => [x.id, x]));
const poiMap = byId(pois);
const cityMap = byId(cities);
const creatorMap = byId(creators);
const videoMap = byId(videos);
const tripMap = byId(trips);

export const getProvince = (id: string) => provinces.find((p) => p.id === id);
export const getCities = () => cities;
export const getCity = (id: string) => cityMap.get(id);
export const getPoi = (id: string) => poiMap.get(id);
export const getPois = () => pois;
export const getPoisByCity = (cityId: string) => pois.filter((p) => p.cityId === cityId);
export const getCreators = () => creators;
export const getCreator = (id: string) => creatorMap.get(id);
export const getVideos = () => videos;
export const getVideo = (id: string) => videoMap.get(id);
export const getTrip = (id: string) => tripMap.get(id);
export const getTripsByCreator = (creatorId: string) => trips.filter((t) => t.creatorId === creatorId);

export type StopWithPoi = VideoStop & { poi: Poi };

/** A video route = its approved stops ordered by seq, joined to their POIs. */
export function getRoute(videoId: string): StopWithPoi[] {
  return stops
    .filter((s) => s.videoId === videoId)
    .sort((a, b) => a.seq - b.seq)
    .map((s) => ({ ...s, poi: poiMap.get(s.poiId)! }))
    .filter((s) => s.poi);
}

export const getVideosByCity = (cityId: string) => videos.filter((v) => v.cityIds.includes(cityId));
export const getVideosByCreator = (creatorId: string) => videos.filter((v) => v.creatorId === creatorId);

/** Videos that stop at a POI, with the timestamp of that stop. */
export function getVideosAtPoi(poiId: string) {
  return stops
    .filter((s) => s.poiId === poiId)
    .map((s) => ({ video: videoMap.get(s.videoId)!, stop: s }))
    .filter((x) => x.video);
}

/** Creator footprint = deduplicated POIs across all their videos, with visit counts. */
export function getFootprint(creatorId: string) {
  const counts = new Map<string, number>();
  for (const v of getVideosByCreator(creatorId)) {
    for (const s of getRoute(v.id)) counts.set(s.poiId, (counts.get(s.poiId) ?? 0) + 1);
  }
  return [...counts.entries()].map(([id, n]) => ({ poi: poiMap.get(id)!, visits: n }));
}

export function getRecentVideos(days: number) {
  const cutoff = Date.now() - days * 86400_000;
  return videos.filter((v) => Date.parse(v.publishedAt!) >= cutoff);
}

/** In-progress trips: the cities a creator has posted from so far, oldest first. */
export function getActiveTrips() {
  return trips
    .filter((t) => t.inProgress)
    .map((t) => {
      const vids = videos.filter((v) => v.tripId === t.id).slice().reverse();
      const cityIds: string[] = [];
      for (const v of vids) for (const c of v.cityIds) if (cityIds.at(-1) !== c) cityIds.push(c);
      return { trip: t, creator: creatorMap.get(t.creatorId)!, videos: vids, cityIds };
    })
    .filter((x) => x.cityIds.length > 1);
}

export const stats = () => ({ cities: cities.length, creators: creators.length, routes: videos.length, sights: pois.length });
