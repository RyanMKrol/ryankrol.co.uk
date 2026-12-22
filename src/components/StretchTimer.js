import { useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS, MAX_SECS, MIN_SECS, SOUNDS, STEP_SECS, formatClock, formatDuration,
} from '../lib/stretchTimer';
import { createStretchTimer } from '../lib/stretchTimerEngine';

const HOLD_DELAY_MS = 450;
const HOLD_REPEAT_MS = 130;

// How far down the stage the sun sits: high at the start of a round, nearly set at the end.
const sunPosition = (fractionLeft) => `translateY(${(-12 + (1 - fractionLeft) * 89).toFixed(2)}%)`;

export default function StretchTimer() {
  const timerRef = useRef(null);
  const sunRef = useRef(null);
  const volumeRef = useRef(null);
  const holdRef = useRef({ delay: null, repeat: null, repeated: false });
  const [state, setState] = useState({ ...DEFAULT_SETTINGS, running: false, note: '' });
  const [clock, setClock] = useState({ shown: DEFAULT_SETTINGS.secs, round: 0 });

  useEffect(() => {
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = null;

    function draw() {
      const { secs } = timer.getState();
      const { left, round } = timer.getTimeLeft();
      const shown = Math.min(secs, Math.ceil(left));
      setClock((prev) => (prev.shown === shown && prev.round === round ? prev : { shown, round }));
      if (sunRef.current) {
        sunRef.current.style.transform = sunPosition((calm.matches ? shown : left) / secs);
      }
    }

    function tick() {
      draw();
      frame = timer.getState().running ? requestAnimationFrame(tick) : null;
    }

    function handleChange() {
      setState(timer.getState());
      if (frame === null) tick();
    }

    const timer = createStretchTimer({ onChange: handleChange });
    timerRef.current = timer;
    handleChange(); // show the saved settings

    function handleKeyDown(e) {
      if (e.target !== document.body || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.code === 'Space') {
        e.preventDefault();
        if (e.repeat) return;
        if (timer.getState().running) timer.stop();
        else timer.start();
      } else if (e.key === 'ArrowUp' || e.key === '+') {
        e.preventDefault();
        timer.changeSecs(STEP_SECS);
      } else if (e.key === 'ArrowDown' || e.key === '-') {
        e.preventDefault();
        timer.changeSecs(-STEP_SECS);
      }
    }

    // React's onChange fires throughout a drag; the native event fires once, on release.
    const volume = volumeRef.current;
    function handleVolumeRelease() {
      const { running, sound } = timer.getState();
      if (!running) timer.chooseSound(sound);
    }

    const hold = holdRef.current;
    function endHold() {
      clearTimeout(hold.delay);
      clearInterval(hold.repeat);
    }
    const holdEndEvents = ['pointerup', 'pointercancel', 'blur'];

    window.addEventListener('keydown', handleKeyDown);
    volume.addEventListener('change', handleVolumeRelease);
    holdEndEvents.forEach((name) => window.addEventListener(name, endHold));

    return () => {
      endHold();
      cancelAnimationFrame(frame);
      window.removeEventListener('keydown', handleKeyDown);
      volume.removeEventListener('change', handleVolumeRelease);
      holdEndEvents.forEach((name) => window.removeEventListener(name, endHold));
      timer.dispose();
      timerRef.current = null;
    };
  }, []);

  // Tap for one step, press and hold to keep stepping.
  const stepHandlers = (delta) => ({
    onPointerDown: () => {
      const hold = holdRef.current;
      clearTimeout(hold.delay);
      clearInterval(hold.repeat);
      hold.repeated = false;
      hold.delay = setTimeout(() => {
        hold.repeated = true;
        hold.repeat = setInterval(() => {
          if (!timerRef.current?.changeSecs(delta)) clearInterval(hold.repeat);
        }, HOLD_REPEAT_MS);
      }, HOLD_DELAY_MS);
    },
    onClick: (e) => {
      const hold = holdRef.current;
      if (hold.repeated && e.detail) { // the click that ends a hold, not a tap
        hold.repeated = false;
        return;
      }
      timerRef.current?.changeSecs(delta);
    },
    onContextMenu: (e) => e.preventDefault(),
  });

  const { secs, sound, vol, running, note } = state;
  const digits = formatClock(secs).length;
  const sizeClass = digits > 4 ? ' is-long' : digits > 3 ? ' is-mid' : '';

  return (
    <div className="stretch-timer">
      <section className="stretch-stage" aria-label="Timer">
        <div className="stretch-sun" ref={sunRef} style={{ transform: sunPosition(1) }} aria-hidden="true" />

        <div className="stretch-dial">
          <button
            type="button"
            className="stretch-step"
            aria-label="5 seconds less"
            disabled={secs <= MIN_SECS}
            {...stepHandlers(-STEP_SECS)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h16" /></svg>
          </button>
          <div className={`stretch-number${sizeClass}`} role="timer">{formatClock(clock.shown)}</div>
          <button
            type="button"
            className="stretch-step"
            aria-label="5 seconds more"
            disabled={secs >= MAX_SECS}
            {...stepHandlers(STEP_SECS)}
          >
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h16M12 4v16" /></svg>
          </button>
        </div>

        <div className="stretch-status">
          <p className="stretch-every" aria-live="polite">Repeats every {formatDuration(secs)}</p>
          <p className="stretch-round">{running ? `Round ${clock.round}` : note}</p>
        </div>

        <button
          type="button"
          className="stretch-go"
          onClick={() => (running ? timerRef.current?.stop() : timerRef.current?.start())}
        >
          {running ? 'Stop' : 'Start'}
        </button>
      </section>

      <fieldset className="stretch-sounds">
        <legend>Tap a sound to hear it</legend>
        <div className="stretch-sound-list">
          {Object.entries(SOUNDS).map(([id, { name }]) => (
            <label key={id} className={`stretch-sound${sound === id ? ' is-selected' : ''}`}>
              {/* onClick, not onChange, so tapping the selected sound plays it again. */}
              <input
                type="radio"
                name="sound"
                value={id}
                checked={sound === id}
                onChange={() => {}}
                onClick={() => timerRef.current?.chooseSound(id)}
              />
              <svg viewBox="0 0 13 14" aria-hidden="true">
                <path d="M1 1.2v11.6a1 1 0 0 0 1.5.9l9.6-5.8a1 1 0 0 0 0-1.8L2.5.3A1 1 0 0 0 1 1.2z" />
              </svg>
              {name}
            </label>
          ))}
        </div>
      </fieldset>

      <label className="stretch-volume">
        Volume
        <input
          ref={volumeRef}
          type="range"
          min="5"
          max="100"
          step="5"
          value={vol}
          onChange={(e) => timerRef.current?.setVolume(Number(e.target.value))}
        />
      </label>
    </div>
  );
}
