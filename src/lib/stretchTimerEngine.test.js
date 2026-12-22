import { createStretchTimer } from './stretchTimerEngine';

let time;
let timer;
const create = () => { timer = createStretchTimer({ now: () => time }); return timer; };

// Just enough Web Audio to see when chimes are scheduled. Its clock runs 100s behind `time`.
function installAudio() {
  const scheduled = [];
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} });
  const node = () => ({ gain: param(), frequency: param(), connect: (to) => to, start() {} });
  class FakeContext {
    state = 'running';
    get currentTime() { return time - 100; }
    createGain = node;
    createOscillator = node;
    createBiquadFilter = node;
    createBufferSource = () => {
      const source = {
        connect() {},
        start(at) { source.at = at; scheduled.push(source); },
        stop() { source.stopped = true; },
      };
      return source;
    };
    startRendering = async () => ({ getChannelData: () => new Float32Array([0.5, 1]) });
    close = async () => { scheduled.forEach((s) => { s.stopped = true; }); };
  }
  window.AudioContext = FakeContext;
  global.OfflineAudioContext = FakeContext;
  // Times relative to now, for chimes still due to play.
  return () => scheduled.filter((s) => !s.stopped && s.at > time - 100 + 0.1).map((s) => Math.round(s.at + 100 - time));
}

beforeEach(() => { time = 1000; localStorage.clear(); });
afterEach(() => {
  timer.dispose();
  delete window.AudioContext;
  delete global.OfflineAudioContext;
});

test('counts down, then repeats and counts rounds until stopped', async () => {
  create();
  await timer.start(); // jsdom has no audio: the countdown must still work
  time += 10;
  expect(timer.getTimeLeft()).toEqual({ left: 20, round: 1 });
  time += 65;
  expect(timer.getTimeLeft()).toEqual({ left: 15, round: 3 });
  timer.stop();
  expect(timer.getState()).toMatchObject({ running: false, note: '2 rounds done' });
  expect(timer.getTimeLeft()).toEqual({ left: 30, round: 0 });
});

test('changing the length mid-round keeps the time already spent', async () => {
  create();
  await timer.start();
  time += 10;
  timer.changeSecs(5);
  expect(timer.getTimeLeft().left).toBe(25);
  timer.changeSecs(-25); // 10 seconds spent of a now 10 second round: start it afresh
  expect(timer.getTimeLeft()).toEqual({ left: 10, round: 1 });
});

test('stops changing at the limits', () => {
  localStorage.setItem('stretch-timer', '{"secs":10}');
  create();
  expect(timer.changeSecs(-5)).toBe(true);
  expect(timer.changeSecs(-5)).toBe(false);
  expect(timer.getState().secs).toBe(5);
});

test('remembers settings for the next visit', () => {
  create();
  timer.changeSecs(15);
  timer.setVolume(40);
  timer.chooseSound('tap');
  timer.dispose();
  expect(create().getState()).toMatchObject({ secs: 45, vol: 40, sound: 'tap' });
});

test('queues a chime for the end of every round, and re-queues when the length changes', async () => {
  const due = installAudio();
  create();
  await timer.start();
  expect(due()).toEqual([30, 60, 90, 120, 150, 180, 210]);
  time += 10;
  timer.changeSecs(30);
  expect(due()).toEqual([50, 110, 170, 230]);
  timer.stop();
  expect(due()).toEqual([]);
});

test('leaving the page silences the timer, even while it is still starting', async () => {
  const due = installAudio();
  create();
  const starting = timer.start();
  timer.dispose();
  await starting;
  expect(timer.getState().running).toBe(false);
  expect(due()).toEqual([]);
});
