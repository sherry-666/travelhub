import type { Tag } from '@/lib/types';

/** One place (POI) in a video, once, in the order it first appears. Built on the server. */
export type VideoPlace = {
  poiId: string; name: string; zh: string;
  cityId: string; cityName: string; typeLabel: string; tags: Tag[];
  sightHref: string;
  /** What the creator does here (from the video's notes), else the place's own summary. */
  text: string;
  /** Every time the place appears in the video, in seconds, sorted. Empty when no time is known. */
  times: number[];
  /** Exact spot unknown: lng/lat are only the city centre, so the map gets no pin for it. */
  approx: boolean; lng: number; lat: number;
  /** A real photo of this place, with its credit. */
  photo?: { src: string; alt: string; artist: string; licence: string; page: string; licenceUrl?: string };
  /** Otherwise, at most once per city in a video: the city's own watercolour, labelled as such. */
  art?: { src: string };
  /** Creators (deduplicated) who feature this place anywhere on the site, this one first. */
  creators: { count: number; faces: { id: string; name: string; initials: string; tint: string; avatar?: string }[] };
};

/** A moment in the video where a place starts (a chapter marker). Sorted by time. */
export type VideoClip = { poiId: string; sec: number };

/** A city some of whose places have no exact spot: one soft marker for the city, never one per place. */
export type VideoArea = { cityId: string; name: string; lng: number; lat: number };
