import 'server-only';
import { MongoClient } from 'mongodb';
import { DB_NAME, mongoClient } from './mongo';
import type { City, CityImage, Creator, Poi, PoiImage, Province, Trip, TripMusic, TripPhoto, Video, VideoStop } from './types';

// Data access layer.
//
// The site's data lives only in MongoDB Atlas (env MONGODB_URI, database "travelhub").
// Collections: provinces, cities, pois, creators, trips, videos, video_stops, city_images,
// trip_photos, trip_music, poi_images. Records keep the shapes in ./types.ts; _id is the record's id (video_stops:
// "<videoId>#<seq>") and `order` sets list order. Write new records with the gemini-job
// service (JOB=upsert, see pipeline/gemini-job/upsert.mjs) or directly in Atlas.
//
// Every page, generateMetadata and generateStaticParams calls `await loadData()` first.
// That keeps one complete snapshot in the server process's memory, shared by all routes, and
// refreshes it from Mongo (see FRESH_MS below). It doesn't use Next's data cache, which silently
// drops entries over 2 MB: this data is larger. The getters below stay synchronous and read the
// current snapshot, so components and helpers don't need to be async.

export const COLLECTIONS = ['provinces', 'cities', 'pois', 'creators', 'trips', 'videos', 'video_stops', 'city_images', 'trip_photos', 'trip_music', 'poi_images'] as const;
type Raw = {
  provinces: Province[]; cities: City[]; pois: Poi[]; creators: Creator[];
  trips: Trip[]; videos: Video[]; video_stops: VideoStop[]; city_images: CityImage[];
  trip_photos: TripPhoto[]; trip_music: TripMusic[]; poi_images: PoiImage[];
};

async function fetchRaw(oneOff = false): Promise<Raw> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set. The site reads all its data from MongoDB (see .env.example).');
  // At build time use a short-lived connection, so no open socket keeps a build worker alive.
  const conn = oneOff ? await new MongoClient(uri).connect() : await mongoClient();
  const db = conn.db(DB_NAME);
  const all = await Promise.all(
    COLLECTIONS.map((name) => db.collection(name).find({}, { projection: { _id: 0 } }).toArray()),
  ).finally(() => (oneOff ? conn.close() : undefined));
  // List order = `order`; records without one go last, in the order Mongo returns them.
  const sorted = (docs: Record<string, unknown>[]) =>
    docs
      .map((doc, i) => ({ doc, key: typeof doc.order === 'number' ? doc.order : Number.MAX_SAFE_INTEGER, i }))
      .sort((a, b) => a.key - b.key || a.i - b.i)
      .map(({ doc }) => { delete doc.order; return doc; });
  return Object.fromEntries(COLLECTIONS.map((name, i) => [name, sorted(all[i])])) as unknown as Raw;
}

type Snapshot = ReturnType<typeof build>;
type SiteData = { snapshot?: Snapshot; loadedAt: number; retryAt?: number; loading?: Promise<void> };
// On globalThis, because Next can load this module once per route bundle.
const g = globalThis as unknown as { __siteData?: SiteData };
const store: SiteData = (g.__siteData ??= { loadedAt: 0 });

/** Up to this age the snapshot is used as it is. */
const FRESH_MS = 10 * 60_000;
/** Up to this age it is still used, while a new one loads in the background. After that, pages wait for the new one. */
const STALE_MS = 60 * 60_000;
/** After a failed refresh the old snapshot stays in use, and Mongo is asked again, in the background, after this long. */
const RETRY_MS = 60_000;

/** Read Mongo and swap in a new snapshot. Calls made meanwhile share the same read. */
function refresh(): Promise<void> {
  // `next build` uses a short-lived connection, once per build worker.
  store.loading ??= fetchRaw(process.env.NEXT_PHASE === 'phase-production-build')
    .then((raw) => {
      store.snapshot = build(raw);
      store.loadedAt = Date.now();
      store.retryAt = undefined;
    })
    .catch((e) => {
      if (!store.snapshot) throw e;
      store.retryAt = Date.now() + RETRY_MS;
      console.error('Site data refresh failed; still serving the previous data.', e);
    })
    .finally(() => { store.loading = undefined; });
  return store.loading;
}

/** Load (or refresh) the data snapshot. Call this before using any getter. */
export async function loadData() {
  const now = Date.now();
  const age = now - store.loadedAt;
  if (store.snapshot && (age < FRESH_MS || now < (store.retryAt ?? 0))) return;
  const loading = refresh();
  if (!store.snapshot || (age >= STALE_MS && !store.retryAt)) await loading;
}

function snap(): Snapshot {
  if (!store.snapshot) throw new Error('Site data not loaded: call `await loadData()` at the start of the page.');
  return store.snapshot;
}

function build(raw: Raw) {
  const provinces = raw.provinces;
  const cities = raw.cities;
  const pois = raw.pois;
  const creators = raw.creators;
  const trips = raw.trips;
  const cityImages = new Map(raw.city_images.map((img) => [img.id, img]));
  const poiImages = new Map((raw.poi_images ?? []).map((img) => [img.id, img]));
  const stops = raw.video_stops.filter((s) => s.reviewStatus === 'approved');

  // Sample videos store "hours ago" so the home map always shows recent activity.
  // Real videos (from the YouTube pipeline) carry a real publishedAt.
  const SAMPLE_NOW = Date.now();
  const videos: Video[] = raw.videos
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

  // Lookup tables, so a page doesn't scan every stop and video for each card it shows.
  const groupBy = <T>(list: T[], keys: (x: T) => string[]) => {
    const groups = new Map<string, T[]>();
    for (const x of list) {
      for (const key of new Set(keys(x))) {
        const group = groups.get(key);
        if (group) group.push(x); else groups.set(key, [x]);
      }
    }
    return groups;
  };
  const poisByCity = groupBy(pois, (p) => [p.cityId]);
  const videosByCity = groupBy(videos, (v) => v.cityIds);
  const videosByCreator = groupBy(videos, (v) => [v.creatorId]);
  const stopsByPoi = groupBy(stops, (s) => [s.poiId]);
  const stopsByVideo = groupBy(stops, (s) => [s.videoId]);
  for (const list of stopsByVideo.values()) list.sort((a, b) => a.seq - b.seq);

  const getProvince = (id: string) => provinces.find((p) => p.id === id);
  const getCities = () => cities;
  const getCity = (id: string) => cityMap.get(id);
  const getPoi = (id: string) => poiMap.get(id);
  const getPois = () => pois;
  const getPoisByCity = (cityId: string) => [...(poisByCity.get(cityId) ?? [])];
  const getCreators = () => creators;
  const getCreator = (id: string) => creatorMap.get(id);
  const getVideos = () => videos;
  const getVideo = (id: string) => videoMap.get(id);
  const getTrip = (id: string) => tripMap.get(id);
  const getTripsByCreator = (creatorId: string) => trips.filter((t) => t.creatorId === creatorId);


  /** A video route = its approved stops ordered by seq, joined to their POIs. */
  function getRoute(videoId: string): StopWithPoi[] {
    return (stopsByVideo.get(videoId) ?? [])
      .map((s) => ({ ...s, poi: poiMap.get(s.poiId)! }))
      .filter((s) => s.poi);
  }

  const getVideosByCity = (cityId: string) => [...(videosByCity.get(cityId) ?? [])];
  const getVideosByCreator = (creatorId: string) => [...(videosByCreator.get(creatorId) ?? [])];

  /** Videos that stop at a POI, with the timestamp of that stop. */
  function getVideosAtPoi(poiId: string) {
    return (stopsByPoi.get(poiId) ?? [])
      .map((s) => ({ video: videoMap.get(s.videoId)!, stop: s }))
      .filter((x) => x.video);
  }

  /** Creator footprint = deduplicated POIs across all their videos, with visit counts. */
  function getFootprint(creatorId: string) {
    const counts = new Map<string, number>();
    for (const v of getVideosByCreator(creatorId)) {
      for (const s of getRoute(v.id)) counts.set(s.poiId, (counts.get(s.poiId) ?? 0) + 1);
    }
    return [...counts.entries()].map(([id, n]) => ({ poi: poiMap.get(id)!, visits: n }));
  }

  /** How many different creators feature a POI in their videos (approved stops only). */
  const poiCreators = new Map<string, Set<string>>();
  for (const s of stops) {
    const v = videoMap.get(s.videoId);
    if (!v) continue;
    const set = poiCreators.get(s.poiId) ?? new Set<string>();
    set.add(v.creatorId);
    poiCreators.set(s.poiId, set);
  }
  const getPoiCreatorCount = (poiId: string) => poiCreators.get(poiId)?.size ?? 0;

  function getRecentVideos(days: number) {
    const cutoff = Date.now() - days * 86400_000;
    return videos.filter((v) => Date.parse(v.publishedAt!) >= cutoff);
  }

  /** In-progress trips: the cities a creator has posted from so far, oldest first. */
  function getActiveTrips() {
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

  const getCityImageInfo = (cityId: string) => cityImages.get(cityId);
  const getCityImageInfos = () => raw.city_images;
  const getPoiImageInfo = (poiId: string) => poiImages.get(poiId);
  const getTripPhotoInfos = () => raw.trip_photos ?? [];
  const getTripMusicInfos = () => raw.trip_music ?? [];

  const stats = () => ({ cities: cities.length, creators: creators.length, routes: videos.length, sights: pois.length });

  return { getProvince, getCities, getCity, getPoi, getPois, getPoisByCity, getCreators, getCreator, getVideos, getVideo, getTrip, getTripsByCreator, getRoute, getVideosByCity, getVideosByCreator, getVideosAtPoi, getPoiCreatorCount, getFootprint, getRecentVideos, getActiveTrips, getCityImageInfo, getCityImageInfos, getPoiImageInfo, getTripPhotoInfos, getTripMusicInfos, stats };
}

export type StopWithPoi = VideoStop & { poi: Poi };

export const getProvince = (...a: Parameters<Snapshot['getProvince']>) => snap().getProvince(...a);
export const getCities = (...a: Parameters<Snapshot['getCities']>) => snap().getCities(...a);
export const getCity = (...a: Parameters<Snapshot['getCity']>) => snap().getCity(...a);
export const getPoi = (...a: Parameters<Snapshot['getPoi']>) => snap().getPoi(...a);
export const getPois = (...a: Parameters<Snapshot['getPois']>) => snap().getPois(...a);
export const getPoisByCity = (...a: Parameters<Snapshot['getPoisByCity']>) => snap().getPoisByCity(...a);
export const getCreators = (...a: Parameters<Snapshot['getCreators']>) => snap().getCreators(...a);
export const getCreator = (...a: Parameters<Snapshot['getCreator']>) => snap().getCreator(...a);
export const getVideos = (...a: Parameters<Snapshot['getVideos']>) => snap().getVideos(...a);
export const getVideo = (...a: Parameters<Snapshot['getVideo']>) => snap().getVideo(...a);
export const getTrip = (...a: Parameters<Snapshot['getTrip']>) => snap().getTrip(...a);
export const getTripsByCreator = (...a: Parameters<Snapshot['getTripsByCreator']>) => snap().getTripsByCreator(...a);
export const getRoute = (...a: Parameters<Snapshot['getRoute']>) => snap().getRoute(...a);
export const getVideosByCity = (...a: Parameters<Snapshot['getVideosByCity']>) => snap().getVideosByCity(...a);
export const getVideosByCreator = (...a: Parameters<Snapshot['getVideosByCreator']>) => snap().getVideosByCreator(...a);
export const getVideosAtPoi = (...a: Parameters<Snapshot['getVideosAtPoi']>) => snap().getVideosAtPoi(...a);
export const getPoiCreatorCount = (...a: Parameters<Snapshot['getPoiCreatorCount']>) => snap().getPoiCreatorCount(...a);
export const getFootprint = (...a: Parameters<Snapshot['getFootprint']>) => snap().getFootprint(...a);
export const getRecentVideos = (...a: Parameters<Snapshot['getRecentVideos']>) => snap().getRecentVideos(...a);
export const getActiveTrips = (...a: Parameters<Snapshot['getActiveTrips']>) => snap().getActiveTrips(...a);
export const getCityImageInfo = (...a: Parameters<Snapshot['getCityImageInfo']>) => snap().getCityImageInfo(...a);
export const getCityImageInfos = (...a: Parameters<Snapshot['getCityImageInfos']>) => snap().getCityImageInfos(...a);
export const getPoiImageInfo = (...a: Parameters<Snapshot['getPoiImageInfo']>) => snap().getPoiImageInfo(...a);
export const getTripPhotoInfos = () => snap().getTripPhotoInfos();
export const getTripMusicInfos = () => snap().getTripMusicInfos();
export const stats = (...a: Parameters<Snapshot['stats']>) => snap().stats(...a);
