function validatePerfumeRating(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10;
}

// Day/Night are stored in the same `seasons` array as the four seasons (other things read that
// array as-is), but they're a separate choice in the form and on the card.
const SEASONS = ['Winter', 'Spring', 'Summer', 'Autumn'];
const TIMES_OF_DAY = ['Day', 'Night'];
const VALID_SEASONS = [...SEASONS, ...TIMES_OF_DAY];

function validateLongevity(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 8;
}

function validateProjection(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= 4;
}

function validateSeasons(value) {
  return Array.isArray(value) && value.every((season) => VALID_SEASONS.includes(season));
}

// Splits a stored `seasons` array into its two halves, each in canonical order.
function splitSeasons(value) {
  const stored = Array.isArray(value) ? value : [];
  return {
    seasons: SEASONS.filter((season) => stored.includes(season)),
    timesOfDay: TIMES_OF_DAY.filter((time) => stored.includes(time)),
  };
}

// Every perfume must say whether it suits day, night, or both.
function hasTimeOfDay(value) {
  return Array.isArray(value) && value.some((entry) => TIMES_OF_DAY.includes(entry));
}

const VALID_APPLICATION_SPOTS = [
  'Wrists',
  'Elbows',
  'Clavicles',
  'Beard',
  'Back of neck',
  'Behind ears',
  'Clothes',
];

function validateApplicationSpots(value) {
  return (
    Array.isArray(value) &&
    value.every(
      (entry) =>
        entry !== null &&
        typeof entry === 'object' &&
        VALID_APPLICATION_SPOTS.includes(entry.spot) &&
        Number.isInteger(entry.sprays) &&
        entry.sprays > 0,
    )
  );
}

const VALID_OWNERSHIP = ['Sample', 'Travel size', 'Full bottle'];

function validateOwnership(value) {
  return VALID_OWNERSHIP.includes(value);
}

function validateFragranticaUrl(value) {
  if (typeof value !== 'string' || value.trim() === '') {
    return false;
  }

  if (!/^https?:\/\//.test(value)) {
    return false;
  }

  try {
    return Boolean(new URL(value));
  } catch (error) {
    return false;
  }
}

function slugify(value) {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function perfumeId({ title, designer, type }) {
  return [slugify(title), slugify(designer), slugify(type)].join('__');
}

export {
  SEASONS,
  TIMES_OF_DAY,
  splitSeasons,
  hasTimeOfDay,
  validatePerfumeRating,
  validateLongevity,
  validateProjection,
  validateSeasons,
  validateApplicationSpots,
  validateOwnership,
  validateFragranticaUrl,
  perfumeId,
};
