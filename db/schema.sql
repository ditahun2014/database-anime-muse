-- animasi-db schema (SQLite)
-- Satu karya (work) bisa punya banyak season, episode, dan release.
-- Release = satu video YouTube resmi di satu channel (bahasa/wilayah tertentu).

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS channels (
  slug               TEXT PRIMARY KEY,          -- mis. muse-indonesia
  handle             TEXT NOT NULL UNIQUE,      -- mis. @MuseIndonesia
  youtube_channel_id TEXT UNIQUE,               -- UC...
  name               TEXT,                      -- nama resmi hasil verifikasi
  url                TEXT NOT NULL,
  owner              TEXT,                      -- perusahaan pemilik
  kind               TEXT,                      -- distributor | studio | franchise | broadcaster
  base_country       TEXT,                      -- kode negara basis channel
  languages          TEXT,                      -- JSON array: audio/subtitle utama
  focus              TEXT,                      -- JSON array: jp-anime, cn-donghua, kids, ...
  official_status    TEXT DEFAULT 'unverified',-- verified | unverified
  notes              TEXT,
  first_seen_at      TEXT,
  last_checked_at    TEXT
);

CREATE TABLE IF NOT EXISTS works (
  slug            TEXT PRIMARY KEY,
  canonical_title TEXT NOT NULL,
  original_title  TEXT,
  origin_country  TEXT,               -- JP, CN, KR, MY, ID, US, ...
  origin_type     TEXT,               -- anime | donghua | aeni | western | local | other
  format          TEXT,               -- tv | movie | ona | ova | short | special
  year_start      INTEGER,
  year_end        INTEGER,
  status          TEXT,               -- ongoing | completed | unknown
  genres          TEXT,               -- JSON array
  studios         TEXT,               -- JSON array
  synopsis_id     TEXT,
  synopsis_en     TEXT,
  poster_url      TEXT,
  rating          REAL,
  external_ids    TEXT,               -- JSON: {mal, anilist, tmdb, imdb, wikidata}
  created_at      TEXT,
  updated_at      TEXT
);

CREATE TABLE IF NOT EXISTS work_titles (
  work_slug TEXT NOT NULL REFERENCES works(slug),
  title     TEXT NOT NULL,
  language  TEXT,                     -- id | en | ja | zh | ko | romaji | native
  kind      TEXT,                     -- canonical | alt | original | english | indonesian
  source    TEXT,
  PRIMARY KEY (work_slug, title, language)
);

CREATE TABLE IF NOT EXISTS seasons (
  id              INTEGER PRIMARY KEY,
  work_slug       TEXT NOT NULL REFERENCES works(slug),
  season_number   INTEGER NOT NULL DEFAULT 1,
  title           TEXT,
  year            INTEGER,
  episodes_expected INTEGER,
  UNIQUE (work_slug, season_number)
);

CREATE TABLE IF NOT EXISTS episodes (
  id         INTEGER PRIMARY KEY,
  season_id  INTEGER NOT NULL REFERENCES seasons(id),
  number     REAL NOT NULL,           -- REAL agar episode 12.5 bisa dicatat
  title      TEXT,
  air_date   TEXT,
  UNIQUE (season_id, number)
);

CREATE TABLE IF NOT EXISTS playlists (
  youtube_playlist_id TEXT PRIMARY KEY,
  channel_slug TEXT REFERENCES channels(slug),
  title        TEXT,
  work_slug    TEXT REFERENCES works(slug),
  season_id    INTEGER REFERENCES seasons(id),
  kind         TEXT DEFAULT 'unknown', -- series | season | compilation | promo | unknown
  video_count  INTEGER,
  first_seen_at TEXT,
  last_seen_at  TEXT
);

-- Satu baris = satu video resmi yang bisa ditonton/di-embed.
CREATE TABLE IF NOT EXISTS releases (
  youtube_video_id   TEXT PRIMARY KEY,
  work_slug          TEXT REFERENCES works(slug),
  season_id          INTEGER REFERENCES seasons(id),
  episode_id         INTEGER REFERENCES episodes(id), -- NULL untuk film/spesial
  channel_slug       TEXT NOT NULL REFERENCES channels(slug),
  playlist_id        TEXT REFERENCES playlists(youtube_playlist_id),
  kind               TEXT,            -- episode | movie | special | trailer | op-ed | short | compilation
  audio_language     TEXT,            -- ja | id | en | zh | ko | ...
  subtitle_languages TEXT,            -- JSON array
  region_note        TEXT,            -- catatan ketersediaan wilayah bila diketahui
  embeddable         INTEGER,         -- 1/0/NULL belum dicek
  availability       TEXT DEFAULT 'public', -- public | private | deleted | region-locked
  published_at       TEXT,
  duration_sec       INTEGER,
  view_count         INTEGER,
  last_checked_at    TEXT
);

-- Lapisan raw: semua video hasil panen, sebelum diklasifikasi/dikelompokkan.
CREATE TABLE IF NOT EXISTS raw_videos (
  youtube_video_id TEXT PRIMARY KEY,
  channel_slug     TEXT NOT NULL REFERENCES channels(slug),
  title            TEXT,
  duration_sec     INTEGER,
  published_at     TEXT,
  view_count       INTEGER,
  availability     TEXT,
  classification   TEXT,              -- hasil parser fase 2
  parsed_series    TEXT,
  parsed_season    INTEGER,
  parsed_episode   REAL,
  parse_confidence REAL,
  raw_json         TEXT,
  first_seen_at    TEXT,
  last_seen_at     TEXT
);

CREATE TABLE IF NOT EXISTS raw_playlist_items (
  playlist_id      TEXT NOT NULL,
  youtube_video_id TEXT NOT NULL,
  position         INTEGER,
  PRIMARY KEY (playlist_id, youtube_video_id)
);

CREATE INDEX IF NOT EXISTS idx_releases_work ON releases(work_slug);
CREATE INDEX IF NOT EXISTS idx_releases_channel ON releases(channel_slug);
CREATE INDEX IF NOT EXISTS idx_raw_channel ON raw_videos(channel_slug);
CREATE INDEX IF NOT EXISTS idx_raw_classification ON raw_videos(classification);
