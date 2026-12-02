// Sunnybrook Hollow — game data: crops, seasons, weather, tools, shop, quests.
// Everything the garden grows, sells and asks for lives here, so the rules can
// be read in one place and tuned without touching the simulation or the renderer.

export const CANVAS_W = 1280;
export const CANVAS_H = 800;

// ---- Seasons: 4 seasons, 7 days each, a 28-day year. -------------------------
export const SEASONS = [
  { id: 'spring', name: 'Spring', day: 1, color: '#7ec850', sky: '#bfe8ff', grass: '#79c94f', grassDark: '#5da83c', bonus: 'Rain waters beds free' },
  { id: 'summer', name: 'Summer', day: 8, color: '#f2b705', sky: '#aee3ff', grass: '#6fbf3f', grassDark: '#54a02e', bonus: 'Crops grow +25% faster' },
  { id: 'autumn', name: 'Autumn', day: 15, color: '#e07b39', sky: '#ffd9a0', grass: '#a8b545', grassDark: '#8a9a33', bonus: 'Pumpkins & potatoes pay double' },
  { id: 'winter', name: 'Winter', day: 22, color: '#7fb2d9', sky: '#dfeefc', grass: '#b9c9a8', grassDark: '#9db08a', bonus: 'Only hardy crops grow' },
];
export const DAYS_PER_SEASON = 7;
export const YEAR_DAYS = 28;

// ---- Weather: rolled each morning, with tomorrow's forecast shown. -----------
export const WEATHERS = {
  sunny:    { name: 'Sunny',    icon: '☀', dry: 14, growth: 1.0, desc: 'Clear skies — water before noon' },
  cloudy:   { name: 'Cloudy',   icon: '☁', dry: 8,  growth: 0.9, desc: 'Soft light, soil stays damp' },
  rain:     { name: 'Rain',     icon: '🌧', dry: -30, growth: 1.1, desc: 'Free watering for every bed!' },
  storm:    { name: 'Storm',    icon: '⛈', dry: -20, growth: 0.8, desc: 'Lightning may scorch a crop' },
  heatwave: { name: 'Heatwave', icon: '🔥', dry: 26, growth: 1.15, desc: 'Soil dries twice as fast' },
};

// ---- Crops: 10 of them, each with its own schedule and season. --------------
// growDays = days from seed to ready at growth 1.0. yield = fruit per harvest.
// unlock = gardener level needed. seasons = where it thrives (else grows slow).
export const CROPS = [
  { id: 'lettuce',    name: 'Lettuce',    emoji: '🥬', growDays: 2, yield: 3, price: 4,  seedCost: 2,  unlock: 1, seasons: ['spring', 'autumn'], color: '#7bc043', fruit: '#8fd14f', hardy: false, blurb: 'Fast & leafy' },
  { id: 'carrot',     name: 'Carrot',     emoji: '🥕', growDays: 3, yield: 2, price: 7,  seedCost: 3,  unlock: 1, seasons: ['spring', 'autumn', 'winter'], color: '#e07830', fruit: '#f08a24', hardy: true,  blurb: 'Sweet winter root' },
  { id: 'tomato',     name: 'Tomato',     emoji: '🍅', growDays: 4, yield: 4, price: 9,  seedCost: 5,  unlock: 1, seasons: ['summer'], color: '#d63c2f', fruit: '#e8442e', hardy: false, blurb: 'Summer classic' },
  { id: 'chili',      name: 'Chili',      emoji: '🌶️', growDays: 4, yield: 3, price: 11, seedCost: 6,  unlock: 1, seasons: ['summer'], color: '#c22e1f', fruit: '#d9381e', hardy: false, blurb: 'Hot & pricey' },
  { id: 'corn',       name: 'Corn',       emoji: '🌽', growDays: 5, yield: 3, price: 12, seedCost: 7,  unlock: 2, seasons: ['summer'], color: '#f2c230', fruit: '#ffd94a', hardy: false, blurb: 'Tall golden stalks' },
  { id: 'strawberry', name: 'Strawberry', emoji: '🍓', growDays: 5, yield: 4, price: 14, seedCost: 9,  unlock: 2, seasons: ['spring', 'summer'], color: '#e83e6b', fruit: '#ff4d6d', hardy: false, blurb: 'Sweet spring berries' },
  { id: 'potato',     name: 'Potato',     emoji: '🥔', growDays: 4, yield: 4, price: 8,  seedCost: 4,  unlock: 2, seasons: ['autumn', 'winter'], color: '#b08954', fruit: '#c9a06a', hardy: true,  blurb: 'Fills the pantry' },
  { id: 'pumpkin',    name: 'Pumpkin',    emoji: '🎃', growDays: 6, yield: 2, price: 22, seedCost: 10, unlock: 3, seasons: ['autumn'], color: '#e07b1f', fruit: '#ff8c1a', hardy: false, blurb: 'Autumn jackpot' },
  { id: 'lavender',   name: 'Lavender',   emoji: '💜', growDays: 5, yield: 3, price: 16, seedCost: 8,  unlock: 3, seasons: ['spring', 'summer', 'autumn'], color: '#9b7ede', fruit: '#b18cff', hardy: false, blurb: 'Bees love it' },
  { id: 'sunflower',  name: 'Sunflower',  emoji: '🌻', growDays: 6, yield: 2, price: 18, seedCost: 9,  unlock: 3, seasons: ['summer'], color: '#f2b705', fruit: '#ffcf3d', hardy: false, blurb: 'Giant & sunny' },
];
export const cropById = (id) => CROPS.find((c) => c.id === id);

// ---- Tools: 7 of them, hotkeys 1-7. -----------------------------------------
export const TOOLS = [
  { id: 'hoe',       name: 'Hoe',          key: '1', stamina: 2,  desc: 'Till a grass plot into a bed' },
  { id: 'seeds',     name: 'Seeds',        key: '2', stamina: 1,  desc: 'Plant the selected seed' },
  { id: 'can',       name: 'Watering Can', key: '3', stamina: 2,  desc: 'Water a bed (refill at the pond)' },
  { id: 'sickle',    name: 'Sickle',       key: '4', stamina: 2,  desc: 'Harvest a ripe crop' },
  { id: 'shovel',    name: 'Shovel',       key: '5', stamina: 2,  desc: 'Clear a withered crop' },
  { id: 'spray',     name: 'Bug Spray',    key: '6', stamina: 1,  desc: 'Chase pests off a crop' },
  { id: 'compost',   name: 'Compost',      key: '7', stamina: 1,  desc: 'Feed a bed: +50% yield' },
];
export const toolById = (id) => TOOLS.find((t) => t.id === id);

// ---- Shop upgrades: bought once, they change how tools behave. --------------
export const UPGRADES = [
  { id: 'can2',       name: 'Copper Can',    cost: 60,  desc: 'Watering can holds 16 splashes (was 8)' },
  { id: 'can3',       name: 'Golden Can',    cost: 180, desc: 'Watering can holds 30 splashes' },
  { id: 'sprinkler',  name: 'Sprinkler',     cost: 150, desc: 'Every morning, the middle beds are watered' },
  { id: 'scarecrow',  name: 'Scarecrow',     cost: 90,  desc: 'Crows stay away from the garden' },
  { id: 'plots',      name: 'New Field',     cost: 120, desc: 'Unlock 8 more plots (40 beds total)' },
  { id: 'beehive',    name: 'Beehive',       cost: 140, desc: 'Bees: lavender & strawberry pay +25%' },
  { id: 'greenhouse', name: 'Greenhouse',    cost: 300, desc: 'Out-of-season crops grow at full speed' },
];

// ---- Pests: what eats the garden, and how to stop it. -----------------------
export const PESTS = {
  aphid: { name: 'Aphids',   emoji: '🐜', damage: 0.25, desc: 'Sap the leaves — spray them off' },
  slug:  { name: 'Slugs',    emoji: '🐌', damage: 0.35, desc: 'Munch seedlings at night' },
  crow:  { name: 'Crow',     emoji: '🐦', damage: 0.5,  desc: 'Steals ripe fruit — scarecrow helps' },
};

// ---- Villager quests: orders with a deadline and a coin reward. -------------
export const QUEST_GIVERS = [
  { name: 'Mira the Baker',   emoji: '👩‍🍳', wants: ['tomato', 'strawberry', 'pumpkin'] },
  { name: 'Old Bram',         emoji: '🧔',   wants: ['potato', 'carrot', 'corn'] },
  { name: 'Pip the Florist',  emoji: '👩‍🌾', wants: ['lavender', 'sunflower', 'lettuce'] },
  { name: 'Chef Sari',        emoji: '👨‍🍳', wants: ['chili', 'tomato', 'lettuce'] },
  { name: 'Mayor June',       emoji: '👩‍💼', wants: ['pumpkin', 'corn', 'sunflower'] },
];

// ---- Level ladder: XP to reach each gardener level. --------------------------
export const LEVELS = [0, 40, 110, 220, 380, 600, 900];
export const levelForXp = (xp) => {
  let level = 1;
  for (let i = 0; i < LEVELS.length; i += 1) if (xp >= LEVELS[i]) level = i + 1;
  return level;
};

// ---- Garden layout: 8 x 4 plots, expandable to 8 x 5. -----------------------
export const PLOT_COLS = 8;
export const PLOT_ROWS = 4;
export const PLOT_ROWS_EXPANDED = 5;
export const PLOT_W = 96;
export const PLOT_H = 82;
export const PLOT_GAP = 10;
export const GARDEN_X = 196;
export const GARDEN_Y = 92;

export const START_COINS = 40;
export const START_STAMINA = 100;
export const CAN_CAPACITY = [8, 16, 30]; // by can upgrade tier
export const COMPOST_PER_DAY = 1;
export const SELL_FEE = 0; // the market stall takes no cut — fair trade in Sunnybrook
