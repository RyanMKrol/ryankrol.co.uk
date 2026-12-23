import { groupReviews, isSameTitle, parseWatchedUpTo, reviewsOfSameTitle, suggestNextSeason } from './reviewGroups';

const review = (over) => ({ id: 'x', tmdbId: 1, title: 'The Gentlemen', rating: 4, date: '25-04-2024', ...over });

describe('parseWatchedUpTo', () => {
  it.each([undefined, null, ''])('treats %p as no season', (raw) => {
    expect(parseWatchedUpTo(raw)).toEqual({ value: null });
  });

  it('accepts whole numbers, including the strings a form sends', () => {
    expect(parseWatchedUpTo(3)).toEqual({ value: 3 });
    expect(parseWatchedUpTo('12')).toEqual({ value: 12 });
  });

  it.each([0, -1, 1.5, 101, 'two', ' ', true, [2]])('rejects %p', (raw) => {
    expect(parseWatchedUpTo(raw).error).toMatch(/whole number/);
  });
});

describe('groupReviews', () => {
  it('puts repeat reviews on the newest one, whatever order they arrive in', () => {
    const s1 = review({ id: 's1', date: '25-04-2024' });
    const s2 = review({ id: 's2', date: '23-12-2026', rating: 3 });
    const s3 = review({ id: 's3', date: '01-02-2028' });

    const [group, ...rest] = groupReviews([s2, s1, s3]);

    expect(rest).toEqual([]);
    expect(group.id).toBe('s3');
    expect(group.earlierReviews.map((r) => r.id)).toEqual(['s2', 's1']);
  });

  it('ignores title case and spacing', () => {
    expect(groupReviews([
      review({ id: 'a', title: 'Triangle Of Sadness' }),
      review({ id: 'b', title: 'Triangle of Sadness ' }),
    ])).toHaveLength(1);
  });

  it('keeps different titles apart even when they share a TMDB match', () => {
    const groups = groupReviews([
      review({ id: 'a', title: 'Spartacus: Blood and Sand' }),
      review({ id: 'b', title: 'Spartacus: Gods of the Arena' }),
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0]).not.toHaveProperty('earlierReviews');
  });

  it('keeps reviews without a TMDB match apart', () => {
    expect(groupReviews([review({ id: 'a', tmdbId: null }), review({ id: 'b', tmdbId: null })])).toHaveLength(2);
  });

  it('does not let an edit to an old review make it the current one', () => {
    const [group] = groupReviews([
      review({ id: 'old', date: '25-04-2024', editedDate: '01-01-2027' }),
      review({ id: 'new', date: '23-12-2026' }),
    ]);
    expect(group.id).toBe('new');
  });

  it('uses the later season when both were written on the same day', () => {
    const [group] = groupReviews([review({ id: 'a', watchedUpTo: 1 }), review({ id: 'b', watchedUpTo: 2 })]);
    expect(group.id).toBe('b');
  });
});

it('reviewsOfSameTitle lists every review of the title, newest first', () => {
  const old = review({ id: 'old' });
  const recent = review({ id: 'recent', date: '23-12-2026' });
  const other = review({ id: 'other', title: 'Something else' });
  expect(reviewsOfSameTitle([old, other, recent], old).map((r) => r.id)).toEqual(['recent', 'old']);
  expect(reviewsOfSameTitle([old], review({ id: 'solo', tmdbId: null }))).toEqual([]);
});

it('isSameTitle needs a TMDB match', () => {
  expect(isSameTitle(review(), review({ title: 'the gentlemen' }))).toBe(true);
  expect(isSameTitle(review({ tmdbId: undefined }), review({ tmdbId: undefined }))).toBe(false);
});

it('suggestNextSeason goes one past the highest saved season', () => {
  expect(suggestNextSeason([review({ watchedUpTo: 2 }), review({ watchedUpTo: 1 })])).toBe(3);
  expect(suggestNextSeason([review()])).toBeNull();
});
