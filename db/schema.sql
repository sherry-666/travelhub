-- Postgres + PostGIS schema for the production data model (product plan, "Data model").
-- The MVP reads the same shapes from data/seed/*.json via src/lib/data.ts;
-- swap those function bodies for queries against these tables when moving to a database.
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE province (
  id text PRIMARY KEY, wikidata_id text, name_zh text NOT NULL
);
CREATE TABLE city (
  id text PRIMARY KEY, province_id text NOT NULL REFERENCES province(id), wikidata_id text,
  name_zh text NOT NULL, seal text, geom geography(Point, 4326) NOT NULL, zoom real DEFAULT 11,
  days_suggested text
);
-- WGS-84 only. Coordinates from Chinese map providers (GCJ-02 / BD-09) must be converted first.
CREATE TABLE poi (
  id text PRIMARY KEY, city_id text NOT NULL REFERENCES city(id), type text NOT NULL,
  geom geography(Point, 4326) NOT NULL, coord_source text NOT NULL,
  wikidata_id text, osm_id text, name_zh text NOT NULL, visit_time text
);
CREATE INDEX poi_geom_idx ON poi USING gist (geom);
CREATE TABLE poi_alias (
  poi_id text REFERENCES poi(id) ON DELETE CASCADE, alias text NOT NULL, lang text,
  PRIMARY KEY (poi_id, alias)
);
CREATE INDEX poi_alias_trgm ON poi_alias USING gin (alias gin_trgm_ops);

-- Localized text for any entity/field: ('city','chengdu','tagline','es','...').
CREATE TABLE translation (
  entity text NOT NULL, entity_id text NOT NULL, field text NOT NULL, lang text NOT NULL,
  value text NOT NULL, machine boolean DEFAULT false, reviewed boolean DEFAULT false,
  PRIMARY KEY (entity, entity_id, field, lang)
);

CREATE TABLE creator (
  id text PRIMARY KEY, youtube_channel_id text UNIQUE, name text NOT NULL, language text NOT NULL,
  bio text, opted_in boolean DEFAULT false, created_at timestamptz DEFAULT now()
);
CREATE TABLE trip (
  id text PRIMARY KEY, creator_id text NOT NULL REFERENCES creator(id), in_progress boolean DEFAULT false, color text
);
CREATE TABLE video (
  id text PRIMARY KEY, youtube_video_id text UNIQUE, creator_id text NOT NULL REFERENCES creator(id),
  trip_id text REFERENCES trip(id), language text NOT NULL, title text NOT NULL, description text,
  duration_sec int NOT NULL, published_at timestamptz,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','published','hidden')),
  fetched_at timestamptz DEFAULT now()
);
CREATE INDEX video_published_idx ON video (published_at DESC) WHERE status = 'published';
CREATE TABLE video_city (
  video_id text REFERENCES video(id) ON DELETE CASCADE, city_id text REFERENCES city(id),
  PRIMARY KEY (video_id, city_id)
);
-- A route is a video's approved stops ordered by seq. A footprint is the distinct POIs
-- across a creator's approved stops.
CREATE TABLE video_stop (
  video_id text REFERENCES video(id) ON DELETE CASCADE, seq int NOT NULL,
  poi_id text NOT NULL REFERENCES poi(id), start_sec int,
  source text NOT NULL CHECK (source IN ('chapters','llm','gemini','manual','creator')),
  confidence real, review_status text NOT NULL DEFAULT 'pending' CHECK (review_status IN ('pending','approved','rejected')),
  reviewed_by text, reviewed_at timestamptz,
  PRIMARY KEY (video_id, seq)
);
CREATE INDEX video_stop_poi_idx ON video_stop (poi_id) WHERE review_status = 'approved';
