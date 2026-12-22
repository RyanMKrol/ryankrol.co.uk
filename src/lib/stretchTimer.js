// Pure logic for the stretch timer (/tools/stretch-timer): limits, saved settings, wording and
// sound definitions. The audio + clock engine lives in stretchTimerEngine.js.

export const MIN_SECS = 5;
export const MAX_SECS = 600;
export const STEP_SECS = 5;
export const STORAGE_KEY = 'stretch-timer';
export const DEFAULT_SETTINGS = { secs: 30, sound: 'wood', vol: 70 };

// One struck wooden bar: a warm body plus a brief knock two octaves up.
// Each note is [frequency Hz, level, decay seconds, start seconds, attack seconds].
const bar = (freq, at = 0, level = 1, ring = 0.26) => [
  [freq, level, ring, at, 0.005],
  [freq * 3.95, level * 0.12, 0.05, at, 0.004],
];

export const SOUNDS = {
  wood: {
    name: 'Wooden bars',
    notes: [
      [196, 1, 0.22, 0, 0.006], [784, 0.1, 0.05, 0, 0.006],
      [246.9, 1, 0.22, 0.2, 0.006], [987, 0.08, 0.05, 0.2, 0.006],
      [293.7, 1, 0.3, 0.4, 0.006], [1175, 0.06, 0.05, 0.4, 0.006],
    ],
  },
  duo: { name: 'Marimba duo', notes: [...bar(329.6, 0, 1, 0.2), ...bar(220, 0.26, 1, 0.38)] },
  run: {
    name: 'Marimba run',
    notes: [
      ...bar(174.6, 0, 0.85, 0.18), ...bar(220, 0.13, 0.85, 0.18), ...bar(261.6, 0.26, 0.9, 0.18),
      ...bar(293.7, 0.39, 0.9, 0.18), ...bar(349.2, 0.52, 1, 0.36),
    ],
  },
  chord: {
    name: 'Marimba chord',
    notes: [
      ...bar(196), ...bar(293.7, 0.012, 0.8), ...bar(392, 0.024, 0.6),
      ...bar(196, 0.42, 1, 0.4), ...bar(293.7, 0.432, 0.8, 0.4), ...bar(392, 0.444, 0.6, 0.4),
    ],
  },
  tap: {
    name: 'Triple tap',
    notes: [...bar(261.6, 0, 1, 0.07), ...bar(261.6, 0.2, 1, 0.07), ...bar(261.6, 0.4, 1, 0.16)],
  },
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function clampSecs(secs) {
  return clamp(Math.round(secs / STEP_SECS) * STEP_SECS, MIN_SECS, MAX_SECS);
}

export function clampVolume(vol) {
  return clamp(vol, 5, 100);
}

/** Turn whatever was in localStorage into valid settings; anything unusable falls back to a default. */
export function parseSettings(json) {
  let saved = null;
  try { saved = JSON.parse(json); } catch { /* corrupt: use the defaults */ }
  const settings = { ...DEFAULT_SETTINGS };
  if (!saved || typeof saved !== 'object') return settings;
  if (Number.isFinite(saved.secs)) settings.secs = clampSecs(saved.secs);
  if (Object.hasOwn(SOUNDS, saved.sound)) settings.sound = saved.sound;
  if (Number.isFinite(saved.vol)) settings.vol = clampVolume(saved.vol);
  return settings;
}

/** Slider position (0-100) to gain. Curved, because loudness isn't heard linearly. */
export function volumeToGain(vol) {
  return (vol / 100) ** 1.6;
}

/** 45 -> '45', 90 -> '1:30' */
export function formatClock(secs) {
  if (secs < 60) return String(secs);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
}

/** 90 -> '1 minute 30 seconds' */
export function formatDuration(secs) {
  const minutes = Math.floor(secs / 60);
  const rest = secs % 60;
  const parts = [];
  if (minutes) parts.push(minutes === 1 ? '1 minute' : `${minutes} minutes`);
  if (rest) parts.push(`${rest} seconds`);
  return parts.join(' ');
}

export function formatRoundsDone(rounds) {
  if (!rounds) return '';
  return `${rounds} ${rounds === 1 ? 'round' : 'rounds'} done`;
}
