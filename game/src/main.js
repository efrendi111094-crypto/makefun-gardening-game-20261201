// Sunnybrook Hollow — boot and game loop: one requestAnimationFrame drives the
// garden, the gardener's walk, particles, floating text and the day banner.
// ?shot=<scene> stages a screenshot scene instead of starting a fresh game;
// ?seed=<n> picks the world's seed (the default is the bounty date).
import { CANVAS_H, CANVAS_W } from './config.js';
import { loadGame, newGame, saveGame } from './state.js';
import { endDay, refreshQuests } from './world.js';
import { render } from './render.js';
import { handleClick, handleKey, installPlaytestApi } from './input.js';
import { stageShot } from './shots.js';
import { ambient, setMuted, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const seed = Number(params.get('seed') || 20261201) || 20261201;

let state;
if (shotName) {
  state = stageShot(shotName, seed);
} else {
  state = loadGame() || newGame(seed);
  state.started = false; // the title screen shows until the gardener clicks in
  if (state.day === undefined) state = newGame(seed);
  // A fresh garden always opens with three villager orders waiting.
  if (!Array.isArray(state.quests) || state.quests.length === 0) refreshQuests(state);
}
// The gardener stands on the first bed, ready to work.
if (!state.gardener) state.gardener = { x: 196 + 48, y: 92 + 61, tx: 196 + 48, ty: 92 + 61 };
if (state.gardener.tx === undefined) { state.gardener.tx = state.gardener.x; state.gardener.ty = state.gardener.y; }
if (state.wateringAnim === undefined) state.wateringAnim = 0;
state.dayBannerT = state.dayBannerT || 0;
setMuted(!!state.muted);
installPlaytestApi(state);

let last = performance.now();
let time = 0;
let frames = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  time += dt;
  frames += 1;
  // The gardener walks toward the clicked bed.
  const g = state.gardener;
  if (g) {
    const dx = (g.tx ?? g.x) - g.x;
    const dy = (g.ty ?? g.y) - g.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 2) {
      const step = Math.min(dist, 420 * dt);
      g.x += (dx / dist) * step;
      g.y += (dy / dist) * step;
    }
  }
  // Particles, floating text and the day banner age out.
  for (const p of state.particles) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt; }
  state.particles = state.particles.filter((p) => p.t < p.life);
  for (const f of state.floats) f.t += dt;
  state.floats = state.floats.filter((f) => f.t < 1.2);
  if (state.wateringAnim > 0) state.wateringAnim -= dt;
  if (state.dayBannerT > 0) state.dayBannerT -= dt;
  if (state.questFlash > 0) state.questFlash -= dt;
  // Out of stamina, the day ends by itself.
  if (state.started && !shotName && state.stamina <= 0 && !state.marketOpen && !state.shopOpen && !state.helpOpen) {
    endDay(state);
    sfx.rooster();
  }
  ambient(dt);
  render(ctx, state, time);
  if (frames === 5 && shotName) window.__shotReady = true;
  requestAnimationFrame(frame);
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * CANVAS_W,
    y: ((event.clientY - rect.top) / rect.height) * CANVAS_H,
  };
}

canvas.addEventListener('pointerdown', (event) => {
  const p = canvasPoint(event);
  handleClick(state, p.x, p.y);
});

window.addEventListener('keydown', (event) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
  handleKey(state, event.key);
});

// Keep the save fresh: a nap in the garden is never lost.
window.addEventListener('beforeunload', () => saveGame(state));

requestAnimationFrame(frame);
