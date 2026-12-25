// Shapes mirror the tables in db/schema.sql (see the product plan's data model).
export const LOCALES = ['en', 'es', 'fr'] as const;
export type Locale = (typeof LOCALES)[number];
/** Languages the videos and creators speak: more than the site itself has. */
export const VIDEO_LANGS = ['en', 'es', 'fr', 'pt', 'zh'] as const;
export type VideoLang = (typeof VIDEO_LANGS)[number];
/** Text in several languages. English is required; es/fr fall back to English. */
export type I18nText = { en: string; es?: string; fr?: string };

/** Topic tags shown as icons on videos and places. */
export const TAGS = ['food', 'nature', 'culture'] as const;
export type Tag = (typeof TAGS)[number];

export interface Province { id: string; wikidataId: string | null; name: I18nText & { zh: string } }

export interface City {
  id: string; provinceId: string; wikidataId: string | null;
  zh: string; seal: string; lng: number; lat: number; zoom: number; tint: string;
  name: I18nText; tagline: I18nText; intro: I18nText; bestTime: I18nText; daysSuggested: string;
  /** Trip.com page for the city, only when one is known to exist. */
  tripUrl?: string;
}

export interface Poi {
  id: string; cityId: string; type: string;
  /** WGS-84. Never store GCJ-02/BD-09 here; convert first and record coordSource. */
  lat: number; lng: number; coordSource: string;
  wikidataId: string | null; osmId: string | null;
  zh: string; name: I18nText; aliases: string[]; visitTime: string; summary: I18nText;
  /** Overrides the tags derived from `type`. */
  tags?: Tag[];
  /** Trip.com page for the place, only when one is known to exist. Never guess a URL. */
  tripUrl?: string;
  /** Street address as written on the place's own sign (Chinese). */
  address?: string;
}

export interface Creator {
  id: string; name: string; language: VideoLang; initials: string; tint: string;
  youtubeChannelId: string | null; bio: string; sample?: boolean;
  /** Profile picture from their YouTube channel, served from public/ (e.g. /creators/ludwig.jpg). */
  avatar?: string;
}

export interface Trip { id: string; creatorId: string; name: I18nText; inProgress: boolean; color: string }

export interface Video {
  id: string; youtubeVideoId: string | null; creatorId: string; language: VideoLang; title: string;
  durationSec: number; publishedAt: string | null; publishedHoursAgo?: number;
  cityIds: string[]; tripId: string | null; status: 'published' | 'pending' | 'hidden'; sample?: boolean;
}

export interface VideoStop {
  videoId: string; poiId: string; seq: number; startSec: number | null;
  note: I18nText | null; legToNext: I18nText | null;
  source: 'chapters' | 'llm' | 'gemini' | 'manual' | 'creator';
  confidence: number; reviewStatus: 'pending' | 'approved' | 'rejected';
}

/** One free-licence photo per city, from Wikimedia Commons (collection city_images, id = city id). */
export interface CityImage {
  id: string;       // the city's id
  file: string;     // Commons file name, e.g. "File:Lujiazui from The Bund.jpg"
  artist: string;   // author as Commons credits them
  licence: string;  // e.g. "CC BY-SA 4.0", "CC0"
  shows?: string;   // what the photo shows, in English
}

/**
 * One free-licence photo of a place (POI), from Wikimedia Commons (collection poi_images, id = POI id).
 * Same shape as a city photo. Only add a photo that really shows this place.
 */
export type PoiImage = CityImage;

/** One of the four real photos in a quiz trip's 10-second reveal clip (Wikimedia Commons). */
export interface TripPhoto {
  id: string;       // "<quiz trip id>-<1..4>", e.g. "shanghai-1"; also the file name in public/trips/
  trip: string;     // quiz trip id (src/lib/favoritesQuiz.ts TRIPS)
  file: string;     // Commons file name
  artist: string;
  licence: string;
  shows?: string;   // what the photo shows, in English
}

/** The music under a quiz trip's reveal clip: one free-licence recording from Wikimedia Commons. */
export interface TripMusic {
  id: string;       // = trip; also the file name in public/music/
  trip: string;     // quiz trip id (src/lib/favoritesQuiz.ts TRIPS)
  file: string;     // Commons file name
  artist: string;
  licence: string;
  shows?: string;   // what the music is, in English
  start?: number;   // seconds into the recording where the clip's music starts
}
