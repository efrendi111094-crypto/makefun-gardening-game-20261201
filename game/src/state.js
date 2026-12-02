// Sunnybrook Hollow — the game state: one object holds the whole garden.
// Plots carry soil, a crop and its growth; the gardener carries coins, seeds,
// harvest, tools and stamina; the calendar carries the season and the weather.
import {
  CAN_CAPACITY, CROPS, PLOT_COLS, PLOT_ROWS, START_COINS, START_STAMINA,
} from './config.js';
import { mulberry32 } from './random.js';

export const SAVE_KEY = 'sunnybrook-hollow-save-v1';

/** A fresh plot: untilled grass, dry soil, nothing planted. */
export function newPlot() {
  return { tilled: false, crop: null, growth: 0, moisture: 30, fed: false, pest: null, withered: false, sparkle: 0 };
}

/** A fresh game: 32 plots, a starter purse, starter seeds, day 1 of spring. */
export function newGame(seed = 20261201) {
  const plots = [];
  for (let i = 0; i < PLOT_COLS * PLOT_ROWS; i += 1) plots.push(newPlot());
  return {
    seed,
    rngState: seed,
    day: 1,                 // 1..28, the day of the year
    coins: START_COINS,
    stamina: START_STAMINA,
    xp: 0,
    level: 1,
    canWater: CAN_CAPACITY[0],
    canTier: 0,
    compost: 1,
    spray: 3,
    plots,
    seeds: { lettuce: 4, carrot: 4, tomato: 3, chili: 2 },
    harvest: {},
    selectedCrop: 'tomato',
    selectedTool: 'hoe',
    weather: 'sunny',
    forecast: 'cloudy',
    prices: startingPrices(),
    quests: [],
    log: ['Welcome to Sunnybrook Hollow! Till a plot, plant a seed, water it.'],
    stats: { harvested: 0, earned: 0, planted: 0, questsDone: 0, daysPlayed: 0 },
    achievements: [],
    upgrades: [],
    marketOpen: false,
    shopOpen: false,
    helpOpen: false,
    questFlash: 0,
    dayBanner: '',
    dayBannerT: 0,
    muted: false,
    started: false,         // false while the title screen shows
    over: false,
    paused: false,
    particles: [],
    floats: [],
  };
}

/** Market prices start at each crop's base price; they drift a little each day. */
export function startingPrices() {
  const prices = {};
  for (const crop of CROPS) prices[crop.id] = crop.price;
  return prices;
}

export function seasonOf(day) {
  if (day <= 7) return 'spring';
  if (day <= 14) return 'summer';
  if (day <= 21) return 'autumn';
  return 'winter';
}

export function dayOfSeason(day) {
  return ((day - 1) % 7) + 1;
}

/** Total plots available right now (the New Field upgrade adds a fifth row). */
export function plotRows(state) {
  return state.upgrades.includes('plots') ? 5 : 4;
}

export function plotCount(state) {
  return PLOT_COLS * plotRows(state);
}

/** The seeded rng for this game, advanced so calls stay deterministic. */
export function rng(state) {
  const next = mulberry32(state.rngState);
  const value = next();
  state.rngState = (state.rngState * 1664525 + 1013904223) >>> 0;
  return value;
}

export function addLog(state, text) {
  state.log.unshift(text);
  if (state.log.length > 6) state.log.length = 6;
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color: color || '#ffffff', t: 0 });
}

export function addXp(state, amount) {
  state.xp += amount;
}

export function saveGame(state) {
  try {
    const copy = { ...state, particles: [], floats: [], log: state.log.slice(0, 3) };
    localStorage.setItem(SAVE_KEY, JSON.stringify(copy));
    return true;
  } catch {
    return false;
  }
}

export function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const state = JSON.parse(raw);
    if (!state || !Array.isArray(state.plots)) return null;
    state.particles = [];
    state.floats = [];
    state.marketOpen = false;
    state.shopOpen = false;
    state.helpOpen = false;
    state.started = true;
    return state;
  } catch {
    return null;
  }
}
