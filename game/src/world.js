// Sunnybrook Hollow — the simulation: every tool action, overnight growth,
// weather, pests, market prices, quests and achievements.
import {
  CAN_CAPACITY, COMPOST_PER_DAY, CROPS, DAYS_PER_SEASON, LEVELS, PESTS,
  PLOT_COLS, PLOT_ROWS, PLOT_ROWS_EXPANDED, QUEST_GIVERS, SEASONS, UPGRADES,
  WEATHERS, cropById, levelForXp, toolById,
} from './config.js';
import { addFloat, addLog, addXp, newPlot, plotCount, plotRows, rng, saveGame, seasonOf, startingPrices } from './state.js';
import { chance, pick } from './random.js';

export const GROWTH_STAGES = 5; // seed, sprout, growing, mature, ready

/** The state's seeded draw as a plain function, for helpers that take an rng. */
export function stateRng(state) {
  return () => rng(state);
}

/** Growth speed for a crop in this season: in-season is fast, hardy crops cope
 *  with winter, out-of-season crawls unless the greenhouse is owned. */
export function seasonFactor(state, crop) {
  const season = seasonOf(state.day);
  if (crop.seasons.includes(season)) return 1;
  if (state.upgrades.includes('greenhouse')) return 0.9;
  if (season === 'winter' && crop.hardy) return 0.7;
  return 0.35;
}

/** How much a plot grows in one day: water, food and weather all matter. */
export function dailyGrowth(state, plot) {
  if (!plot.crop || plot.withered) return 0;
  const crop = cropById(plot.crop);
  const weather = WEATHERS[state.weather];
  let rate = 1 / crop.growDays;
  rate *= seasonFactor(state, crop);
  rate *= weather.growth;
  if (state.upgrades.includes('sprinkler')) rate *= 1.05;
  if (plot.moisture >= 50) rate *= 1.35;
  else if (plot.moisture < 20) rate *= 0.4;
  if (plot.fed) rate *= 1.25;
  if (plot.pest) rate *= 0.55;
  if (seasonOf(state.day) === 'summer') rate *= 1.25;
  return rate;
}

/** Price of one fruit today, with the autumn pumpkin/potato bonus and the
 *  beehive bonus for lavender and strawberry. */
export function sellPrice(state, cropId) {
  const crop = cropById(cropId);
  let price = state.prices[cropId] ?? crop.price;
  if (seasonOf(state.day) === 'autumn' && (cropId === 'pumpkin' || cropId === 'potato')) price *= 2;
  if (state.upgrades.includes('beehive') && (cropId === 'lavender' || cropId === 'strawberry')) price = Math.round(price * 1.25);
  return Math.max(1, Math.round(price));
}

// ---- Tool actions: each returns true when it did something. ------------------

export function plotAt(state, col, row) {
  if (col < 0 || col >= PLOT_COLS || row < 0 || row >= plotRows(state)) return null;
  return state.plots[row * PLOT_COLS + col];
}

export function useTool(state, plot, col, row) {
  const tool = toolById(state.selectedTool);
  if (!plot || state.stamina < tool.stamina) return false;
  const px = plotScreenX(col);
  const py = plotScreenY(row);
  if (state.selectedTool === 'hoe') {
    if (plot.tilled) return false;
    plot.tilled = true;
    plot.moisture = 45;
    spend(state, tool, 'Tilled a bed');
    addFloat(state, px, py, 'Tilled!', '#c9a06a');
    return true;
  }
  if (state.selectedTool === 'seeds') {
    if (!plot.tilled || plot.crop || plot.withered) return false;
    const cropId = state.selectedCrop;
    const crop = cropById(cropId);
    if ((state.seeds[cropId] ?? 0) <= 0) { addLog(state, `No ${crop.name} seeds left — buy more at the market!`); return false; }
    if (state.level < crop.unlock) { addLog(state, `${crop.name} unlocks at gardener level ${crop.unlock}.`); return false; }
    state.seeds[cropId] -= 1;
    plot.crop = cropId;
    plot.growth = 0;
    plot.fed = false;
    plot.pest = null;
    state.stats.planted += 1;
    spend(state, tool, `Planted ${crop.name}`);
    addFloat(state, px, py, crop.emoji, '#ffffff');
    return true;
  }
  if (state.selectedTool === 'can') {
    if (!plot.tilled) return false;
    if (state.canWater <= 0) { addLog(state, 'The can is empty — refill at the pond (click it).'); return false; }
    state.canWater -= 1;
    plot.moisture = Math.min(100, plot.moisture + 45);
    spend(state, tool, 'Watered a bed');
    burst(state, px + 48, py + 10, 6, '#6db7ff');
    return true;
  }
  if (state.selectedTool === 'sickle') {
    if (!plot.crop || plot.growth < 1 || plot.withered) return false;
    const crop = cropById(plot.crop);
    let count = crop.yield + (plot.fed ? Math.ceil(crop.yield / 2) : 0);
    state.harvest[plot.crop] = (state.harvest[plot.crop] ?? 0) + count;
    state.stats.harvested += count;
    addXp(state, 4 + count);
    spend(state, tool, `Harvested ${count} ${crop.name}`);
    addFloat(state, px, py, `+${count} ${crop.emoji}`, '#ffd94a');
    burst(state, px + 48, py + 30, 8, crop.fruit);
    checkAchievements(state);
    resetPlotCrop(plot);
    return true;
  }
  if (state.selectedTool === 'shovel') {
    if (plot.withered) {
      resetPlotCrop(plot);
      plot.withered = false;
      spend(state, tool, 'Cleared the withered crop');
      return true;
    }
    if (plot.tilled && !plot.crop) {
      // Un-till an empty bed back to grass.
      plot.tilled = false;
      plot.moisture = 30;
      spend(state, tool, 'Cleared the bed');
      return true;
    }
    return false;
  }
  if (state.selectedTool === 'spray') {
    if (!plot.pest) return false;
    if (state.spray <= 0) { addLog(state, 'Out of bug spray — buy more at the market!'); return false; }
    state.spray -= 1;
    plot.pest = null;
    spend(state, tool, 'Sprayed the pests away');
    addFloat(state, px, py, 'Pests gone!', '#9be15d');
    return true;
  }
  if (state.selectedTool === 'compost') {
    if (!plot.tilled || !plot.crop || plot.fed) return false;
    if (state.compost <= 0) { addLog(state, 'No compost yet — the bin brews 1 a day.'); return false; }
    state.compost -= 1;
    plot.fed = true;
    spend(state, tool, 'Fed the bed with compost');
    addFloat(state, px, py, '+50% yield', '#b18cff');
    return true;
  }
  return false;
}

function resetPlotCrop(plot) {
  plot.crop = null;
  plot.growth = 0;
  plot.fed = false;
  plot.pest = null;
  plot.sparkle = 0;
}

function spend(state, tool, message) {
  state.stamina -= tool.stamina;
  addXp(state, 1);
  if (message) addLog(state, message);
}

export function burst(state, x, y, n, color) {
  for (let i = 0; i < n; i += 1) {
    state.particles.push({
      x, y,
      vx: (rng(state) - 0.5) * 120,
      vy: -40 - rng(state) * 90,
      t: 0, life: 0.5 + rng(state) * 0.4,
      color, size: 2 + rng(state) * 3,
    });
  }
}

// ---- Plot screen position (shared with the renderer). ------------------------
import { GARDEN_X, GARDEN_Y, PLOT_GAP, PLOT_H, PLOT_W } from './config.js';
export function plotScreenX(col) { return GARDEN_X + col * (PLOT_W + PLOT_GAP); }
export function plotScreenY(row) { return GARDEN_Y + row * (PLOT_H + PLOT_GAP); }

// ---- The day ends: grow everything, roll weather, pay the market. ------------
export function endDay(state) {
  state.stats.daysPlayed += 1;
  // Overnight growth.
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered) continue;
    plot.growth = Math.min(1, plot.growth + dailyGrowth(state, plot));
    plot.moisture = Math.max(0, plot.moisture - WEATHERS[state.weather].dry);
    if (plot.moisture <= 0 && rng(state) < 0.12) {
      plot.withered = true;
      addLog(state, `A ${cropById(plot.crop).name} withered in the dry soil!`);
    }
    if (plot.growth >= 1) plot.sparkle = 1;
  }
  // Storm damage.
  if (state.weather === 'storm') {
    for (const plot of state.plots) {
      if (plot.crop && !plot.withered && rng(state) < 0.08) {
        plot.withered = true;
        addLog(state, 'Lightning scorched a crop!');
      }
    }
  }
  // Sprinkler waters the middle beds.
  if (state.upgrades.includes('sprinkler')) {
    for (let r = 0; r < plotRows(state); r += 1) {
      for (let c = 2; c <= 5; c += 1) {
        const plot = plotAt(state, c, r);
        if (plot && plot.tilled) plot.moisture = Math.min(100, plot.moisture + 30);
      }
    }
  }
  // Compost brews, pests arrive.
  state.compost = Math.min(9, state.compost + COMPOST_PER_DAY);
  spawnPests(state);
  // New day, new weather, new prices, new quests.
  state.day = (state.day % 28) + 1;
  state.weather = state.forecast;
  state.forecast = rollWeather(state);
  driftPrices(state);
  state.stamina = 100;
  state.canWater = CAN_CAPACITY[state.canTier];
  refreshQuests(state);
  const season = SEASONS.find((s) => s.id === seasonOf(state.day));
  state.dayBanner = `Day ${state.day} — ${season.name} · ${WEATHERS[state.weather].name}`;
  state.dayBannerT = 3;
  state.questFlash = 2;
  checkAchievements(state);
  saveIfPossible(state);
}

function saveIfPossible(state) {
  try { saveGame(state); } catch { /* saving is best-effort */ }
}

function rollWeather(state) {
  const season = seasonOf(state.day);
  const table = season === 'spring'
    ? ['sunny', 'cloudy', 'rain', 'rain', 'cloudy', 'sunny', 'storm']
    : season === 'summer'
      ? ['sunny', 'sunny', 'sunny', 'heatwave', 'cloudy', 'sunny', 'storm']
      : season === 'autumn'
        ? ['cloudy', 'rain', 'sunny', 'cloudy', 'storm', 'rain', 'sunny']
        : ['cloudy', 'sunny', 'cloudy', 'rain', 'sunny', 'cloudy', 'cloudy'];
  return pick(stateRng(state), table);
}

function driftPrices(state) {
  for (const crop of CROPS) {
    const drift = 0.85 + rng(state) * 0.35;
    state.prices[crop.id] = Math.max(2, Math.round(crop.price * drift));
  }
}

function spawnPests(state) {
  const pestKinds = Object.keys(PESTS);
  for (const plot of state.plots) {
    if (!plot.crop || plot.withered || plot.pest) continue;
    const p = state.weather === 'rain' ? 0.10 : 0.07;
    if (rng(state) < p) {
      let kind = pick(stateRng(state), pestKinds);
      if (kind === 'crow' && state.upgrades.includes('scarecrow') && rng(state) < 0.8) continue;
      plot.pest = kind;
    }
  }
}

// ---- Quests: three villager orders at a time, each with a deadline. ---------
export function refreshQuests(state) {
  // Drop expired quests, keep unfinished ones.
  state.quests = state.quests.filter((q) => q.deadline >= state.day && !q.done);
  while (state.quests.length < 3) {
    const giver = pick(stateRng(state), QUEST_GIVERS);
    const cropId = pick(stateRng(state), giver.wants);
    const crop = cropById(cropId);
    const amount = 2 + Math.floor(rng(state) * 4);
    state.quests.push({
      giver: giver.name, emoji: giver.emoji, crop: cropId,
      amount, reward: amount * crop.price + 15 + state.day,
      deadline: Math.min(28, state.day + 2 + Math.floor(rng(state) * 3)),
      done: false,
    });
  }
}

export function tryCompleteQuest(state, index) {
  const quest = state.quests[index];
  if (!quest || quest.done) return false;
  if ((state.harvest[quest.crop] ?? 0) < quest.amount) return false;
  state.harvest[quest.crop] -= quest.amount;
  state.coins += quest.reward;
  state.stats.earned += quest.reward;
  state.stats.questsDone += 1;
  addXp(state, 15);
  quest.done = true;
  addLog(state, `${quest.giver} paid ${quest.reward} coins for ${quest.amount} ${cropById(quest.crop).name}!`);
  state.questFlash = 2;
  checkAchievements(state);
  return true;
}

// ---- Market: buy seeds and supplies, sell the harvest. ----------------------
export function buySeed(state, cropId, count = 1) {
  const crop = cropById(cropId);
  const cost = crop.seedCost * count;
  if (state.coins < cost) return false;
  if (state.level < crop.unlock) return false;
  state.coins -= cost;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + count;
  return true;
}

export function buyUpgrade(state, upgradeId) {
  if (state.upgrades.includes(upgradeId)) return false;
  const upgrade = UPGRADES.find((u) => u.id === upgradeId);
  if (!upgrade || state.coins < upgrade.cost) return false;
  state.coins -= upgrade.cost;
  state.upgrades.push(upgradeId);
  if (upgradeId === 'can2') { state.canTier = 1; state.canWater = CAN_CAPACITY[1]; }
  if (upgradeId === 'can3') { state.canTier = 2; state.canWater = CAN_CAPACITY[2]; }
  if (upgradeId === 'plots') {
    const extra = PLOT_COLS * (PLOT_ROWS_EXPANDED - PLOT_ROWS);
    for (let i = 0; i < extra; i += 1) state.plots.push(newPlot());
  }
  addLog(state, `Bought ${upgrade.name} for ${upgrade.cost} coins!`);
  addXp(state, 10);
  checkAchievements(state);
  return true;
}

export function sellHarvest(state, cropId, count = Infinity) {
  const have = state.harvest[cropId] ?? 0;
  if (have <= 0) return 0;
  const sell = Math.min(have, count);
  const gain = sell * sellPrice(state, cropId);
  state.harvest[cropId] = have - sell;
  state.coins += gain;
  state.stats.earned += gain;
  addXp(state, sell);
  checkAchievements(state);
  return gain;
}

export function sellAll(state) {
  let gain = 0;
  for (const cropId of Object.keys(state.harvest)) gain += sellHarvest(state, cropId);
  if (gain > 0) addLog(state, `Sold the whole harvest for ${gain} coins!`);
  return gain;
}

// ---- Achievements: small milestones that pay a coin bonus. ------------------
const ACHIEVEMENTS = [
  { id: 'first-plant',  test: (s) => s.stats.planted >= 1,   bonus: 10, text: 'First seed planted!' },
  { id: 'first-harvest', test: (s) => s.stats.harvested >= 1, bonus: 15, text: 'First harvest!' },
  { id: 'rich-100',     test: (s) => s.coins >= 100,          bonus: 20, text: '100 coins in the purse!' },
  { id: 'harvest-25',   test: (s) => s.stats.harvested >= 25, bonus: 30, text: '25 crops harvested!' },
  { id: 'quests-3',     test: (s) => s.stats.questsDone >= 3, bonus: 40, text: '3 villagers helped!' },
  { id: 'full-garden',  test: (s) => s.plots.filter((p) => p.tilled).length >= 32, bonus: 50, text: 'Every bed tilled!' },
  { id: 'level-3',      test: (s) => s.level >= 3,            bonus: 50, text: 'Master Gardener level 3!' },
];

export function checkAchievements(state) {
  state.level = levelForXp(state.xp);
  for (const ach of ACHIEVEMENTS) {
    if (!state.achievements.includes(ach.id) && ach.test(state)) {
      state.achievements.push(ach.id);
      state.coins += ach.bonus;
      addLog(state, `🏆 ${ach.text} +${ach.bonus} coins`);
    }
  }
}

// ---- Level-up helper used by the renderer. -----------------------------------
export function xpForLevel(level) {
  return LEVELS[level - 1] ?? LEVELS[LEVELS.length - 1];
}

export function xpProgress(state) {
  const level = state.level;
  const base = LEVELS[level - 1] ?? 0;
  const next = LEVELS[level] ?? LEVELS[LEVELS.length - 1] + 300;
  return { level, base, next, pct: Math.min(1, (state.xp - base) / (next - base)) };
}
