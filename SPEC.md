# Omnilog — MVP Specification

> A clean, fast, all-in-one personal media tracker for **games**, **movies**, **shows**, and **books** — with **music** planned next.

**Mascot:** A **beaver** (custom artwork TBD — "collecting logs"). The MVP reserves clean placeholder slots for the beaver mark in the header, empty states, footer, and favicon/app icons so custom illustrations can drop in later with no layout rework.

---

## 1. Goals & Scope

### MVP Goals
- Single-owner, **non-commercial personal tracker** with a **public read-only view** (anyone can browse; only the owner can add, edit, or delete).
- **Web first**, designed to iterate rapidly to an MVP.
- **Simple, poster-forward UI** inspired by [getsequel.app](https://getsequel.app), with **Light & Dark** themes (defaulting to system preference).
- **Public JSON API** so a personal website can display a live preview (e.g., *Currently Consuming*, *Recently Completed*) and link back to Omnilog.
- **Future-ready architecture** so future **iOS/Android** apps and a potential **Tauri** desktop app reuse the same API (and Tauri can wrap the Vite frontend directly).

### Explicit Non-Goals (Deferred to v2+)
- **Music tracking** (keep schema ready and show a subtle disabled `Music · Soon` pill in the UI, no music API integration in MVP).
- **Recommendation algorithm** (possible future feature).
- **Multi-user accounts / social features** (keeps MVP lean and compatible with free non-commercial API tiers).
- **Granular progress tracking** (episode check-offs, book page counts/percentages, game hours played).
- **Rewatch / replay / reread multi-log history** (one active record per item in MVP).
- **CSV imports** (Letterboxd, Goodreads, Backloggd, Trakt).
- **Iframe embed widget** (`/embed` route — JSON API comes first).
- **R2 cover image mirroring** (link directly to source CDN URLs in MVP).
- **Mobile & Tauri builds** (web comes first).

---

## 2. Architecture & Tech Stack

All MVP infrastructure targets **free tiers** with **zero database sleeping**:

| Layer | Choice | Why |
| --- | --- | --- |
| Frontend | **React + Vite + TypeScript + Tailwind CSS** | Fast iteration, wraps directly into Tauri later |
| Backend / Edge | **Hono** on **Cloudflare Workers** | Serves both `/api/*` and the built Vite SPA static assets |
| Database | **Cloudflare D1 (SQLite)** + **Drizzle ORM** | Free, zero cold-sleep, type-safe schema & migrations |
| Owner Auth | **Single-owner password secret + signed `HttpOnly` session cookie** | Zero third-party auth setup; structured so Bearer tokens can be added later for mobile/Tauri |
| Hosting | **Cloudflare Workers** (Wrangler) | Single deployment unit for API + SPA |

### Suggested Repository Layout
```text
omnilog/
├── SPEC.md
├── package.json
├── wrangler.jsonc
├── drizzle.config.ts
├── src/
│   ├── client/              # React + Vite SPA (also reusable in Tauri later)
│   │   ├── components/      # Poster cards, filters, theme toggle, beaver mascot slots
│   │   ├── pages/           # Home, Library, Timeline, ItemDetail, Admin/Login
│   │   ├── lib/             # API client, date formatting, theme helpers
│   │   └── main.tsx
│   ├── worker/              # Hono API on Cloudflare Workers
│   │   ├── index.ts         # App entry, routes, CORS, static asset fallback
│   │   ├── auth.ts          # Password check, signed cookie session middleware
│   │   ├── db/              # Drizzle schema & D1 connection
│   │   ├── providers/       # TMDB, IGDB (Twitch OAuth), Open Library, Google Books
│   │   └── routes/          # /api/public/*, /api/auth/*, /api/items/*, /api/search/*
│   └── shared/              # Shared TypeScript types, Zod schemas, enums
└── drizzle/                 # Generated SQL migrations
```

---

## 3. Data Sources & Licensing

Because Omnilog is strictly **personal and non-commercial**, it qualifies for the free tiers below. All fetched metadata is cached in D1 when an item is added so browsing never hits external APIs.

| Media Type | Primary Source | Fallback | Auth | Rate Limits & Rules |
| --- | --- | --- | --- | --- |
| **Movies** | **TMDB** | Manual entry | API Read Access Token / Key | Free for non-commercial use. **Must attribute TMDB and display the TMDB logo.** |
| **Shows** | **TMDB** | Manual entry | API Read Access Token / Key | Same as Movies. |
| **Games** | **IGDB** | Manual entry | Twitch OAuth Client Credentials (`Client-ID` + `Client-Secret`) | Free for non-commercial use. **4 req/s, max 8 concurrent.** Cache OAuth token in memory/D1 (~60-day TTL). |
| **Books** | **Open Library** | **Google Books** | Open Library: none (send descriptive `User-Agent` with contact email); Google Books: free API key | Open Library: ~1–3 req/s polite rate. Google Books: default free daily quota (~1,000 req/day). |
| **Music** *(Planned Soon)* | TBD (e.g., MusicBrainz + Cover Art Archive) | Manual entry | — | Deferred from MVP. |

> **Why not IMDb?** IMDb does not offer a free developer API. TMDB covers movies and TV with clean metadata and high-resolution posters/backdrops.

### Cover & Backdrop Images
- Store direct CDN URLs from the source providers in D1 (no R2 bucket required for MVP):
  - **TMDB:** `w500` posters, `w1280` backdrops.
  - **IGDB:** rewrite cover/screenshot hashes to `https://images.igdb.com/igdb/image/upload/t_cover_big/{id}.jpg` (and `t_720p` for backdrops).
  - **Open Library:** `https://covers.openlibrary.org/b/id/{cover_id}-L.jpg` (fallback to Google Books thumbnail upgraded to `https://`).
- Render a clean typographic/beaver-silhouette fallback card when a cover URL is missing or fails to load.

---

## 4. Tracking Model ("Simple+")

| Field | Values / Format | Notes |
| --- | --- | --- |
| `media_type` | `game` \| `movie` \| `show` \| `book` \| `music` *(reserved)* | `music` is reserved in schema/types for future rollout. |
| `status` | `backlog` \| `in_progress` \| `completed` \| `paused` \| `dropped` | Displayed with natural labels per media type if desired (e.g., Watchlist / Readlist / Backlog). |
| `rating_half_stars` | Integer `1..10` or `NULL` | Rendered as `0.5`–`5.0` stars (avoids float precision issues). |
| `started_at` / `completed_at` | `YYYY-MM-DD`, `YYYY-MM`, `YYYY`, or `NULL` | Paired with precision fields (`exact` \| `month` \| `year`) for fuzzy historical entries. |
| `notes` | Plain text / short markdown, optional | Personal thoughts or one-line takeaway. |
| `external_source` | `tmdb` \| `igdb` \| `openlibrary` \| `googlebooks` \| `manual` | Tracks origin for links and attribution. |
| `external_id` | String or `NULL` | Deduplicates items (`UNIQUE(external_source, external_id)` when non-null). |

---

## 5. D1 Database Schema (SQLite / Drizzle)

```sql
CREATE TABLE items (
  id TEXT PRIMARY KEY,                     -- UUID / nanoid
  slug TEXT NOT NULL UNIQUE,               -- Human-friendly URL slug (e.g. 'elden-ring-2022')
  media_type TEXT NOT NULL CHECK (
    media_type IN ('game', 'movie', 'show', 'book', 'music')
  ),
  title TEXT NOT NULL,
  subtitle_or_creator TEXT,                -- Director / Author / Developer / Showrunner
  release_year INTEGER,
  overview TEXT,
  genres_json TEXT,                        -- JSON array of strings, e.g. '["RPG","Action"]'
  cover_url TEXT,
  backdrop_url TEXT,
  external_source TEXT NOT NULL CHECK (
    external_source IN ('tmdb', 'igdb', 'openlibrary', 'googlebooks', 'manual')
  ),
  external_id TEXT,
  external_url TEXT,                       -- Canonical link to TMDB / IGDB / Open Library / etc.
  extra_json TEXT,                         -- Provider-specific metadata (ISBN, platforms, runtime, seasons, pages)

  -- User tracking state
  status TEXT NOT NULL DEFAULT 'backlog' CHECK (
    status IN ('backlog', 'in_progress', 'completed', 'paused', 'dropped')
  ),
  rating_half_stars INTEGER CHECK (
    rating_half_stars IS NULL OR (rating_half_stars BETWEEN 1 AND 10)
  ),
  started_at TEXT,                         -- 'YYYY-MM-DD' | 'YYYY-MM' | 'YYYY'
  started_precision TEXT CHECK (
    started_precision IS NULL OR started_precision IN ('exact', 'month', 'year')
  ),
  completed_at TEXT,                       -- 'YYYY-MM-DD' | 'YYYY-MM' | 'YYYY'
  completed_precision TEXT CHECK (
    completed_precision IS NULL OR completed_precision IN ('exact', 'month', 'year')
  ),
  notes TEXT,

  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE UNIQUE INDEX idx_items_external
  ON items (external_source, external_id)
  WHERE external_id IS NOT NULL;

CREATE INDEX idx_items_type_status ON items (media_type, status);
CREATE INDEX idx_items_completed_at ON items (completed_at DESC);
CREATE INDEX idx_items_updated_at ON items (updated_at DESC);

-- Lightweight key/value table for cached provider tokens (e.g. IGDB Twitch OAuth token)
CREATE TABLE kv_cache (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
```

---

## 6. API Contract

### Public Read-Only API (CORS-enabled)
Designed for both the Omnilog web app and your personal website preview widget.

- `GET /api/public/summary`
  - Returns:
    - `now`: items with `status = 'in_progress'` (sorted by `updated_at DESC`)
    - `recent`: most recently completed items (default limit `8`, sorted by `completed_at DESC, updated_at DESC`)
    - `counts`: `{ byType: { game, movie, show, book }, byStatus: { backlog, in_progress, completed, paused, dropped }, total }`
    - `siteUrl`: base URL so consumers can build links cleanly
- `GET /api/public/items`
  - Query params: `type`, `status`, `q` (title/creator search), `sort` (`updated` \| `completed` \| `rating` \| `title` \| `year`), `limit` (default `50`, max `200`), `offset` (default `0`)
  - Returns `{ items: PublicItem[], total: number, limit: number, offset: number }`
- `GET /api/public/items/:idOrSlug`
  - Returns a single `PublicItem` (or `404`).
- `GET /api/public/timeline`
  - Returns completed items grouped by year/month (items with fuzzy `year` precision grouped cleanly under that year).

Each `PublicItem` includes a `url` field pointing directly to `<SITE_URL>/item/<slug>` so your personal site can link straight to Omnilog.

### Owner Auth API
- `POST /api/auth/login` — verifies password against `OWNER_PASSWORD_HASH` (or constant-time secret compare), sets signed `HttpOnly; Secure; SameSite=Lax` cookie (`omnilog_session`).
- `POST /api/auth/logout` — clears session cookie.
- `GET /api/auth/me` — returns `{ authenticated: boolean }`.

*(Future mobile/Tauri note: auth middleware should be factored to accept either the session cookie or an `Authorization: Bearer <token>` header.)*

### Owner-Only Write & Search API (Auth Required)
- `GET /api/search?type=movie|show|game|book&q=<query>` — proxies TMDB / IGDB / Open Library (+ Google Books fallback) and returns normalized search candidates (no secrets exposed to the client).
- `POST /api/items` — creates an item (either from a normalized provider result or manual entry). Returns `409` if `(external_source, external_id)` already exists.
- `PATCH /api/items/:id` — updates status, dates/precision, rating, notes, or manual metadata fields; refreshes `updated_at`.
- `DELETE /api/items/:id` — removes an item.

---

## 7. UI & Navigation (Sequel-Inspired)

### Visual Principles
- **Clean, poster-first layout** with generous whitespace, rounded cover art, subtle hover elevation, and minimal visual clutter.
- **Light & Dark theme toggle** in the header/nav, persisted in `localStorage` and defaulting to `prefers-color-scheme`.
- **Beaver mascot placeholders:**
  - Small square logo mark next to `Omnilog` in the top nav.
  - Friendly empty-state slot (e.g., empty search/backlog/timeline).
  - Favicon / app icon slot.
- **Attribution footer:** Required TMDB logo + notice, IGDB / Open Library / Google Books credits, and a subtle link to the roadmap noting `Music (Planned Soon)`.

### MVP Views
1. **Home (`/`)**
   - *Currently Consuming* spotlight row (cards with media-type badge + title + creator + quick status indicator).
   - *Recently Completed* poster strip with finish date & half-star rating.
   - Compact stats summary (totals by type & status) linking to Library views.
2. **Library (`/library`)**
   - Type filter pills: `All`, `Games`, `Movies`, `Shows`, `Books`, and a subtle disabled `Music · Soon` pill.
   - Status tabs: `All`, `In Progress`, `Backlog`, `Completed`, `Paused`, `Dropped`.
   - Search input + sort selector (`Recently Updated`, `Date Completed`, `Rating`, `Title`, `Release Year`).
   - Responsive poster grid (2 cols mobile → 5–6 cols desktop).
3. **Timeline (`/timeline`)**
   - Chronological log of completed items grouped by Year / Month, clearly displaying fuzzy dates (`2024`, `Mar 2025`, `Mar 14, 2025`).
   - Filterable by media type.
4. **Item Detail (`/item/:slug`)**
   - Backdrop header + high-res cover, title, creator, year, genres, overview, provider metadata, external source link.
   - Read-only tracking display for visitors; inline status/date/rating/note editor & delete action when signed in as owner.
5. **Owner Quick Add & Login**
   - Subtle login trigger (e.g., lock icon in footer or `/login`).
   - When signed in, a prominent **`+ Add`** button opens the Quick Add modal/drawer:
     - Tabs for `Movies`, `Shows`, `Games`, `Books`, and `Manual`.
     - Instant search results with cover, year, creator, and one-click add (with initial status picker).

---

## 8. Environment Variables & Secrets

### Non-secret Vars (`wrangler.jsonc`)
- `SITE_URL` — canonical public URL of Omnilog (used in public API `url` fields).
- `ALLOWED_ORIGINS` — comma-separated CORS origins for `/api/public/*` (defaults to `*` for public read-only endpoints).
- `OPEN_LIBRARY_CONTACT_EMAIL` — included in Open Library `User-Agent` header (`Omnilog/1.0 (<email>)`).

### Secrets (`wrangler secret put ...` / local `.dev.vars`)
- `OWNER_PASSWORD` — single-owner login passphrase (never committed).
- `SESSION_SECRET` — random 32+ byte secret for HMAC-signing session cookies.
- `TMDB_API_KEY` — TMDB v4 Read Access Token (or v3 key).
- `TWITCH_CLIENT_ID` — Twitch Developer App Client ID (for IGDB).
- `TWITCH_CLIENT_SECRET` — Twitch Developer App Client Secret (for IGDB).
- `GOOGLE_BOOKS_API_KEY` — free Google Cloud API key for Google Books fallback.

*(Local dev should fail gracefully with clear messages if a provider secret isn't set yet, so the UI can still be developed and tested using manual entries.)*

---

## 9. Roadmap

### Phase 1 — MVP (Web)
- [ ] Scaffold Vite + React + Tailwind + Hono + Wrangler + D1 + Drizzle project
- [ ] Implement D1 schema, migrations, and shared Zod types
- [ ] Implement single-owner auth middleware (cookie session)
- [ ] Integrate TMDB, IGDB (Twitch OAuth + D1 token cache), Open Library + Google Books fallback
- [ ] Build public CORS JSON API (`/api/public/*`)
- [ ] Build Sequel-inspired UI (Light/Dark theme, Home, Library, Timeline, Item Detail, Quick Add, beaver mascot placeholder slots, attribution footer)
- [ ] Deploy to Cloudflare Workers + D1 and wire personal website preview

### Phase 2 — Polish & Import
- [ ] Custom beaver mascot artwork, favicon, and OG images
- [ ] CSV importers (Letterboxd, Goodreads, Backloggd, Trakt)
- [ ] Rewatch / replay / reread history & multi-date log entries
- [ ] Optional drop-in iframe embed widget (`/embed`)
- [ ] Optional R2 cover mirroring for resilience

### Phase 3 — Expansion
- [ ] **Music tracking** (albums/EPs/artists — MusicBrainz + Cover Art Archive or similar free source)
- [ ] Optional granular progress (TV episodes, book pages/%, game hours/platform)
- [ ] **Desktop app** (Tauri wrapping the Vite SPA + Bearer token auth)
- [ ] **iOS & Android apps** (Expo / React Native or PWA → native consuming the same Hono API)
- [ ] Optional lightweight recommendations / Year in Review ("Wrapped")
