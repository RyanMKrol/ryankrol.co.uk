import {
  DEFAULT_SETTINGS, SOUNDS, clampSecs, formatClock, formatDuration, formatRoundsDone, parseSettings, volumeToGain,
} from './stretchTimer';

test('clampSecs snaps to five second steps within 5 seconds and 10 minutes', () => {
  expect(clampSecs(32)).toBe(30);
  expect(clampSecs(33)).toBe(35);
  expect(clampSecs(0)).toBe(5);
  expect(clampSecs(9999)).toBe(600);
});

test('parseSettings keeps valid saved values', () => {
  expect(parseSettings('{"secs":45,"sound":"tap","vol":20}')).toEqual({ secs: 45, sound: 'tap', vol: 20 });
});

test.each([null, '', 'not json', '"text"', '{"secs":"x","sound":"toString","vol":null}'])(
  'parseSettings falls back to the defaults for %p',
  (json) => expect(parseSettings(json)).toEqual(DEFAULT_SETTINGS)
);

test('parseSettings clamps out-of-range values', () => {
  expect(parseSettings('{"secs":1,"vol":500}')).toMatchObject({ secs: 5, vol: 100 });
});

test('formatClock switches to minutes from 60 seconds', () => {
  expect([5, 59, 60, 95, 600].map(formatClock)).toEqual(['5', '59', '1:00', '1:35', '10:00']);
});

test('formatDuration reads naturally', () => {
  expect([30, 60, 90, 120].map(formatDuration))
    .toEqual(['30 seconds', '1 minute', '1 minute 30 seconds', '2 minutes']);
});

test('formatRoundsDone says nothing until a round is finished', () => {
  expect([0, 1, 2].map(formatRoundsDone)).toEqual(['', '1 round done', '2 rounds done']);
});

test('volumeToGain runs from quiet to full', () => {
  expect(volumeToGain(100)).toBe(1);
  expect(volumeToGain(50)).toBeLessThan(0.5);
});

test('every sound has a name and notes', () => {
  expect(Object.keys(SOUNDS)).toHaveLength(5);
  for (const { name, notes } of Object.values(SOUNDS)) {
    expect(name).toBeTruthy();
    expect(notes.every((note) => note.length === 5)).toBe(true);
  }
});
