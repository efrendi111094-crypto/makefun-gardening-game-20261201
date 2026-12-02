// Sunnybrook Hollow — synthesized sound: every blip is made by WebAudio in code,
// no audio files, no network. Birds, water, coins and harvest chimes.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, gain, when = 0, slideTo = null) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(0.0001, t0);
  amp.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noise(dur, gain, filterFreq, when = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const t0 = ac.currentTime + when;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq || 1200;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain || 0.1, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  plant() { tone(420, 0.12, 'triangle', 0.12, 0, 620); },
  water() { noise(0.25, 0.10, 900); tone(300, 0.18, 'sine', 0.05, 0, 180); },
  till() { noise(0.12, 0.14, 500); },
  harvest() { tone(660, 0.1, 'triangle', 0.12); tone(880, 0.14, 'triangle', 0.12, 0.08); tone(1320, 0.2, 'sine', 0.08, 0.16); },
  coin() { tone(990, 0.08, 'square', 0.06); tone(1320, 0.16, 'square', 0.06, 0.07); },
  quest() { tone(523, 0.12, 'triangle', 0.12); tone(659, 0.12, 'triangle', 0.12, 0.1); tone(784, 0.22, 'triangle', 0.12, 0.2); },
  error() { tone(180, 0.18, 'sawtooth', 0.07, 0, 120); },
  click() { tone(700, 0.05, 'triangle', 0.07); },
  spray() { noise(0.2, 0.12, 2500); },
  levelup() { tone(523, 0.12, 'triangle', 0.12); tone(659, 0.12, 'triangle', 0.12, 0.1); tone(784, 0.12, 'triangle', 0.12, 0.2); tone(1046, 0.28, 'triangle', 0.12, 0.3); },
  rooster() { tone(880, 0.12, 'square', 0.05, 0, 1174); tone(1174, 0.1, 'square', 0.05, 0.12, 880); tone(880, 0.2, 'square', 0.05, 0.24, 660); },
  bird() { tone(2400 + Math.random() * 800, 0.09, 'sine', 0.03, 0, 3200); },
};

let birdTimer = 0;
/** Call once a frame: occasionally a bird chirps in the garden. */
export function ambient(dt) {
  if (muted) return;
  birdTimer -= dt;
  if (birdTimer <= 0) {
    birdTimer = 6 + Math.random() * 10;
    sfx.bird();
  }
}
