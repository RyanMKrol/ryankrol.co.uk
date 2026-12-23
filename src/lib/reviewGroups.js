const MAX_SEASON = 100;

/**
 * Read the optional "watched up to season N" value from a request body.
 * Blank means no season. Returns `{ value }` (a whole number or null) or `{ error }`.
 */
export function parseWatchedUpTo(raw) {
  if (raw === undefined || raw === null || raw === '') return { value: null };

  const value = typeof raw === 'string' ? Number(raw.trim() || NaN) : raw;
  if (!Number.isInteger(value) || value < 1 || value > MAX_SEASON) {
    return { error: `Watched up to season must be a whole number from 1 to ${MAX_SEASON}` };
  }
  return { value };
}

function normalizeTitle(title) {
  return (title || '').trim().toLowerCase();
}

/**
 * Two reviews are of the same show or film when both the TMDB match and the title agree.
 * The title matters because separate series can share one TMDB match (the Spartacus ones do).
 */
export function isSameTitle(a, b) {
  return Boolean(a.tmdbId) && a.tmdbId === b.tmdbId && normalizeTitle(a.title) === normalizeTitle(b.title);
}

function dateValue(dateString) {
  const [day, month, year] = (dateString || '').split('-').map(Number);
  return day && month && year ? new Date(year, month - 1, day).getTime() : 0;
}

// Uses the date a review was written, not when it was edited, so fixing a typo in an old
// review never makes it the current one. Same-day reviews fall back to the later season.
function newestFirst(a, b) {
  return dateValue(b.date) - dateValue(a.date) || (b.watchedUpTo || 0) - (a.watchedUpTo || 0);
}

/**
 * Collapse repeat reviews into one item per show or film: the newest review, plus an
 * `earlierReviews` array (newest first) when there are others.
 */
export function groupReviews(reviews) {
  const groups = new Map();

  reviews.forEach((review) => {
    const key = review.tmdbId ? `${review.tmdbId}|${normalizeTitle(review.title)}` : review;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(review);
  });

  return [...groups.values()].map((group) => {
    const [newest, ...earlierReviews] = [...group].sort(newestFirst);
    return earlierReviews.length > 0 ? { ...newest, earlierReviews } : newest;
  });
}

/** Every review of the same show or film as `review`, itself included, newest first. */
export function reviewsOfSameTitle(reviews, review) {
  return reviews
    .filter((other) => other.id === review.id || isSameTitle(other, review))
    .sort(newestFirst);
}

/** The season to suggest for the next review of a show, or null if no earlier one has a season. */
export function suggestNextSeason(priorReviews) {
  const seasons = priorReviews.map((review) => review.watchedUpTo).filter(Boolean);
  return seasons.length > 0 ? Math.max(...seasons) + 1 : null;
}
