// Sunnybrook Hollow — input: mouse clicks and keyboard, routed through the
// hit regions the renderer records each frame (state._hits).
import { CAN_CAPACITY, CROPS, TOOLS, cropById } from './config.js';
import { buySeed, buyUpgrade, endDay, plotAt, sellAll, sellHarvest, tryCompleteQuest, useTool } from './world.js';
import { loadGame, plotRows, saveGame } from './state.js';
import { sfx, setMuted } from './audio.js';

export function hitAt(state, x, y) {
  const hits = state._hits || [];
  for (let i = hits.length - 1; i >= 0; i -= 1) {
    const h = hits[i];
    if (x >= h.x && x < h.x + h.w && y >= h.y && y < h.y + h.h) return h;
  }
  return null;
}

/** Route a click at canvas coordinates (already scaled to 1280x800). */
export function handleClick(state, x, y) {
  if (!state.started) {
    const hit = hitAt(state, x, y);
    if (hit && hit.kind === 'start') {
      state.started = true;
      sfx.rooster();
    }
    return;
  }
  // A modal open swallows every click except its own buttons.
  if (state.marketOpen || state.shopOpen || state.helpOpen) {
    const hit = hitAt(state, x, y);
    if (!hit) return;
    if (hit.kind === 'close-modal') {
      state.marketOpen = false;
      state.shopOpen = false;
      state.helpOpen = false;
      sfx.click();
    } else if (hit.kind === 'buy-seed') {
      if (buySeed(state, hit.crop)) sfx.coin(); else sfx.error();
    } else if (hit.kind === 'sell') {
      const gain = sellHarvest(state, hit.crop);
      if (gain > 0) sfx.coin(); else sfx.error();
    } else if (hit.kind === 'sell-all') {
      const gain = sellAll(state);
      if (gain > 0) sfx.coin(); else sfx.error();
    } else if (hit.kind === 'buy-upgrade') {
      if (buyUpgrade(state, hit.upgrade)) sfx.quest(); else sfx.error();
    }
    return;
  }
  const hit = hitAt(state, x, y);
  if (!hit) return;
  if (hit.kind === 'tool') {
    state.selectedTool = hit.tool;
    sfx.click();
    return;
  }
  if (hit.kind === 'seed') {
    state.selectedCrop = hit.crop;
    state.selectedTool = 'seeds';
    sfx.click();
    return;
  }
  if (hit.kind === 'sleep') {
    endDay(state);
    sfx.rooster();
    return;
  }
  if (hit.kind === 'shop') {
    state.shopOpen = true;
    sfx.click();
    return;
  }
  if (hit.kind === 'help') {
    state.helpOpen = true;
    sfx.click();
    return;
  }
  if (hit.kind === 'market') {
    state.marketOpen = true;
    sfx.click();
    return;
  }
  if (hit.kind === 'pond') {
    state.canWater = CAN_CAPACITY[state.canTier];
    sfx.water();
    return;
  }
  if (hit.kind === 'compost-bin') {
    state.selectedTool = 'compost';
    sfx.click();
    return;
  }
  if (hit.kind === 'quest') {
    if (tryCompleteQuest(state, hit.index)) sfx.quest(); else sfx.error();
    return;
  }
  if (hit.kind === 'plot') {
    const plot = plotAt(state, hit.col, hit.row);
    if (!plot) return;
    // Walk the gardener to the bed, then work it.
    const gx = hit.x + 48;
    const gy = hit.y + 61;
    state.gardener = state.gardener || { x: gx, y: gy };
    state.gardener.tx = gx;
    state.gardener.ty = gy;
    const tool = state.selectedTool;
    const before = JSON.stringify([plot.tilled, plot.crop, plot.growth, plot.moisture, plot.pest, plot.withered]);
    if (useTool(state, plot, hit.col, hit.row)) {
      state.wateringAnim = tool === 'can' ? 0.6 : 0;
      if (tool === 'seeds') sfx.plant();
      else if (tool === 'can') sfx.water();
      else if (tool === 'hoe') sfx.till();
      else if (tool === 'sickle') sfx.harvest();
      else if (tool === 'spray') sfx.spray();
      else sfx.click();
    } else if (JSON.stringify([plot.tilled, plot.crop, plot.growth, plot.moisture, plot.pest, plot.withered]) === before) {
      sfx.error();
    }
  }
}

/** Keyboard: tool hotkeys, movement, sleep, panels, mute. */
export function handleKey(state, key) {
  const k = key.toLowerCase();
  if (k === 'm') {
    state.muted = !state.muted;
    setMuted(state.muted);
    return;
  }
  if (!state.started) {
    if (k === 'enter' || k === ' ') {
      state.started = true;
      sfx.rooster();
    }
    return;
  }
  if (k === 'escape') {
    state.marketOpen = false;
    state.shopOpen = false;
    state.helpOpen = false;
    return;
  }
  if (state.marketOpen || state.shopOpen || state.helpOpen) return;
  if (k === 'n') {
    endDay(state);
    sfx.rooster();
    return;
  }
  if (k === 'u') { state.shopOpen = true; sfx.click(); return; }
  if (k === 'h') { state.helpOpen = true; sfx.click(); return; }
  const tool = TOOLS.find((t) => t.key === k);
  if (tool) { state.selectedTool = tool.id; sfx.click(); return; }
  // Movement: step the gardener one plot, or use the tool on the plot underfoot.
  const g = state.gardener;
  if (!g) return;
  const stepX = 106;
  const stepY = 92;
  if (k === 'arrowleft' || k === 'a') { g.tx = Math.max(196 + 48, (g.tx ?? g.x) - stepX); sfx.click(); }
  else if (k === 'arrowright' || k === 'd') { g.tx = Math.min(196 + 7 * 106 + 48, (g.tx ?? g.x) + stepX); sfx.click(); }
  else if (k === 'arrowup' || k === 'w') { g.ty = Math.max(92 + 61, (g.ty ?? g.y) - stepY); sfx.click(); }
  else if (k === 'arrowdown' || k === 's') { g.ty = Math.min(92 + (plotRows(state) - 1) * 92 + 61, (g.ty ?? g.y) + stepY); sfx.click(); }
  else if (k === ' ' || k === 'enter' || k === 'e') {
    const col = Math.round((g.x - 196 - 48) / 106);
    const row = Math.round((g.y - 92 - 61) / 92);
    const plot = plotAt(state, col, row);
    if (plot) useTool(state, plot, col, row);
  }
}

/** Expose a tiny debug/playtest API on window for the screenshot script. */
export function installPlaytestApi(state) {
  window.__sunnybrook = {
    state,
    click: (x, y) => handleClick(state, x, y),
    key: (k) => handleKey(state, k),
    save: () => saveGame(state),
    load: () => loadGame(),
    crops: CROPS.map((c) => c.id),
    cropName: (id) => cropById(id).name,
  };
}
