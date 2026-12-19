import 'server-only';
import { unstable_cache } from 'next/cache';
import { MongoClient } from 'mongodb';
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
// That fetches all collections through Next's data cache (refreshed at most hourly, tag
// "site-data") and swaps in a complete new snapshot. The getters below stay synchronous
// and read the current snapshot, so components and helpers don't need to be async.

export const DB_NAME = 'travelhub';
export const COLLECTIONS = ['provinces', 'cities', 'pois', 'creators', 'trips', 'videos', 'video_stops', 'city_images', 'trip_photos', 'trip_music', 'poi_images'] as const;
type Raw = {
  provinces: Province[]; cities: City[]; pois: Poi[]; creators: Creator[];
  trips: Trip[]; videos: Video[]; video_stops: VideoStop[]; city_images: CityImage[];
  trip_photos: TripPhoto[]; trip_music: TripMusic[]; poi_images: PoiImage[];
};

const g = globalThis as unknown as { __mongo?: Promise<MongoClient> };
function client() {
  g.__mongo ??= new MongoClient(process.env.MONGODB_URI!, { maxPoolSize: 5 }).connect();
  return g.__mongo;
}

async function fetchRaw(oneOff = false): Promise<Raw> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('MONGODB_URI is not set. The site reads all its data from MongoDB (see .env.example).');
  // At build time use a short-lived connection, so no open socket keeps a build worker alive.
  const conn = oneOff ? await new MongoClient(uri).connect() : await client();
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

export const SITE_DATA_TAG = 'site-data';
const cachedFetch = unstable_cache(() => fetchRaw(), ['site-data-v1'], { revalidate: 3600, tags: [SITE_DATA_TAG] });
// `next build` reads Mongo directly (once per build worker), so a deploy always starts
// from the current data (Next's data cache can be carried over between builds).
let buildRaw: Promise<Raw> | null = null;
const cachedRaw = () =>
  process.env.NEXT_PHASE === 'phase-production-build' ? (buildRaw ??= fetchRaw(true)) : cachedFetch();

type Snapshot = ReturnType<typeof build>;
let S: Snapshot | null = null;
let loadedFrom: Raw | null = null;

/** Load (or refresh) the data snapshot. Call this before using any getter. */
export async function loadData() {
  const raw = await cachedRaw();
  if (raw !== loadedFrom) {
    S = build(raw);
    loadedFrom = raw;
  }
}

function snap(): Snapshot {
  if (!S) throw new Error('Site data not loaded: call `await loadData()` at the start of the page.');
  return S;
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

  const getProvince = (id: string) => provinces.find((p) => p.id === id);
  const getCities = () => cities;
  const getCity = (id: string) => cityMap.get(id);
  const getPoi = (id: string) => poiMap.get(id);
  const getPois = () => pois;
  const getPoisByCity = (cityId: string) => pois.filter((p) => p.cityId === cityId);
  const getCreators = () => creators;
  const getCreator = (id: string) => creatorMap.get(id);
  const getVideos = () => videos;
  const getVideo = (id: string) => videoMap.get(id);
  const getTrip = (id: string) => tripMap.get(id);
  const getTripsByCreator = (creatorId: string) => trips.filter((t) => t.creatorId === creatorId);


  /** A video route = its approved stops ordered by seq, joined to their POIs. */
  function getRoute(videoId: string): StopWithPoi[] {
    return stops
      .filter((s) => s.videoId === videoId)
      .sort((a, b) => a.seq - b.seq)
      .map((s) => ({ ...s, poi: poiMap.get(s.poiId)! }))
      .filter((s) => s.poi);
  }

  const getVideosByCity = (cityId: string) => videos.filter((v) => v.cityIds.includes(cityId));
  const getVideosByCreator = (creatorId: string) => videos.filter((v) => v.creatorId === creatorId);

  /** Videos that stop at a POI, with the timestamp of that stop. */
  function getVideosAtPoi(poiId: string) {
    return stops
      .filter((s) => s.poiId === poiId)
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
