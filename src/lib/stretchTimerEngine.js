import {
  SOUNDS, STORAGE_KEY, clampSecs, clampVolume, formatRoundsDone, parseSettings, volumeToGain,
} from './stretchTimer';

const SOUND_SECS = 5; // rendered length of every sound, ring-out included
const QUEUE_AHEAD_SECS = 240;

/** Render a sound once, offline, normalised to the same peak so all of them are equally loud. */
async function renderSound(id) {
  const rate = 44100;
  const offline = new OfflineAudioContext(1, rate * SOUND_SECS, rate);
  const lowpass = offline.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.frequency.value = 1200;
  lowpass.connect(offline.destination);

  for (const [freq, level, decay, at, attack] of SOUNDS[id].notes) {
    const osc = offline.createOscillator();
    const gain = offline.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.setTargetAtTime(0, at + attack, decay);
    osc.connect(gain).connect(lowpass);
    osc.start(at);
  }

  const buffer = await offline.startRendering();
  const samples = buffer.getChannelData(0);
  let peak = 0;
  for (const v of samples) peak = Math.max(peak, Math.abs(v));
  const fade = rate * 0.5;
  for (let i = 0; i < samples.length; i++) {
    samples[i] *= (0.85 / peak) * Math.min(1, (samples.length - i) / fade);
  }
  return buffer;
}

/**
 * The stretch timer itself, independent of React. Chimes are queued minutes ahead on the audio
 * clock, so they stay on time even when the browser slows down a background tab.
 *
 * `onChange` fires whenever something other than the passing of time changes; the component reads
 * the countdown itself with `getTimeLeft()` on each animation frame.
 */
export function createStretchTimer({ onChange = () => {}, now = () => performance.now() / 1000 } = {}) {
  let settings = parseSettings(readStorage());
  let run = null; // { end, round, buffer, offset, next }
  let note = ''; // "3 rounds done", shown after stopping
  let queue = [];
  let ctx = null;
  let output = null;
  let preview = null;
  let latestPick = 0;
  let wakeLock = null;
  let starting = false;
  let disposed = false;
  const buffers = {};

  function readStorage() {
    try { return localStorage.getItem(STORAGE_KEY); } catch { return null; }
  }

  function save() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(settings)); } catch { /* private mode */ }
  }

  function getBuffer(id) {
    buffers[id] ??= renderSound(id);
    return buffers[id];
  }

  // Browsers only allow sound that was first started from a tap or key press.
  function unlockAudio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      output = ctx.createGain();
      output.gain.value = volumeToGain(settings.vol);
      output.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
  }

  function playAt(buffer, when) {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.connect(output);
    source.start(when);
    return source;
  }

  function playNow(buffer) {
    try { preview?.stop(); } catch { /* already finished */ }
    preview = playAt(buffer, ctx.currentTime + 0.03);
  }

  function clearQueue() {
    for (const chime of queue) {
      if (chime.at > ctx.currentTime + 0.02) {
        try { chime.source.stop(); } catch { /* already finished */ }
      }
    }
    queue = [];
  }

  function fillQueue() {
    if (!run?.buffer || ctx?.state !== 'running') return;
    const offset = ctx.currentTime - now();
    // The two clocks drift apart when the device sleeps: requeue against the real one.
    if (queue.length && Math.abs(offset - run.offset) > 0.15) clearQueue();
    if (!queue.length) {
      run.offset = offset;
      run.next = run.end;
    }
    queue = queue.filter((chime) => chime.at > ctx.currentTime - SOUND_SECS);
    while (run.next < now() + QUEUE_AHEAD_SECS) {
      const at = run.next + run.offset;
      if (at > ctx.currentTime) queue.push({ at, source: playAt(run.buffer, at) });
      run.next += settings.secs;
    }
  }

  function advance() {
    const t = now();
    while (run.end <= t) {
      run.end += settings.secs;
      run.round++;
    }
  }

  async function keepScreenOn() {
    try {
      const lock = await navigator.wakeLock.request('screen');
      if (run) wakeLock = lock;
      else lock.release();
    } catch { /* unsupported or refused */ }
  }

  function releaseScreen() {
    wakeLock?.release().catch(() => {});
    wakeLock = null;
  }

  async function start() {
    if (run || starting) return;
    starting = true;
    let buffer = null;
    try {
      unlockAudio();
      buffer = await getBuffer(settings.sound);
    } catch { /* no audio available: still run the countdown */ }
    starting = false;
    if (disposed) return;
    run = { end: now() + settings.secs, round: 1, buffer, offset: 0, next: 0 };
    note = '';
    if (buffer) playNow(buffer); // opening chime, so the start is as clear as the end
    fillQueue();
    keepScreenOn();
    onChange();
  }

  function stop() {
    if (!run) return;
    advance();
    note = formatRoundsDone(run.round - 1);
    clearQueue();
    run = null;
    releaseScreen();
    onChange();
  }

  /** Change the length by `delta` seconds. Returns false once it is already at the limit. */
  function changeSecs(delta) {
    const secs = clampSecs(settings.secs + delta);
    if (secs === settings.secs) return false;
    if (run) {
      // Keep the time already spent in this round.
      advance();
      const spent = settings.secs - (run.end - now());
      clearQueue();
      run.end = now() + (spent < secs ? secs - spent : secs);
    } else {
      note = '';
    }
    settings = { ...settings, secs };
    fillQueue();
    save();
    onChange();
    return true;
  }

  /** Select a sound and play it. */
  async function chooseSound(id) {
    const pick = ++latestPick;
    if (settings.sound !== id) {
      settings = { ...settings, sound: id };
      save();
      onChange();
    }
    let buffer;
    try {
      unlockAudio();
      buffer = await getBuffer(id);
    } catch { return; }
    if (disposed || pick !== latestPick) return;
    playNow(buffer);
    if (run) {
      run.buffer = buffer;
      clearQueue();
      fillQueue();
    }
  }

  function setVolume(vol) {
    settings = { ...settings, vol: clampVolume(vol) };
    save();
    output?.gain.setTargetAtTime(volumeToGain(settings.vol), ctx.currentTime, 0.03);
    onChange();
  }

  const keepAlive = setInterval(() => {
    if (!run) return;
    advance();
    fillQueue();
  }, 1000);

  function handleVisibility() {
    if (document.hidden || !run) return;
    if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
    keepScreenOn();
  }
  document.addEventListener('visibilitychange', handleVisibility);

  return {
    start,
    stop,
    changeSecs,
    chooseSound,
    setVolume,
    getState: () => ({ ...settings, running: Boolean(run), note }),
    /** Seconds left in this round (fractional) and which round it is. */
    getTimeLeft() {
      if (!run) return { left: settings.secs, round: 0 };
      advance();
      return { left: run.end - now(), round: run.round };
    },
    dispose() {
      disposed = true;
      run = null;
      clearInterval(keepAlive);
      document.removeEventListener('visibilitychange', handleVisibility);
      releaseScreen();
      ctx?.close().catch(() => {});
    },
  };
}
