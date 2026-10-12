import {
  validatePerfumeRating,
  validateLongevity,
  validateProjection,
  validateSeasons,
  validateApplicationSpots,
  validateOwnership,
  validateFragranticaUrl,
  perfumeId,
  splitSeasons,
  hasTimeOfDay,
} from './perfumes';

describe('validatePerfumeRating', () => {
  test.each([0, 5, 10])('accepts integer %i', (value) => {
    expect(validatePerfumeRating(value)).toBe(true);
  });

  test.each([6.5, -1, 11, 'x', undefined, null])('rejects %p', (value) => {
    expect(validatePerfumeRating(value)).toBe(false);
  });
});

describe('perfumeId', () => {
  test('is stable for the same input', () => {
    const perfume = { title: 'Ombré Leather', designer: 'Tom Ford', type: 'EDP' };
    expect(perfumeId(perfume)).toBe(perfumeId({ ...perfume }));
  });

  test('differs for the same title with a different type', () => {
    const edp = perfumeId({ title: 'Ombré Leather', designer: 'Tom Ford', type: 'EDP' });
    const parfum = perfumeId({ title: 'Ombré Leather', designer: 'Tom Ford', type: 'Parfum' });
    expect(edp).not.toBe(parfum);
  });
});

describe('validateLongevity', () => {
  test.each([0, 8])('accepts boundary value %i', (value) => {
    expect(validateLongevity(value)).toBe(true);
  });

  test.each([-1, 9])('rejects out-of-range value %i', (value) => {
    expect(validateLongevity(value)).toBe(false);
  });
});

describe('validateProjection', () => {
  test.each([1, 4])('accepts boundary value %i', (value) => {
    expect(validateProjection(value)).toBe(true);
  });

  test.each([0, 5])('rejects out-of-range value %i', (value) => {
    expect(validateProjection(value)).toBe(false);
  });
});

describe('validateSeasons', () => {
  test('accepts an empty array and a valid list of seasons', () => {
    expect(validateSeasons([])).toBe(true);
    expect(validateSeasons(['Winter', 'Night'])).toBe(true);
  });

  test('rejects an invalid season entry or a non-array', () => {
    expect(validateSeasons(['Winter', 'NotASeason'])).toBe(false);
    expect(validateSeasons('Winter')).toBe(false);
  });
});

describe('splitSeasons', () => {
  test('separates seasons from day/night and puts each in canonical order', () => {
    expect(splitSeasons(['Summer', 'Night', 'Autumn', 'Winter', 'Day', 'Spring'])).toEqual({
      seasons: ['Winter', 'Spring', 'Summer', 'Autumn'],
      timesOfDay: ['Day', 'Night'],
    });
  });

  test('handles a missing or empty value', () => {
    expect(splitSeasons(undefined)).toEqual({ seasons: [], timesOfDay: [] });
    expect(splitSeasons([])).toEqual({ seasons: [], timesOfDay: [] });
  });
});

describe('hasTimeOfDay', () => {
  test('is true when Day, Night or both are present', () => {
    expect(hasTimeOfDay(['Winter', 'Day'])).toBe(true);
    expect(hasTimeOfDay(['Night'])).toBe(true);
    expect(hasTimeOfDay(['Day', 'Night'])).toBe(true);
  });

  test('is false with only seasons, nothing, or a non-array', () => {
    expect(hasTimeOfDay(['Winter', 'Summer'])).toBe(false);
    expect(hasTimeOfDay([])).toBe(false);
    expect(hasTimeOfDay(undefined)).toBe(false);
  });
});

describe('validateApplicationSpots', () => {
  test('accepts an empty array and a valid list of {spot, sprays} objects', () => {
    expect(validateApplicationSpots([])).toBe(true);
    expect(
      validateApplicationSpots([
        { spot: 'Wrists', sprays: 2 },
        { spot: 'Behind ears', sprays: 1 },
      ]),
    ).toBe(true);
  });

  test('accepts the Clothes application spot', () => {
    expect(validateApplicationSpots([{ spot: 'Clothes', sprays: 1 }])).toBe(true);
  });

  test('rejects an unrecognised spot, a non-array, or the old flat-string shape', () => {
    expect(validateApplicationSpots([{ spot: 'NotASpot', sprays: 1 }])).toBe(false);
    expect(validateApplicationSpots('Wrists')).toBe(false);
    expect(validateApplicationSpots(['Wrists'])).toBe(false);
  });

  test('rejects a sprays value of zero or negative', () => {
    expect(validateApplicationSpots([{ spot: 'Wrists', sprays: 0 }])).toBe(false);
    expect(validateApplicationSpots([{ spot: 'Wrists', sprays: -1 }])).toBe(false);
  });
});

describe('validateOwnership', () => {
  test.each(['Sample', 'Travel size', 'Full bottle'])('accepts %p', (value) => {
    expect(validateOwnership(value)).toBe(true);
  });

  test.each(['sample', 'Full Bottle', '', null, undefined, 123])('rejects %p', (value) => {
    expect(validateOwnership(value)).toBe(false);
  });
});

describe('validateFragranticaUrl', () => {
  test('accepts well-formed http/https URLs', () => {
    expect(validateFragranticaUrl('https://www.fragrantica.com/perfume/Some/Perfume-123.html')).toBe(true);
    expect(validateFragranticaUrl('http://example.com')).toBe(true);
  });

  test('rejects missing, non-string, or malformed values', () => {
    expect(validateFragranticaUrl(undefined)).toBe(false);
    expect(validateFragranticaUrl('')).toBe(false);
    expect(validateFragranticaUrl('not a url')).toBe(false);
    expect(validateFragranticaUrl('ftp://example.com')).toBe(false);
  });
});
