// Sunnybrook Hollow — staged screenshot scenes behind ?shot=cover|market|rain|harvest.
// Each scene builds a real game state (the same objects real play builds) at a
// chosen moment, so the frame is what the game genuinely looks like then, and
// the same seed always gives the same frame.
import { CROPS, cropById } from './config.js';
import { newGame, seasonOf } from './state.js';
import { refreshQuests } from './world.js';

function tillAndPlant(state, col, row, cropId, growth, moisture = 70, fed = false, pest = null) {
  const plot = state.plots[row * 8 + col];
  plot.tilled = true;
  plot.crop = cropId;
  plot.growth = growth;
  plot.moisture = moisture;
  plot.fed = fed;
  plot.pest = pest;
  plot.sparkle = growth >= 1 ? 1 : 0;
  return plot;
}

function till(state, col, row) {
  const plot = state.plots[row * 8 + col];
  plot.tilled = true;
  plot.moisture = 55;
  return plot;
}

/** The cover: a sunny summer afternoon, every bed busy, crops at all five
 *  stages, the watering can in hand, full seed and harvest bars, orders up. */
function stageCover(state) {
  state.day = 11; // Summer, day 4
  state.weather = 'sunny';
  state.forecast = 'rain';
  state.coins = 248;
  state.xp = 130;
  state.level = 3;
  state.compost = 4;
  state.spray = 5;
  state.canWater = 6;
  state.seeds = { lettuce: 6, carrot: 5, tomato: 8, chili: 4, corn: 5, strawberry: 4, potato: 6, pumpkin: 3, lavender: 4, sunflower: 3 };
  state.harvest = { tomato: 12, carrot: 8, lettuce: 9, chili: 5, strawberry: 6 };
  state.selectedTool = 'can';
  state.selectedCrop = 'tomato';
  state.wateringAnim = 2.0;
  // Row 0: a full growth gradient, seed to ready.
  tillAndPlant(state, 0, 0, 'lettuce', 0.05);
  tillAndPlant(state, 1, 0, 'carrot', 0.25);
  tillAndPlant(state, 2, 0, 'tomato', 0.5);
  tillAndPlant(state, 3, 0, 'chili', 0.75);
  tillAndPlant(state, 4, 0, 'corn', 1.0);
  tillAndPlant(state, 5, 0, 'strawberry', 1.0, 80, true);
  tillAndPlant(state, 6, 0, 'pumpkin', 0.6);
  tillAndPlant(state, 7, 0, 'sunflower', 0.85);
  // Row 1: more ripe beds + a pest to spray.
  tillAndPlant(state, 0, 1, 'tomato', 1.0);
  tillAndPlant(state, 1, 1, 'tomato', 0.9);
  tillAndPlant(state, 2, 1, 'carrot', 1.0, 65, false, 'aphid');
  tillAndPlant(state, 3, 1, 'lettuce', 0.4);
  tillAndPlant(state, 4, 1, 'corn', 0.7);
  tillAndPlant(state, 5, 1, 'potato', 0.55);
  tillAndPlant(state, 6, 1, 'lavender', 0.9);
  tillAndPlant(state, 7, 1, 'chili', 1.0);
  // Row 2: young beds + tilled empties waiting for seed.
  tillAndPlant(state, 0, 2, 'strawberry', 0.3);
  tillAndPlant(state, 1, 2, 'sunflower', 0.2);
  tillAndPlant(state, 2, 2, 'pumpkin', 0.15);
  tillAndPlant(state, 3, 2, 'lettuce', 0.65);
  till(state, 4, 2);
  till(state, 5, 2);
  tillAndPlant(state, 6, 2, 'carrot', 0.8);
  tillAndPlant(state, 7, 2, 'tomato', 0.45);
  // Row 3: mixed, one withered bed to clear.
  tillAndPlant(state, 0, 3, 'potato', 1.0);
  tillAndPlant(state, 1, 3, 'corn', 1.0, 75, true);
  tillAndPlant(state, 2, 3, 'chili', 0.35);
  tillAndPlant(state, 3, 3, 'lavender', 0.5);
  tillAndPlant(state, 4, 3, 'tomato', 1.0);
  const withered = tillAndPlant(state, 5, 3, 'lettuce', 0.5, 0);
  withered.withered = true;
  tillAndPlant(state, 6, 3, 'strawberry', 1.0);
  tillAndPlant(state, 7, 3, 'sunflower', 0.6);
  state.gardener = { x: 196 + 4 * 106 + 48, y: 92 + 0 * 92 + 61, tx: 196 + 4 * 106 + 48, ty: 92 + 61 };
  state.quests = [
    { giver: 'Mira the Baker', emoji: '👩‍🍳', crop: 'tomato', amount: 6, reward: 84, deadline: 13, done: false },
    { giver: 'Old Bram', emoji: '🧔', crop: 'potato', amount: 4, reward: 62, deadline: 12, done: false },
    { giver: 'Pip the Florist', emoji: '👩‍🌾', crop: 'lavender', amount: 3, reward: 73, deadline: 14, done: false },
  ];
  state.stats = { harvested: 47, earned: 312, planted: 52, questsDone: 2, daysPlayed: 10 };
  state.achievements = ['first-plant', 'first-harvest', 'rich-100', 'harvest-25', 'level-3', 'full-garden'];
  state.upgrades = ['can2', 'scarecrow'];
  state.log = ['Harvested 4 Tomato', 'Mira the Baker paid 84 coins!', 'Rain coming tomorrow — save your water'];
  return state;
}

/** The market: the stall open, a full harvest to sell, seeds to buy. */
function stageMarket(state) {
  stageCover(state);
  state.marketOpen = true;
  state.harvest = { tomato: 14, carrot: 10, lettuce: 12, chili: 7, strawberry: 9, corn: 6, potato: 8 };
  state.coins = 412;
  state.selectedTool = 'sickle';
  state.wateringAnim = 0;
  state.log = ['Sold the whole harvest for 96 coins!', 'Bought 5 Tomato seeds'];
  return state;
}

/** Rain: a spring storm day — free watering, pests out, scarecrow on duty. */
function stageRain(state) {
  state.day = 4; // Spring, day 4
  state.weather = 'rain';
  state.forecast = 'sunny';
  state.coins = 96;
  state.xp = 55;
  state.level = 2;
  state.compost = 2;
  state.spray = 4;
  state.canWater = 8;
  state.seeds = { lettuce: 5, carrot: 6, tomato: 4, chili: 3, corn: 2, strawberry: 3, potato: 2 };
  state.harvest = { lettuce: 6, carrot: 4 };
  state.selectedTool = 'spray';
  state.selectedCrop = 'carrot';
  tillAndPlant(state, 0, 0, 'lettuce', 1.0, 95);
  tillAndPlant(state, 1, 0, 'carrot', 0.8, 95);
  tillAndPlant(state, 2, 0, 'strawberry', 0.6, 95, false, 'slug');
  tillAndPlant(state, 3, 0, 'tomato', 0.5, 95);
  tillAndPlant(state, 4, 0, 'lettuce', 0.3, 95);
  till(state, 5, 0);
  tillAndPlant(state, 6, 0, 'carrot', 0.9, 95, false, 'aphid');
  tillAndPlant(state, 7, 0, 'chili', 0.4, 95);
  tillAndPlant(state, 0, 1, 'corn', 0.45, 95);
  tillAndPlant(state, 1, 1, 'strawberry', 0.7, 95);
  tillAndPlant(state, 2, 1, 'potato', 0.5, 95);
  tillAndPlant(state, 3, 1, 'lettuce', 0.2, 95);
  tillAndPlant(state, 4, 1, 'carrot', 1.0, 95);
  till(state, 5, 1);
  tillAndPlant(state, 6, 1, 'tomato', 0.65, 95);
  tillAndPlant(state, 7, 1, 'chili', 0.55, 95);
  tillAndPlant(state, 0, 2, 'lavender', 0.4, 95);
  tillAndPlant(state, 1, 2, 'lettuce', 0.75, 95);
  tillAndPlant(state, 2, 2, 'carrot', 0.35, 95);
  tillAndPlant(state, 3, 2, 'tomato', 0.85, 95);
  tillAndPlant(state, 0, 3, 'lettuce', 0.5, 95);
  tillAndPlant(state, 1, 3, 'carrot', 0.6, 95);
  tillAndPlant(state, 2, 3, 'tomato', 0.3, 95);
  tillAndPlant(state, 3, 3, 'lettuce', 0.7, 95);
  tillAndPlant(state, 4, 3, 'chili', 0.45, 95);
  till(state, 5, 3);
  till(state, 6, 3);
  tillAndPlant(state, 7, 3, 'carrot', 0.75, 95);
  state.gardener = { x: 196 + 2 * 106 + 48, y: 92 + 0 * 92 + 61, tx: 196 + 2 * 106 + 48, ty: 92 + 61 };
  state.quests = [
    { giver: 'Chef Sari', emoji: '👨‍🍳', crop: 'chili', amount: 3, reward: 58, deadline: 6, done: false },
    { giver: 'Mira the Baker', emoji: '👩‍🍳', crop: 'strawberry', amount: 4, reward: 71, deadline: 7, done: false },
    { giver: 'Old Bram', emoji: '🧔', crop: 'carrot', amount: 5, reward: 55, deadline: 5, done: false },
  ];
  state.stats = { harvested: 18, earned: 121, planted: 24, questsDone: 1, daysPlayed: 3 };
  state.upgrades = ['scarecrow', 'sprinkler'];
  state.log = ['Rain waters every bed for free!', 'A slug is munching the strawberries!', 'Slugs love rainy days — keep spraying'];
  return state;
}

/** Harvest: autumn evening, pumpkins ripe, a big day banner, level 3 garden. */
function stageHarvest(state) {
  state.day = 18; // Autumn, day 4
  state.weather = 'sunny';
  state.forecast = 'cloudy';
  state.coins = 536;
  state.xp = 235;
  state.level = 3;
  state.compost = 5;
  state.spray = 3;
  state.canWater = 4;
  state.seeds = { lettuce: 4, carrot: 6, tomato: 3, chili: 2, corn: 4, strawberry: 2, potato: 8, pumpkin: 5, lavender: 3, sunflower: 2 };
  state.harvest = { pumpkin: 6, potato: 12, corn: 8, carrot: 5 };
  state.selectedTool = 'sickle';
  state.selectedCrop = 'pumpkin';
  tillAndPlant(state, 0, 0, 'pumpkin', 1.0, 60, true);
  tillAndPlant(state, 1, 0, 'pumpkin', 1.0, 60);
  tillAndPlant(state, 2, 0, 'pumpkin', 0.9, 60);
  tillAndPlant(state, 3, 0, 'corn', 1.0, 70, true);
  tillAndPlant(state, 4, 0, 'potato', 1.0, 70);
  tillAndPlant(state, 5, 0, 'potato', 1.0, 70);
  tillAndPlant(state, 6, 0, 'sunflower', 1.0, 65);
  tillAndPlant(state, 7, 0, 'sunflower', 0.8, 65);
  tillAndPlant(state, 0, 1, 'pumpkin', 1.0, 55, true);
  tillAndPlant(state, 1, 1, 'carrot', 1.0, 75);
  tillAndPlant(state, 2, 1, 'potato', 0.7, 75);
  tillAndPlant(state, 3, 1, 'lavender', 1.0, 70);
  tillAndPlant(state, 4, 1, 'corn', 0.9, 70);
  tillAndPlant(state, 5, 1, 'tomato', 0.6, 70);
  tillAndPlant(state, 6, 1, 'pumpkin', 0.75, 60);
  tillAndPlant(state, 7, 1, 'lettuce', 1.0, 80);
  tillAndPlant(state, 0, 2, 'potato', 1.0, 70);
  tillAndPlant(state, 1, 2, 'pumpkin', 0.5, 60);
  tillAndPlant(state, 2, 2, 'carrot', 0.85, 75);
  tillAndPlant(state, 3, 2, 'sunflower', 1.0, 65, true);
  tillAndPlant(state, 4, 2, 'lavender', 0.9, 70);
  till(state, 5, 2);
  tillAndPlant(state, 6, 2, 'lettuce', 0.6, 80);
  tillAndPlant(state, 7, 2, 'corn', 1.0, 70);
  state.gardener = { x: 196 + 1 * 106 + 48, y: 92 + 0 * 92 + 61, tx: 196 + 1 * 106 + 48, ty: 92 + 61 };
  state.dayBanner = 'Day 18 — Autumn · Sunny';
  state.dayBannerT = 3;
  state.quests = [
    { giver: 'Mayor June', emoji: '👩‍💼', crop: 'pumpkin', amount: 4, reward: 118, deadline: 20, done: false },
    { giver: 'Mira the Baker', emoji: '👩‍🍳', crop: 'pumpkin', amount: 2, reward: 64, deadline: 19, done: false },
    { giver: 'Old Bram', emoji: '🧔', crop: 'potato', amount: 6, reward: 78, deadline: 21, done: false },
  ];
  state.stats = { harvested: 89, earned: 640, planted: 96, questsDone: 5, daysPlayed: 17 };
  state.upgrades = ['can2', 'scarecrow', 'sprinkler', 'beehive'];
  state.log = ['Harvested 2 Pumpkin — autumn pays double!', 'Mayor June wants 4 pumpkins!', 'Level 3! Pumpkins, lavender & sunflowers unlocked'];
  state.achievements = ['first-plant', 'first-harvest', 'rich-100', 'harvest-25', 'quests-3'];
  return state;
}

const SCENES = { cover: stageCover, market: stageMarket, rain: stageRain, harvest: stageHarvest };

/** Build the named scene (any other name is the cover) on a fresh seeded game. */
export function stageShot(name, seed = 20261201) {
  const state = newGame(seed);
  state.started = true;
  const stage = SCENES[name] || SCENES.cover;
  stage(state);
  refreshQuests(state);
  // Keep the hand-written quests above (refreshQuests only tops up to 3).
  return state;
}
