# ryankrol.co.uk

A personal website built with Next.js featuring reviews for books, movies, TV shows, albums, and perfumes, a vinyl collection, workout tracking via the Hevy API, and a small tools section (`/tools`, starting with a repeat timer that runs entirely in the browser).

## Tech Stack

- **Framework**: Next.js 15.5.0 with React 19
- **Database**: AWS DynamoDB
- **Styling**: "Collection" design system — CSS custom properties for a light, cream/paper palette, with a green-on-black Matrix terminal easter egg override
- **Font**: JetBrains Mono (Google Fonts)
- **API Integration**: Hevy API for workout data
- **Deployment**: Vercel

## Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Vercel CLI (for environment variables)

```bash
npm install -g vercel
```

### Installation

1. Clone the repository:

```bash
git clone https://github.com/yourusername/ryankrol.co.uk.git
cd ryankrol.co.uk
```

2. Install dependencies:

```bash
npm install
```

3. Pull environment variables from Vercel:

```bash
vercel env pull .env.local --environment production
```

4. Start the development server:

```bash
npm run dev
```

The site will be available at `http://localhost:3000` (or next available port).

## Environment Variables

### Required Variables

| Variable | Description |
|---|---|
| `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` | DynamoDB access (region: `us-east-2`) |
| `RYANKROL_SITE_KEY` | Password gate for all write API routes |
| `HEVY_API_KEY` | Hevy workout API key |
| `GITHUB_TOKEN` | GitHub personal access token (repo listing) |
| `TMDB_API_TOKEN` | TMDB v4 Read Access Token (JWT Bearer token) — used server-side only for the `/api/tmdb/search` proxy; never exposed to the client |
| `GOOGLE_BOOKS_API_KEY` | Google Books API key — used server-side only for the `/api/books/search` proxy when `provider=googlebooks`; required in production to avoid the shared anonymous per-IP quota (429s on Vercel) |

### Managing Environment Variables

**Pull from Vercel:**

```bash
vercel env pull .env.local --environment production
```

**Add new environment variable:**

```bash
vercel env add VARIABLE_NAME production
# Follow prompts to enter the value
```

## Development

### Local Development

```bash
npm run dev       # Start development server
npm run build     # Build for production
npm run start     # Start production server
npm test          # Run the Jest unit suite
npm run test:watch # Run Jest in watch mode
npm run lint      # ESLint (flat config, eslint-config-next)
npm run lint:fix  # ESLint with autofix

# Workout data migration
npm run workout:create-tables  # Create DynamoDB tables for workouts
npm run workout:migrate-data   # Migrate all data from Hevy API
```

> **Contributing with Claude:** see [`CLAUDE.md`](./CLAUDE.md) for architecture,
> conventions, the "how to add a review type" recipe, and the Definition of Done
> (which includes `npm test` + `npm run build` passing and docs kept current).

### Testing

Unit tests run on **Jest** (via `next/jest`) and are co-located next to source as
`*.test.js`. The suite covers the pure logic in `src/lib` (`workoutMetrics`, `apiCache`, …), the
review add/edit forms (`src/__tests__/pages/reviews/**`), and **React Testing Library component /
integration tests** for the interactive UI — `SortButtons`, `Pagination`, `StarRating`, `PillGroup`,
`Header` (nav), and the projects tag-filter page. New logic should ship with tests.

**Visual check (local-only):** `node scripts/visual-check.mjs` renders every page **and every
interaction flow** (sort / filter / search / toggle — ~65 captures) in headless Chromium against
fully-synthetic data (a hermetic `next start` with all `/api/*` served from in-process fixtures and
external images placeholdered — no DynamoDB, no external APIs, no network). It writes a screenshot of
each to the gitignored `scripts/visual-out/` plus a `manifest.json` (`name`/`description`/`flow`/`covers`)
so you can find the shots relevant to a change. Each page's `waitFor` is a presence gate (a page that
doesn't paint its signature element fails). It's for eyeballing that a change actually renders (not
just that the build passes); it needs Playwright's Chromium (`npx playwright install chromium`) and is
**not** part of CI. `VISUAL_CHECK_ONLY=<name>` captures a subset for fast iteration.

**Layout-shift check (local-only):** `node scripts/skeleton-shift-check.mjs` verifies the home
page's skeleton→content swap causes zero layout shift. It loads `/` with all API fixtures delayed,
measures every section landmark while the skeletons show, lets the data land, re-measures in the
same page session, and fails if anything moved more than 0.5px at any of six viewport widths. It
also writes before/after screenshots and a red-overlay pixel diff per width to
`scripts/visual-out/shift/`. Run it when changing the home page or its skeletons.

## Database Schema

### DynamoDB Tables

#### MovieRatingsV4 Table
Movie reviews with optional TMDB enrichment. Keyed by a generated `id` (not `title`), so
edits/deletes are stable even if the title is changed. `id` is a random UUID assigned once on
create and never regenerated.

**Primary Key:** `id` (String)

**Schema:**
```javascript
{
  id: "b3f1c2e0-...",                // Partition key — random UUID, assigned once
  title: "Dune",
  rating: 4,                         // 0–5
  review_text: "...",                // Review text (from `gist` form field)
  date: "15-01-2024",                // DD-MM-YYYY

  // Optional — only present when a TMDB search match was selected
  tmdbId: 438631,
  mediaType: "movie",
  posterPath: "/poster.jpg",
  tmdbOverview: "A sci-fi epic",
  tmdbDate: "2021-10-22"
}
```

The `TelevisionRatingsV3` table is left at rest, unused, for rollback.

#### TelevisionRatingsV4 Table
TV show reviews with optional TMDB enrichment. Keyed by a generated `id` (not `title`), so
edits/deletes are stable even if the title is changed. `id` is a random UUID assigned once on
create and never regenerated.

**Primary Key:** `id` (String)

**Schema:**
```javascript
{
  id: "b3f1c2e0-...",                // Partition key — random UUID, assigned once
  title: "Severance",
  rating: 5,                         // 0–5
  review_text: "...",                // Review text (from `gist` form field)
  date: "15-01-2024",                // DD-MM-YYYY

  // Optional — only present when a TMDB search match was selected
  tmdbId: 95396,
  mediaType: "tv",
  posterPath: "/poster.jpg",
  tmdbOverview: "A workplace thriller",
  tmdbDate: "2022-02-18",

  // Optional: the last season watched when this review was written
  watchedUpTo: 2
}
```

Reviewing a show again adds a second record, it doesn't replace the first. Records with the same
`tmdbId` and the same title (ignoring case) are shown on one card, newest first. `watchedUpTo` means
the review covers the whole show up to that season, not that season alone. Movies are grouped the
same way, without the season.

#### AlbumRatingsV3 Table
Album reviews. The title, artist and optional cover image URL are typed by hand.

**Primary Key:** `id` (String, random UUID, assigned once, never regenerated)

**Schema:**
```javascript
{
  id: "b3f1c2a4-...",                // Partition key
  title: "OK Computer",
  artist: "Radiohead",
  rating: 4,                         // 0–5
  highlights: "...",                 // Review text
  date: "15-01-2024",                // DD-MM-YYYY
  thumbnail: "https://...",          // Cover image URL ('' if not supplied)
  lastfm: {                          // Legacy: only on older rows, no longer written
    mbid: "...",
    url: "https://www.last.fm/...",
    listeners: "1234567",
    playcount: "9876543",
    tags: ["alternative rock"],
    trackCount: 12,
    summary: "...",
    releaseDate: "21 May 1997",
    images: [{ "#text": "https://...", size: "large" }]
  }
}
```

#### VinylCollectionV2 Table
Vinyl records. The title, artist and optional cover image URL are typed by hand. Keyed by a generated `id` (not `title`+`artist`),
matching the id-keyed pattern used by the review tables. `id` is a random UUID assigned once on
create and never regenerated. The old title+artist-keyed `VinylCollection` is left at rest,
unused, for rollback.

**Primary Key:** `id` (String)

**Schema:**
```javascript
{
  id: "b3f1c2...",                   // Partition key — random UUID
  title: "OK Computer",
  artist: "Radiohead",
  thumbnail: "https://...",          // Cover image URL ('' if not supplied)
  lastfm: {                          // Legacy: only on older rows, no longer written
    mbid: "...",
    url: "https://www.last.fm/...",
    listeners: "1234567",
    playcount: "9876543",
    tags: ["alternative rock"],
    trackCount: 12,
    summary: "...",
    releaseDate: "21 May 1997",
    images: [{ "#text": "https://...", size: "large" }]
  }
}
```

#### BookRatingsV4 Table
Book reviews with optional provider-search enrichment. Keyed by a generated `id` (not
`title`+`author`), so edits/deletes are stable even if the title or author changes. `id` is a
random UUID assigned once on create and never regenerated. The old title+author-keyed
`BookRatingsV3` is left at rest, unused, for rollback.

**Primary Key:** `id` (String)

**Schema:**
```javascript
{
  id: "b3f1c2e0-...",                // Partition key — random UUID, assigned once
  title: "Dune",
  author: "Frank Herbert",
  rating: 4,                         // 0–5
  review_text: "...",                // Review text (from `overview` form field)
  date: "15-01-2024",                // DD-MM-YYYY
  editedDate: "20-02-2024",          // DD-MM-YYYY — set on every edit

  // Optional — only present when a search match was selected. Hardcover is now the sole search
  // provider (source is always 'hardcover' going forward); these fields are only ever set from it.
  source: "hardcover",               // always 'hardcover' now
  coverUrl: "https://assets.hardcover.app/…", // Hardcover cover URL
  volumeId: "abc123",                // Hardcover book id
  bookAuthors: ["Frank Herbert"],    // Author list from Hardcover
  firstPublishedYear: 1965,
  isbn: "9780441013593",
  subjects: ["Science Fiction"],
  pageCount: 412,
  publisher: "Chilton Books",

  // Optional Hardcover enrichment — fetched from Hardcover GraphQL API when source='hardcover'
  hardcoverSynopsis: "...",          // Book description/synopsis
  hardcoverSlug: "dune-frank-herbert", // Hardcover slug for canonical URL (https://hardcover.app/books/<slug>)
  hardcoverRating: 4.5,              // Hardcover community rating (decimal)
  seriesName: "Dune Chronicles",     // First series the book belongs to (if any)
  seriesPosition: 1                  // Position in series (if any)
}
```

Historical rows may still carry legacy Google-Books/Open-Library values (`source:'googlebooks'`
or `'openlibrary'`, plus the Open-Library-era `olid`/`coverId`) from before Hardcover became the
sole provider. `src/scripts/stripOldBookProviderMetadata.js` is a one-off migration (dry-run by
default, `LIVE=1` for real writes — see its file header) that strips those legacy fields from
every row once run for real; clearing `volumeId`/`olid` also makes the row eligible for a clean
Hardcover-sourced re-backfill. Until that live pass is run, some rows may still carry the old
values shown above.

#### PerfumeRatings Table
Perfume reviews. Validation for the fields below lives in `src/lib/perfumes.js`.

`seasons` stores the four seasons and Day/Night together in one array. The add/edit forms and
the review card show Day/Night as a separate row, and the add/update routes reject a `seasons`
array that has neither Day nor Night.

**Primary Key:** `id` (String, random UUID)

**Schema:**
```javascript
{
  id: "b3f1c2e0-...",                // Partition key — random UUID
  title: "Aventus",
  designer: "Creed",
  type: "Eau de Parfum",
  description: "...",
  rating: 8,                         // Integer 0–10 (perfumes use a wider scale than other reviews)
  ownership: "Full bottle",  // 'Sample' | 'Travel size' | 'Full bottle'
  longevity: 6,                      // Integer 0–8
  projection: 3,                     // Integer 1–4
  seasons: ["Autumn", "Night"],      // Subset of Winter/Spring/Summer/Autumn/Day/Night; must include Day, Night or both
  applicationSpots: [                // { spot, sprays }, spot from a fixed list
    { spot: "Wrists", sprays: 2 },
    { spot: "Clothes", sprays: 1 }
  ],
  fragranticaUrl: "https://www.fragrantica.com/...",  // Required
  date: "15-01-2024",                // DD-MM-YYYY
  editedDate: "20-01-2024"           // DD-MM-YYYY, set on every edit
}
```

#### HotTakes Table
Short freeform takes, independent of the review types — just text and a date.

**Primary Key:** `id` (String, random UUID)

**Schema:**
```javascript
{
  id: "b3f1c2e0-...",  // Partition key — random UUID
  text: "...",         // Non-empty, max 500 chars — validated by src/lib/hotTakes.js
  date: "15-01-2024"   // DD-MM-YYYY, set server-side on add
}
```

#### Workouts Table
Complete workout records with computed metrics.

**Primary Key:** `id` (String) - Hevy workout ID  
**GSI:** `start_time-index` - For chronological queries

**Schema:**
```javascript
{
  id: "workout-uuid",                    // Primary key (Hevy workout ID)
  title: "Push Day",                     // Workout title
  start_time: "2024-01-15T10:00:00Z",    // ISO timestamp
  end_time: "2024-01-15T11:30:00Z",      // ISO timestamp
  exercises: [...],                      // Complete Hevy exercise data
  
  // Computed metrics
  totalVolume: 2450.5,                   // Total kg lifted (0 for cardio-only)
  totalWorkingSets: 12,                  // Non-warmup sets
  totalWarmupSets: 3,                    // Warmup sets
  uniqueExercises: 4,                    // Number of different exercises
  strengthExercises: 3,                  // Exercises with weights
  cardioExercises: 1,                    // Exercises with distance/duration
  totalDistance: 1500.0,                // Total meters (null if none)
  totalDuration: 1200,                   // Total seconds (null if none)
  durationMinutes: 90,                   // Workout duration
  workoutDate: "2024-01-15",             // YYYY-MM-DD format
  workoutType: "mixed",                  // 'strength', 'cardio', 'mixed', 'bodyweight'
  
  // Metadata
  created_at: "2024-01-15T12:00:00Z",    // Migration timestamp
  data_source: "hevy_api"                // Source identifier
}
```

#### Exercises Table
Individual exercise records with detailed metrics for each exercise within a workout.

**Primary Key:** `exercise_id` (String) - `{workout_id}_{exercise_index}`  
**GSI:** `workout_id-index` - Query all exercises in a workout  
**GSI:** `exercise_name-workout_date-index` - Exercise history over time

**Schema:**
```javascript
{
  exercise_id: "workout-uuid_0",         // Primary key
  workout_id: "workout-uuid",            // Links to workout
  exercise_name: "Bench Press",          // Exercise name
  workout_date: "2024-01-15",            // YYYY-MM-DD format
  workout_title: "Push Day",             // Parent workout title
  start_time: "2024-01-15T10:00:00Z",    // Workout start
  end_time: "2024-01-15T11:30:00Z",      // Workout end
  sets: [...],                           // Complete Hevy set data; a set may carry
                                          // isWeightPR / is1RMPR / isVolumePR (booleans, only on
                                          // the specific set(s) that set a new all-time personal
                                          // best on that axis this session — set at write time via
                                          // getBestPriorMetrics(), never hand-computed elsewhere)
  exercise_index: 0,                     // Position in workout
  
  // Computed metrics
  sessionVolume: 450.5,                  // Total kg for this exercise (0 for cardio)
  heaviestWeight: 80.0,                  // Max weight used (null for cardio)
  bestEstimated1RM: 95.2,                // Best 1RM estimate (null for cardio)
  totalWorkingSets: 3,                   // Non-warmup sets
  totalWarmupSets: 1,                    // Warmup sets
  totalReps: 24,                         // Total reps performed
  workingSetVolume: 420.0,               // Volume excluding warmups
  averageWeight: 75.5,                   // Average working weight (null for cardio)
  totalDistance: 5000.0,                 // Meters (null if none)
  totalDuration: 1800,                   // Seconds (null if none)
  exerciseType: "strength",              // 'strength', 'cardio', 'bodyweight'
  
  // Metadata
  created_at: "2024-01-15T12:00:00Z",    // Migration timestamp
  data_source: "hevy_api"                // Source identifier
}
```

### Table Management Commands

```bash
# Create both tables with proper indexes
npm run workout:create-tables

# Migrate all workout data from Hevy API
# - Fetches all pages with 100ms rate limiting
# - Calculates comprehensive metrics
# - Prevents duplicate data on re-runs
npm run workout:migrate-data
```

### Query Examples

**Get recent workouts:**
```javascript
// Query Workouts table using start_time-index
const params = {
  TableName: 'Workouts',
  IndexName: 'start_time-index',
  KeyConditionExpression: 'start_time BETWEEN :start AND :end'
};
```

**Get exercise history for bench press:**
```javascript
// Query Exercises table using exercise_name-workout_date-index
const params = {
  TableName: 'Exercises',
  IndexName: 'exercise_name-workout_date-index',
  KeyConditionExpression: 'exercise_name = :name',
  ExpressionAttributeValues: {
    ':name': 'Bench Press'
  }
};
```

**Get all exercises from a specific workout:**
```javascript
// Query Exercises table using workout_id-index
const params = {
  TableName: 'Exercises',
  IndexName: 'workout_id-index',
  KeyConditionExpression: 'workout_id = :workoutId'
};
```

## License

This project is private and not open for public contribution.
