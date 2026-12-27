# CLAUDE.md — working in this repo

Guidance for Claude when asked to change or extend **ryankrol.co.uk** — a personal
Next.js site (pages router) backed by DynamoDB and deployed on Vercel.

## ⛔ Every session: read first, before any work

At the START of every session in this repo — before planning, answering, or editing
anything — **read these in full so you have current context:**

1. **This file (`CLAUDE.md`)** — architecture, conventions, how to add things.
2. **`README.md`** — what the app is, how to run it, and the DynamoDB table schemas.

These are the source of truth for how the project works between sessions. They are kept
deliberately current (see the rule below), so trust them — but if you find them
contradicting the code, the code wins: fix the docs to match and flag it. Don't assume
you remember the project from a previous session; re-read.

## ✅ Documentation is part of every change (Definition of Done)

**A change to this repo is not "done" until the docs are updated in the same change.**
Keeping `CLAUDE.md` and `README.md` current is not optional cleanup — it is part of the
task. Treat stale docs as a bug.

Update the docs **as you go**, in the same commit as the code, whenever you change any of:

- **Pages / features** — added/removed/renamed a page or section → update the file map +
  "What this project is".
- **API routes or data flow** — new route, changed caching, new external API → update the
  Architecture + API/caching tables.
- **Data model** — new DynamoDB table or changed record shape → update the Data model
  section here AND the schema section in `README.md`.
- **Conventions** — a new rule about how code here should be written → add it below.
- **Config** — new env var → document it in the Environment section + tell the user to add
  it to Vercel.

Before declaring a task complete: does `CLAUDE.md` still describe how to work here, does
`README.md` still describe what the app does + its schemas, and did I add anything that
should appear in the file map or data model? If yes-but-not-reflected, it's **not done**.

## 🔐 Secrets & git hygiene (non-negotiable)

This repo is **public** (`github.com/RyanMKrol/ryankrol.co.uk`). Hard rules:

1. **Never commit credentials.** No AWS keys, API keys, tokens, or the site password in
   any tracked file. All secrets live in env vars read via `process.env` and are managed in
   **Vercel** (`vercel env pull .env.local --environment production` to get them locally).
   `.env*.local` is gitignored — never commit it.
2. **Mutations are password-gated.** Every write endpoint checks `process.env.RYANKROL_SITE_KEY`
   against a `password` field in the request body. Keep new write endpoints gated the same way.

**Key env vars** (managed in Vercel; never hardcode):

| Var | Purpose |
|---|---|
| `RYANKROL_SITE_KEY` | Write-gate password for all mutation routes |
| `HEVY_API_KEY` | Hevy workout API |
| `GITHUB_TOKEN` | GitHub repo listing |
| `TMDB_API_TOKEN` | TMDB v4 Read Access Token (JWT). Used **server-side only** in `/api/tmdb/search` — `Authorization: Bearer` header, never a query param, never sent to the client |
| `HARDCOVER_API_TOKEN` | Hardcover GraphQL API bearer token. Used **server-side only** in `/api/books/search` for book search via the Hardcover provider; supplies `Authorization: Bearer` header to `https://api.hardcover.app/v1/graphql` |

Before any commit: `git status` and confirm no `.env*`, no credentials are staged. The
`.harness/` ideas inbox + seed data are gitignored on purpose — don't commit those either.

## What this project is

A personal website with six content areas, all served from the Next.js **pages router**:

- **Reviews** — `movies`, `tv`, `books`, `albums`, `perfumes`: rated with written thoughts,
  stored in DynamoDB. Each type has a public list view + a password-gated add/edit/delete flow.
  Perfumes carry extra fields (designer, longevity/projection/seasons, application spots,
  Fragrantica URL) validated in `src/lib/perfumes.js` and rated 0–10; the other four types are
  rated 0–5.
- **Vinyl** — a collection list (title/artist), password-gated add.
- **Workouts / exercises** — workout history + per-exercise progress charts, sourced from the
  **Hevy API** and mirrored into DynamoDB (`Workouts` + `Exercises` tables) with computed
  metrics (volume, estimated 1RM, etc.).
- **Projects** — GitHub repos for the owner, fetched live.
- **Tools** — small self-contained tools the owner uses, each on its own page behind a card on
  `/tools`. The first is a repeat timer. They run entirely in the browser (no API, no DynamoDB).

The default look is the **"Collection" design system** — a light, cream/paper aesthetic
(`--color-bg: #FBF7EF`) with warm ink text, defined entirely as CSS custom properties in
`globals.css`. There's also a **Matrix terminal theme** easter egg (Konami code ↑↑↓↓←→←→BA) that
swaps the same custom properties for a green-on-black CRT look via the `matrix-active` class —
it doesn't touch markup or components, only the token values.

Keep it **simple**. This is a personal site, not a platform — no new infra (auth providers,
state libraries, ORMs, server frameworks) unless explicitly asked.

## Architecture (how it fits together)

```
Browser (React pages, client-side fetch in useEffect)
   │
   ▼
Next.js API routes (src/pages/api/**)  ── every route wraps its work in ──▶ withApiCache
   │                                                                         (in-memory NodeCache,
   │  reads: scan/query DynamoDB OR call an external API                      4h default TTL)
   │  writes: password-gated, then clearApiCache('api-<type>')
   ▼
src/lib (the data layer)
   ├─ dynamo.js          docClient + paginatedScan + scanTable   ──▶ AWS DynamoDB (us-east-2)
   ├─ apiCache.js        withApiCache / generateCacheKey / clearApiCache
   ├─ tmdb.js            mapTmdbResult / tmdbPosterUrl — pure normalisation for TMDB results
   ├─ workoutQueries.js  all workout/exercise DynamoDB reads
   └─ workoutMetrics.js  pure metric math (volume, 1RM) — shared by scripts + backfill
```

- **Pages fetch client-side.** Most pages render then fetch their data from an API route in a
  `useEffect` (no `getServerSideProps`/`getStaticProps` data fetching). So pages build static
  and the API routes are the only DynamoDB/external-API callers.
- **API routes are thin.** They parse params, gate writes on the password, delegate reads to
  `src/lib`, and wrap everything in the cache. Business logic that isn't trivial belongs in
  `src/lib`, not inline in the route.
- **Caching is mandatory + in-memory.** Every read route goes through `withApiCache`. ⚠️ The
  cache is a **per-process NodeCache** — on Vercel each serverless instance has its own. A write's
  `clearApiCache(...)` only busts the instance that served the write; other instances keep stale
  data until TTL. The `/dev/cache` page (+ `POST /api/dev/cache-bust`) exists to flush manually.

## File map

| Path | Responsibility |
|---|---|
| `design/README.md` | The "Collection" redesign handoff from the design agency — design tokens (color/type/spacing), a per-screen spec, and an index into `design/renders/`. This is the source spec the Collection redesign (T141–T169) was built from; kept in-repo for future reference rather than living only in a local Downloads folder. Note: the README references a `renders/1b.png` (rejected alternate homepage concept) that was never actually included in the handoff — a pre-existing gap in the agency's package, not something to recreate. |
| `design/renders/*.png` | One full-page render per screen (desktop `1a`–`3g`, mobile `4a`–`4l`), named by the card id used in `design/README.md` and `Ryan Krol Homepage.dc.html` |
| `design/Ryan Krol Homepage.dc.html` + `design/support.js` | The original design-canvas tool source (all 25 screens as one labelled canvas) + its runtime script. Reference/provenance only — not something this repo's build depends on |
| `public/favicon.svg` | Site favicon — SVG circle-and-"r" mark matching the nav wordmark's `.wordmark-avatar` |
| `src/pages/_app.js` | Wraps every page in `MatrixLayout`; `useKonamiCode()` toggles matrix mode |
| `src/pages/_document.js` | HTML scaffold; references `/favicon.svg`; loads Google font; boots matrix class from `sessionStorage` pre-paint |
| `src/pages/index.js` | Home: tagline, the gold **Top of mind** panel (`TopOfMind` component — the `/tom` blurb, collapsed to a fixed 3-line clamp with a 'See more' toggle; while loading it shows `TopOfMindSkeleton` at the exact same clamp height so there's no layout shift, and renders nothing if the note is absent/expired), 'the collection wall' (a random 18-item mosaic sampled fresh from movies/tv/books/albums/vinyl on each page load, each tile linking to its content type's list page), a 'Hot takes' preview panel in the rail column showing the 3 most recent hot takes with a link to the full `/hot-takes` list, link grid to all sections |
| `src/pages/projects/index.js` | GitHub repo cards (stars/forks/last-push/topics), with client-side search (name + description) and multi-select OR tag filtering over the already-fetched repo list; the tag-filter pill row is frequency-ranked (most-tagged topic first) and capped at 12 by default with a `+N more`/`show less` toggle, keeping any currently-selected tag visible even while collapsed |
| `src/pages/vinyl/{index,add}.js` | Vinyl list (grouped by artist surname) + gated add form |
| `src/pages/vinyl/edit.js`, `src/pages/vinyl/edit/[id].js` | Vinyl edit flow (list of records, then a per-record form): title, artist and an optional cover image URL, saved via `POST /api/vinyl/update`. No delete path |
| `src/pages/tools/index.js` | Card grid linking to each tool, driven by the `TOOLS` list in `src/lib/tools.js`. To add a tool: build `src/pages/tools/<slug>.js`, then add its entry to `TOOLS` |
| `src/pages/tools/repeat-timer.js` | Repeat timer page (renders `RepeatTimer`). Settings (length, sound, volume) are kept in `localStorage('repeat-timer')`, so per browser |
| `src/pages/hot-takes/{index,add}.js` | Poster wall of every hot take, newest first: coloured tiles in full rows, with type sized so each take fills its tile, one tile per row at 900px and below (layout, sizes and colours come from `layoutWall` in `src/lib/hotTakes.js`) + gated add form |
| `src/pages/reviews/<type>/index.js` | Public list view for a review type (sort by date/title/score) |
| `src/pages/reviews/<type>/add.js` | Gated add form → POST add API |
| `src/pages/reviews/<type>/edit.js` | List of reviews with edit links |
| `src/pages/reviews/<type>/edit/[id].js` | Edit detail form → update/delete API (`[id]` = URL-encoded title) |
| `src/pages/api/reviews/perfumes/{index,add,update,delete}.js` | Perfume review CRUD; extra validation (rating/longevity/projection/seasons/application spots/Fragrantica URL) via `src/lib/perfumes.js` |
| `src/pages/workouts/index.js` | Paginated workout list, sharing a single All/Push/Pull/Legs filter with an inline programme stats/charts block above it (3 stat blocks + `ProgrammeOverviewCharts`, computed via `aggregateProgramme`); that stats block has its own `DateRangeFilter` (3 months/1 year/all-time) scoped only to itself — the paginated list stays unfiltered by date. Formerly a separate `/programmes` page, merged in here and deleted |
| `src/pages/workouts/[id].js` | Single workout detail |
| `src/pages/exercises/[exerciseName].js` | Per-exercise stats + progress charts |
| `src/pages/dev/cache.js` | Cache-management dashboard (auto-auths on localhost) |
| `src/pages/tom.js` | Password-gated Markdown editor for the home-page 'Top of mind' blurb — served at `/tom`, backed by `/api/top-of-mind` (read) + `/api/top-of-mind/update` (gated write) |
| `src/pages/api/reviews/<type>/{index,add,update,delete}.js` | CRUD for each review type |
| `src/pages/api/vinyl/{index,add}.js` | Vinyl read + gated add |
| `src/pages/api/vinyl/update.js` | Gated vinyl edit: updates `title`, `artist` and (when sent) `thumbnail` by `id` (`UpdateCommand`), and leaves any stored `lastfm` object alone; clears `api-vinyl-collection` (matching the read route's `generateCacheKey('vinyl-collection')` key, NOT `api-vinyl`) |
| `src/pages/api/hot-takes/{index,add}.js` | Hot takes read (sorted newest first) + gated add; validation via `src/lib/hotTakes.js` |
| `src/pages/api/workouts.js`, `workouts/[id].js`, `workouts/[id]/exercises.js`, `workouts/stats.js`, `workouts/backfill.js` | Workout reads + Hevy backfill trigger |
| `src/pages/api/exercises/[workoutId].js`, `exercises/history/[exerciseName].js` | Exercise reads |
| `src/pages/api/github/repos.js` | GitHub repos proxy; rate-limited 20 req/60s per IP via `src/lib/rateLimit.js` |
| `src/pages/api/dev/cache-bust.js` | Cache stats (GET) / flush-all (POST), gated off localhost |
| `src/pages/api/tmdb/search.js` | TMDB search proxy (`?query=&type=movie\|tv`); authenticates with `TMDB_API_TOKEN` server-side; rate-limited 20 req/60s per IP via `src/lib/rateLimit.js` |
| `src/pages/api/books/search.js` | Hardcover GraphQL search proxy (`?title=` required, `?author=` optional); authenticates with `HARDCOVER_API_TOKEN` server-side via `Authorization: Bearer` header; rate-limited 20 req/60s per IP via `src/lib/rateLimit.js` |
| `src/lib/hardcover.js` | `mapHardcoverResult(hit)` normaliser — maps Hardcover search hit.document to the common book-result shape with `source:'hardcover'`, coverUrl from image.url, ISBNs, year from release_year, genres as subjects, pages as pageCount |
| `src/lib/dynamo.js` | `docClient`, `paginatedScan`, `scanTable` (region hardcoded `us-east-2`) |
| `src/lib/dateFormat.js` | `formatEnglishDate(date)` / `formatReviewDate(dateString)` — shared English-language date formatting (e.g. '17 May 2026'), for use by `ReviewCard.js` and the workouts list page (not wired in yet) |
| `src/lib/numberFormat.js` | `formatCompactNumber(value)`: compact display formatting ('982k', '11.2k', '1.23m') used by the home gym panel's volume stats so big values always fit on one line (part of the zero-layout-shift guarantee). Also `formatOrdinal(n)` (1st, 2nd) for the film review timeline |
| `src/lib/reviewGroups.js` | Repeat reviews of one show or film: `groupReviews` (one item per title, newest review plus `earlierReviews`), `isSameTitle` (same `tmdbId` AND same title), `parseWatchedUpTo` (season validation for the TV write routes), `reviewsOfSameTitle`, `suggestNextSeason` |
| `src/lib/apiCache.js` | `withApiCache`, `generateCacheKey`, `clearApiCache`, `getCacheStats` |
| `src/lib/rateLimit.js` | `checkRateLimit`, `getClientIp` — fixed-window rate limiter; **per-serverless-instance only**, does not coordinate across Vercel instances (same limitation as `apiCache.js`) |
| `src/lib/tmdb.js` | `mapTmdbResult(raw, type)` normaliser + `tmdbPosterUrl(path)` helper |
| `src/lib/constants.js` | `DYNAMO_TABLES` — the single source of table names |
| `src/lib/workoutQueries.js` | All workout/exercise DynamoDB reads, plus `getBestPriorMetrics(exerciseName, beforeDate)` — a write-time-only helper (queried from `storeExercises`, never from a page-load path) that returns the best-ever `{heaviestWeight, bestEstimated1RM, bestSetVolume}` strictly before a date, or `null` if the exercise has no prior rows |
| `src/lib/workoutMetrics.js` | Pure metric math (`calculateEstimated1RM`, `calculate{Exercise,Workout}Metrics`) |
| `src/lib/workoutBackfill.js` | Background fetch of missing workouts from Hevy → DynamoDB (on cache miss) |
| `src/lib/pagination.js` | Pure pagination math (page slicing/bounds) shared by `Pagination` and the paginated pages |
| `src/lib/scrollFade.js` | Pure function — decides whether the header nav pill row's right-edge fade mask should show (overflow + not scrolled to end), used by `Header.js` |
| `src/lib/hotTakes.js` | Hot take validation and date sorting, plus `layoutWall`, the `/hot-takes` poster wall layout. Rows always add up to 12 columns and longer takes get wider tiles. Font sizes come from an estimate of how the text wraps (`fitFont`), returned as a share of tile width (`cqi`), so nothing is measured in the browser. If you change the tile padding, gap, wall width or display font, update the constants at the top of the layout code. Colours count from the oldest take, so adding one leaves the others as they were |
| `src/lib/tools.js` | `TOOLS` (slug, name, description of every tool on `/tools`) + `toolHref(tool)` |
| `src/lib/repeatTimer.js` | Pure repeat timer logic: limits, `parseSettings`, clock/duration wording, volume curve, and the `SOUNDS` note definitions |
| `src/lib/repeatTimerEngine.js` | `createRepeatTimer({ onChange, now })`: the countdown, Web Audio sounds and screen wake lock, independent of React. Chimes are queued up to 4 minutes ahead on the audio clock so they stay on time in a background tab; anything that changes the timing must clear and refill that queue. `dispose()` silences it when the page is left |
| `src/lib/perfumes.js` | Validators (`validatePerfumeRating`, `validateLongevity`, `validateProjection`, `validateSeasons`, `validateApplicationSpots`, `validateFragranticaUrl`) + `perfumeId` — shared by the perfume API routes. Also `SEASONS` / `TIMES_OF_DAY`, `splitSeasons(seasons)` (splits the stored array into `{ seasons, timesOfDay }`, each in a fixed order) and `hasTimeOfDay(seasons)` (at least one of Day/Night), used by the form, the card and the add/update routes |
| `src/components/*` | Presentational components (see below) |
| `src/components/perfumeVariants/Variant6Hybrid.js` | The perfume review card, used directly by `src/pages/reviews/perfumes/index.js` (bypasses `ReviewCard`) |
| `src/hooks/*` | `useChartTheme`, `useKonamiCode`, `useMatrixActive`, `useExpandableText`, `usePriorReviews` (reviews already saved against a TMDB match) |
| `src/styles/globals.css` | CSS custom properties: `:root` = Collection design tokens (the single site palette) + `html.matrix-active` override |
| `src/scripts/*` | One-shot ops scripts (table creation, data migration, audits) — run via npm |
| `scripts/skeleton-shift-check.mjs` | Home-page layout-shift regression check: loads `/` once per viewport width (390 to 1710) with every `/api/*` fixture delayed, measures each section landmark's document-relative top in the skeleton state, lets the data land, re-measures in the same page session, and fails if anything moved >0.5px. It also fails if the page is ever wider than the viewport in either state (on a phone that makes the browser zoom the whole page out). Also writes skeleton/loaded screenshots + a red-overlay pixel diff per width to `scripts/visual-out/shift/`. Run it (`node scripts/skeleton-shift-check.mjs`) whenever touching the home skeletons, home-page CSS, or anything in the load-time reveal; the zero-shift result is a P0 |
| `scripts/visual-check.mjs` + `scripts/_visual-harness.mjs` | Hermetic Playwright visual check: `next start` with every `/api/*` served from synthetic fixtures + external images placeholdered, screenshots every `PAGES` route AND every `FLOWS` interaction (sort/filter/search/toggle — ~65 captures) to gitignored `scripts/visual-out/`, and writes `manifest.json` (`name`/`description`/`flow`/`covers`) so an auditor can match a task's scope to the relevant shots. Each `PAGES` `waitFor` is a presence gate. `_visual-harness.mjs` owns `PAGES`/`FLOWS`/fixtures — a **living artifact**, keep current (incl. a new `FLOWS` entry per new interactive state). Wired as the harness `VISUAL_VERIFY_HOOK` (auto-fires on `page`/`style`/`ui` tasks); `VISUAL_CHECK_ONLY=<name>` filters locally. Local/loop-only, **not** in CI. See the "Visual verification" note in `.harness/custom/CLAUDE.md` |

**Components:** `Header` (top nav across all sections), `Footer` (social links),
`ReviewCard` (variant system —
`spine-cover`/`square-cover`/`poster-banner` — picked per review type via a `styleVariant` prop;
perfumes render `perfumeVariants/Variant6Hybrid` directly instead of going through `ReviewCard`),
`Pill` / `PillGroup` (tag/filter chips), `SearchInput`, `Badge` (small
status/accent labels, e.g. `variant="soft"`), `StarRating` (interactive or `readOnly` display
mode), `PipMeter` (discrete-step meter, used for perfume longevity/projection), `CoverTile`
(square artwork tile), `StatBlock` (labelled stat callout), `Pagination` (page controls backed by
`src/lib/pagination.js`), `SortButtons`, `DateRangeFilter`, `MetadataBackfillModal`,
`PerfumeCharacteristics`, `ExerciseProgressCharts` / `CardioProgressCharts` /
`ProgrammeOverviewCharts` (chart.js), `TmdbSearch` / `BookSearch` (search
widgets, see the cooldown convention below), `CoverImageField` (optional cover image URL input +
preview on the album and vinyl forms, saved as `thumbnail`), `PriorReviewNote` (the "you've reviewed
this before" note on the movie and TV add forms), `ReviewPicker` (which review to edit, on the movie and
TV edit forms), `SeasonInput` (the "watched up to season" field), `HiddenUsername` (goes directly before the password input on any form
with other text fields, or LastPass treats the last one as the username; `data-lpignore` does not stop it), `Tooltip` (small hover/focus-shown label bubble;
CSS-only, generalizes the home-sparkline tooltip idiom), `TopOfMind` (home 'Top of mind' panel —
fixed 3-line clamp + 'See more' toggle, sized to match `TopOfMindSkeleton`), `HomeSkeleton`
(the per-section home loading placeholders: structural skeletons that render the real content's
own classes with invisible placeholder text, so skeleton and content heights match by
construction; verified by `scripts/skeleton-shift-check.mjs`), `RepeatTimer` (the `/tools/repeat-timer` UI; the
sun is moved per animation frame through a ref, not React state), `MatrixLayout` / `MatrixRain` /
`CRTOverlay` (the easter egg — `MatrixLayout` just switches these on/off via the `active` prop, no
other chrome).

## Data model (DynamoDB)

Table names live ONLY in `src/lib/constants.js` (`DYNAMO_TABLES`) — never hardcode a table name.
Full workout/exercise schemas are in `README.md`; summary:

| Table | Key(s) | Notes |
|---|---|---|
| `MovieRatingsV4` | `id` (random UUID, assigned once, never regenerated) | `{ id, title, rating(0–5), review_text, date 'DD-MM-YYYY', tmdbId?, mediaType?, posterPath?, tmdbOverview?, tmdbDate? }` — replaces the old title-keyed `MovieRatingsV3` (left at rest, unused, for rollback) |
| `TelevisionRatingsV4` | `id` (random UUID, assigned once, never regenerated) | same shape as movies, plus optional `watchedUpTo` (last season watched when the review was written) — replaces the old title-keyed `TelevisionRatingsV3` (left at rest, unused, for rollback) |
| `BookRatingsV4` | `id` (random UUID, assigned once, never regenerated) | `{ id, title, author, rating(0–5), review_text, date 'DD-MM-YYYY' }` plus optional search fields: `source` (`'googlebooks'` or `'hardcover'`), `coverUrl` (provider cover URL), `volumeId` (provider ID), `bookAuthors`, `firstPublishedYear`, `isbn`, `subjects`, `pageCount`, `publisher`, `editedDate` (`'DD-MM-YYYY'`, set on every edit). When `source='hardcover'`, also: `hardcoverSynopsis`, `hardcoverSlug`, `hardcoverRating`, `seriesName`, `seriesPosition` — fetched from Hardcover GraphQL API at confirmation time, each omitted if absent upstream. Replaces the old title+author-keyed `BookRatingsV3` (left at rest, unused, for rollback). Historical rows may still carry a legacy `olid`/`coverId`/`source:'openlibrary'` from before the Open Library search path was removed (T077) and migrated (T079/T080) — new reviews never write them |
| `AlbumRatingsV3` | `id` (random UUID, assigned once, never regenerated) | `{ id, title, artist, rating, highlights, date, thumbnail (cover URL or ''), lastfm? { mbid, url, listeners, playcount, tags, trackCount, summary, releaseDate, images } }`. `lastfm` is legacy: older rows keep it, nothing writes it any more. Replaces the old title+artist-keyed `AlbumRatingsV2` (left at rest, unused, for rollback) |
| `VinylCollectionV2` | `id` (random UUID, assigned once, never regenerated) | `{ id, title, artist, thumbnail (cover URL or ''), lastfm? { mbid, url, listeners, playcount, tags, trackCount, summary, releaseDate, images } }`. `lastfm` is legacy: older rows keep it, nothing writes it any more. Replaces the old title+artist-keyed `VinylCollection` (left at rest, unused, for rollback) |
| `PerfumeRatings` | `id` (random UUID) | `{ id, title, designer, type, description, rating(0–10), ownership?, longevity(0–8), projection(1–4), seasons[], applicationSpots[{spot,sprays}], fragranticaUrl, date, editedDate }`. `seasons[]` holds both the four seasons and `Day`/`Night` in one array (left that way on purpose, other things read it). The form and the card show Day/Night as their own row, and add/update reject a `seasons` array with neither Day nor Night (older rows without one still display fine) |
| `HotTakes` | `id` (random UUID) | `{ id, text, date 'DD-MM-YYYY' }` — freeform short takes, not tied to any review |
| `Workouts` | `id` | GSI `start_time-index`; computed metrics (volume, type, duration) |
| `Exercises` | `exercise_id` | GSIs `workout_id-index`, `exercise_name-workout_date-index`; each `sets[]` entry may carry `isWeightPR` / `is1RMPR` / `isVolumePR` (booleans, present only on the specific working set(s) that set a new all-time personal best on that axis in that session — a single set can carry more than one) |

**Repeat reviews (movies and TV):** reviewing something again adds a new record. The list pages and the
home page pass the API data through `groupReviews`, so each title counts once, using its newest review
for the rating, sorting and averages. The API routes still work on single
records. The edit form saves one record too, and `ReviewPicker` on it switches between a title's reviews.
On the edit form a TV review's season can be filled in while it is blank and is read-only once saved.
The title is part of the match because separate series can share one TMDB entry (Spartacus does).
On the card, TV reviews are told apart by their season label; films use a numbered timeline
(`.review-timeline`, "2nd review", "1st review").
"Newest" goes by `date`, not `editedDate`. Changing only `watchedUpTo` on an edit does not set `editedDate`.

**Review field quirks to know:** the form field is `gist` for movies/tv, `overview` for books,
`highlights` for albums — all map to the stored review text. Ratings are **0–5** (migrated down
from a legacy 0–10 scale). Dates are stored `DD-MM-YYYY` (`toLocaleDateString('en-GB')`).

## Recipe: how to add a review type (the common request)

The reviews are an almost mechanical pattern. To add a new type (e.g. `perfumes`):

1. **Table:** add it to `DYNAMO_TABLES` in `src/lib/constants.js`, and create the DynamoDB table
   (pick the partition key — `title`, or a composite like `title`+`brand` if titles aren't
   unique). Mirror the `src/scripts/createWorkoutTables.js` style if scripting it.
2. **API routes** under `src/pages/api/reviews/<type>/`:
   - `index.js` — `GET`; `withApiCache(generateCacheKey('<type>'), () => scanTable(DYNAMO_TABLES.X))`.
   - `add.js` — `POST`; gate on `RYANKROL_SITE_KEY`, `PutCommand`, set `date` via
     `new Date().toLocaleDateString('en-GB').replace(/\//g,'-')`, then `clearApiCache('api-<type>')`.
   - `update.js` — gate; `GetCommand` to preserve the original `date`, `DeleteCommand` the old
     item if the key changed, then `PutCommand`; `clearApiCache('api-<type>')`. (Albums instead
     use `UpdateCommand` in place — either is fine; match whichever key model you chose.)
   - `delete.js` — gate; `DeleteCommand` by key; `clearApiCache('api-<type>')`.
3. **Pages** under `src/pages/reviews/<type>/` (put `HiddenUsername` before each password input): `index.js` (fetch + sort + `ReviewCard` grid),
   `add.js` (form → add API), `edit.js` (list with edit links), `edit/[id].js` (detail form →
   update/delete; `[id]` is the URL-encoded title).
4. **Link it** from the home grid in `src/pages/index.js`.
5. **Tests + docs:** add tests for any new pure logic, and update this file's data model + file
   map and `README.md`'s schema section in the same commit.

## Conventions

- **JavaScript, Next.js pages router.** No TypeScript. Match the existing style (functional
  components, hooks). React 19 / Next 15.
- **All DynamoDB access goes through `src/lib`.** Use `docClient` + `paginatedScan`/`scanTable`
  from `dynamo.js`; never construct a client inline. Table names come from `constants.js`.
- **Every read API route uses `withApiCache`.** Build the key with `generateCacheKey(endpoint,
  params)` → `api-<endpoint>[-k:v...]`. Don't cache by hand or skip the wrapper.
- **Every write clears its cache.** After a successful mutation call `clearApiCache('api-<type>')`
  (exact key, or an `'api-<type>*'` wildcard for parameterised keys). Keep the cleared key in sync
  with the read key — a mismatch silently leaves stale data (see Gotchas).
- **Writes are password-gated** on `RYANKROL_SITE_KEY`. Non-GET methods that don't gate are a bug.
- **Theming is CSS-custom-property driven — one palette ("Collection"), no theme picker.**
  Colours/fonts/shape come from `:root` in `globals.css` (`--color-*`, `--accent-*`, `--font-*`,
  `--radius-*`, etc. — the Collection design tokens), overridden by `html.matrix-active` for the
  Matrix easter egg. There is no runtime theme-switching mechanism (a prior multi-theme
  AppearancePicker system was built and later fully retired — do not reintroduce one). **Charts must
  read theme via `useChartTheme()`** — never hardcode colours in a chart component; the hook reads
  the CSS vars and re-reads on `class` changes (i.e. Matrix toggling). The Collection redesign
  (tracked as the harness backlog's `collection-redesign` tag, T141–T169) is complete — every page
  now uses the Collection tokens; there is no pre-redesign styling left to expect.
- **Markdown rendering goes through `src/components/Markdown.js` (block + `inline` modes).** Block
  mode wraps its output in a `<div class="markdown-body">` and runs two pure preprocessing passes on
  the raw string before `react-markdown`: `preserveSingleNewlines` (one typed Enter → a `<br>` hard
  break, so a soft break shows as a visible line break; T396) and `preserveBlankLines` (each extra
  blank line → a standalone gap paragraph for proportional vertical space; T382). **Paragraph spacing
  is deliberately restored under `.markdown-body p` in `globals.css`** because the global
  `* { margin: 0 }` reset zeroes every paragraph's margin (without it, blank-line paragraph breaks
  collapse to no visible gap). If you add a new block element type that needs spacing, scope it under
  `.markdown-body`, not a bare element selector. `inline` mode (album track highlights in
  `ReviewCard.js`) intentionally does none of this — no wrapper, no `<br>`, no gap paragraphs.
- **Respect `prefers-reduced-motion`.** The Matrix rain stops after one frame and CSS flicker is
  disabled under it — keep any new animation guarded the same way.
- **Be generous with `console.log` in API routes / lib.** The codebase logs cache hits/misses and
  DynamoDB timings with emoji prefixes — match that; it's the visibility story on Vercel.
- **Date charts use a chart.js `time` scale.** All charts with a date x-axis use `type: 'time'`
  (via `chartjs-adapter-date-fns`) with `{x: <ms-timestamp>, y: <value>}` data points — never
  category labels. Use `toTimeSeries(rows, getDate, getValue)` from `src/lib/chartTime.js` to map
  rows, and spread `timeScaleOptions` into the `scales.x` block. Exception: aggregated bar charts
  (e.g. frequency-by-month with string labels) stay as category scale.
- **Home-page skeletons are structural, and load-time layout shift is a P0 bug.** A skeleton in
  `HomeSkeleton.js` renders the real content's own markup/classes with invisible placeholder text
  (`.skeleton-text` sizers + `.skeleton-shimmer`), never a hand-tuned shimmer box with a guessed
  height (guessed heights drift). Content whose height depends on data is clamped to a fixed line
  count with the space reserved (`min-height`), so skeleton and loaded heights agree by
  construction: wall captions (2-line title + 1-line subtitle), Latest-takes cards (1-line title,
  3-line snippet), hot takes (2-line slots), gym volumes (compact via `formatCompactNumber`, one
  line). Home panels also set explicit `line-height`, because with the default `normal` the line box is
  font-metric-derived and changes height when the webfont replaces the fallback. When touching any
  of this, run `node scripts/skeleton-shift-check.mjs`; it must report 0.00px at every width.
  Clamping with `white-space: nowrap` has a trap: inside a grid column declared as a bare `1fr` (or a
  flex item with the default `min-width: auto`), the unwrapped text sets the column's minimum width and
  pushes the page wider than a phone screen. Home grids use `minmax(0, 1fr)` and the flex children
  get `min-width: 0` so the ellipsis can kick in. The same script fails on any horizontal overflow.
- **Search-trigger buttons enforce a 2s client-side cooldown.** `TmdbSearch.js` and `BookSearch.js`
  each set a `cooldown` state true on click and clear it after 2s via
  `setTimeout`, factored into the button's `disabled` alongside `searching` — this is on top of,
  not instead of, the backend per-route rate limit (`src/lib/rateLimit.js`); keep both layers when
  touching these components.
- **Visual changes are confirmed with real screenshots, not just a passing build.** `node
  scripts/visual-check.mjs` renders every page AND every interaction flow hermetically (synthetic
  `/api/*` fixtures, no network) and screenshots them to `scripts/visual-out/` (+ `manifest.json`) —
  because lint/test/build can all pass while an element sits in the DOM unpainted (this shipped once:
  T273, Markdown that never rendered). When you change a page/component/style, **run it and LOOK** at
  the shots relevant to your change (use `manifest.json`'s `covers`). Keep `scripts/_visual-harness.mjs`
  current (it's a living artifact): a new page/API-shape → update `PAGES`/fixtures; **a new interactive
  state (sort/filter/toggle) → add a `FLOWS` entry** in the same change. The harness auto-runs this for
  `page`/`style`/`ui` tasks via `VISUAL_VERIFY_HOOK`. Interactive behaviour is *also* unit-tested with
  React Testing Library (`*.test.js`) — that layer runs in CI, the visual check does not.

## Definition of Done & checks

Run before declaring done, and keep them green:

- **`npm run lint`** — ESLint (flat config, `eslint-config-next` / core-web-vitals) must report
  **no errors**. A handful of `react-hooks/exhaustive-deps` *warnings* are tolerated (they don't
  fail the gate); don't introduce new errors. `npm run lint:fix` auto-fixes what it can.
- **`npm test`** — the Jest suite (via `next/jest`; jsdom env). **New logic ships with tests** —
  especially pure functions in `src/lib`. Tests are co-located as `*.test.js`.
- **`npm run build`** — `next build` must succeed.
- **Docs updated** in the same commit (the rule above).
- `main` must always be build-green regardless of whether a given push actually deploys (see
  "Deploying" below) — a broken `main` blocks the next real deploy from being clean too.

**ESLint setup:** flat config in `eslint.config.mjs` extends `next/core-web-vitals`, ignores build
artefacts, and adds a jest-globals override for `*.test.js`. `npm run lint` runs the `eslint` CLI
directly (not the deprecated `next lint`).

**Known gaps (flag, don't silently work around):**
- **`react-hooks/exhaustive-deps` warnings** remain in a couple of pages (`dev/cache`,
  `workouts/index`) — pre-existing intentional-looking effect deps, left as warnings rather than
  changing behaviour. Worth revisiting, not urgent.
- **No component/integration tests yet** — only pure-logic unit tests. Adding React Testing
  Library coverage for the review forms / charts is a good next step (the deps are installed).

## Deploying

**Vercel's Git integration is connected, but a push only deploys when its latest commit message
contains `[deploy]`.** `vercel.json`'s `ignoreCommand` cancels every other build. So either put
`[deploy]` in the commit (or PR merge commit) message that lands on `main`, or deploy by hand:

```sh
vercel --prod      # deploys the current local working tree directly, no Git integration needed
```

(History: Git was disconnected 2026-07-03, because the autonomous loop pushed every few minutes and
even cancelled builds count against Hobby's quota of 100/day, 100/hour, 60/5min. It has since been
reconnected, so frequent pushes use up that quota again.)

**Convention — any session that changes what ships (`src/`, `public/`, etc.) is responsible for
triggering a deploy when that body of work is actually done, whether or not it went through the
harness:**
- **Inside the autonomous harness**: this is fully automatic, no task authoring involved. Per
  `.harness/CLAUDE.md`, `.harness/scripts/loop.sh` deploys on its own — via the `on-drained` lifecycle
  hook (`.harness/custom/hooks/on-drained.sh`) — whenever it finds nothing eligible left
  to build (backlog exhausted, spanning as many `supervise.sh`-restarted sessions as it takes; a
  terminally failed/blocked task doesn't stop it) — tracked via a small git-tracked marker file,
  `.harness/custom/last-deploy.json`, not a backlog task. A `supervise.sh` run naturally culminates in
  shipping what it built, not leaving it stranded on `main`.
- **Outside the harness** (an interactive Claude Code session, whether or not `.harness/` is
  involved): if you've pushed a change to `main` that affects the live site and you're at a natural
  stopping point (not mid-way through a larger piece of work the user is about to continue) and the
  commit didn't carry `[deploy]`, run `vercel --prod` yourself before ending the session, or tell the user a deploy is needed and how to
  trigger one. Don't assume "I pushed it" means "it's live" anymore — this path never touches the
  harness's own exhaustion-triggered deploy, since nothing here runs `loop.sh`.

## Gotchas

- **Cache is per serverless instance** (see Architecture) — a write only busts the instance that
  served it. Use `/dev/cache` to flush everywhere if you need an immediate global refresh.
- **Workout backfill fires on cache miss.** `GET /api/workouts` (page 1) and `GET /api/workouts/stats`
  trigger an async Hevy backfill on a cache miss — first uncached hit can lag while it fetches.
- **DynamoDB region is hardcoded** `us-east-2` in `dynamo.js`.
- **Matrix mode** persists in `sessionStorage('matrix-active')` and is re-applied pre-paint in
  `_document.js`; it toggles the `matrix-active` class on `<html>`.
- **Personal-best (PR) detection lives inside the shared `storeExercises()`/`storeWorkoutInDynamoDB()`
  write path** — any new script that (re)builds `Exercises` table rows MUST go through
  `storeExercises`, never hand-roll a `PutCommand`, or personal-best tracking silently breaks for
  that path.

## Autonomous build harness (Ralph loop)

This repo has the `.harness/` autonomous builder (see `.harness/docs/HARNESS.md`). When you are invoked
by the loop, obey `.harness/CLAUDE.md` in addition to everything above. Key points: you work
directly on `main`, build ONE task, commit, and stop (the loop handles push + CI); never hand-edit
a task's `status` in `.harness/tracking/TASKS.json`; add backlog tasks via the `ralph-loop-add-to-backlog`
skill. The `.harness/tracking/IDEAS.md` inbox + `.harness/perfume-seed-data.tsv` are gitignored and private.
