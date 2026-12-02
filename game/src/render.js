// Sunnybrook Hollow — the renderer: every pixel on the canvas is drawn here.
// One canvas, no images, no fonts from the network: crops, the gardener, the
// weather and the whole interface are vector shapes and system text, so the
// game looks the same offline as it does in a screenshot.
import {
  CANVAS_H, CANVAS_W, CROPS, DAYS_PER_SEASON, GARDEN_X, GARDEN_Y, LEVELS,
  PESTS, PLOT_COLS, PLOT_GAP, PLOT_H, PLOT_W, SEASONS, TOOLS, UPGRADES,
  WEATHERS, cropById, toolById,
} from './config.js';
import { plotScreenX, plotScreenY, sellPrice, xpProgress } from './world.js';
import { dayOfSeason, plotRows, seasonOf } from './state.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// ---- small drawing helpers ---------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function leaf(ctx, x, y, angle, len, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- crops: five growth stages, recognisable at every one --------------------
export function drawCrop(ctx, crop, growth, x, y, s, time) {
  const cx = x + s / 2;
  const stage = growth >= 1 ? 4 : growth >= 0.66 ? 3 : growth >= 0.33 ? 2 : growth > 0 ? 1 : 0;
  const soilY = y + s - 6;
  ctx.strokeStyle = '#3f7a26';
  ctx.lineWidth = Math.max(2, s * 0.05);
  if (stage === 0) {
    // Seeds: three dots in the soil.
    ctx.fillStyle = '#e8d8a8';
    for (const dx of [-s * 0.18, 0, s * 0.18]) {
      ctx.beginPath(); ctx.arc(cx + dx, soilY - 3, Math.max(2, s * 0.05), 0, Math.PI * 2); ctx.fill();
    }
    return;
  }
  if (stage === 1) {
    // Sprout: two small leaves.
    leaf(ctx, cx, soilY - 2, -0.7, s * 0.32, '#7bc043');
    leaf(ctx, cx, soilY - 2, -Math.PI + 0.7, s * 0.32, '#8fd14f');
    return;
  }
  const h = s * (stage === 2 ? 0.42 : stage === 3 ? 0.62 : 0.72);
  // Stem.
  ctx.beginPath();
  ctx.moveTo(cx, soilY);
  ctx.quadraticCurveTo(cx + s * 0.04, soilY - h * 0.6, cx, soilY - h);
  ctx.stroke();
  // Leaves along the stem.
  leaf(ctx, cx, soilY - h * 0.45, -0.8, s * 0.34, '#5da83c');
  leaf(ctx, cx, soilY - h * 0.6, -Math.PI + 0.8, s * 0.34, '#6fbf3f');
  if (stage === 2) return;
  leaf(ctx, cx, soilY - h * 0.8, -0.5, s * 0.3, '#79c94f');
  // Fruit: each crop shows its own shape and colour when mature or ready.
  const fruits = stage === 4 ? 3 : 2;
  const fy = soilY - h * (stage === 4 ? 0.85 : 0.7);
  drawFruit(ctx, crop, cx, fy, s, fruits);
  if (stage === 4) {
    // Ready: golden sparkle that pulses.
    const tw = 0.6 + 0.4 * Math.sin(time * 4 + cx);
    ctx.fillStyle = `rgba(255, 217, 74, ${tw})`;
    for (const [dx, dy] of [[-s * 0.3, -s * 0.42], [s * 0.28, -s * 0.5], [0, -s * 0.62]]) {
      drawStar(ctx, cx + dx, soilY + dy, s * 0.09, tw);
    }
  }
}

function drawStar(ctx, x, y, r, alpha) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.4;
    ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFruit(ctx, crop, cx, fy, s, count) {
  const r = s * 0.11;
  ctx.fillStyle = crop.fruit;
  const spots = count === 3 ? [-s * 0.22, 0, s * 0.22] : [-s * 0.14, s * 0.14];
  for (const dx of spots) {
    const x = cx + dx;
    const y = fy + (dx === 0 ? -s * 0.06 : s * 0.05);
    if (crop.id === 'corn') {
      ctx.save(); ctx.translate(x, y); ctx.rotate(dx > 0 ? 0.15 : -0.15);
      rr(ctx, -r * 0.7, -r * 1.6, r * 1.4, r * 3.2, r * 0.7); ctx.fill(); ctx.restore();
    } else if (crop.id === 'pumpkin') {
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * 1.2, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c25e10'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
    } else if (crop.id === 'sunflower') {
      ctx.fillStyle = '#ffcf3d';
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1, r * 0.55, r * 0.3, a, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#6b4a1f';
      ctx.beginPath(); ctx.arc(x, y, r * 0.8, 0, Math.PI * 2); ctx.fill();
    } else if (crop.id === 'lavender') {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath(); ctx.arc(x, y - i * r * 0.55, r * 0.55, 0, Math.PI * 2); ctx.fill();
      }
    } else if (crop.id === 'carrot' || crop.id === 'potato') {
      ctx.beginPath(); ctx.ellipse(x, y, r * 0.9, r * 0.75, 0, 0, Math.PI * 2); ctx.fill();
    } else {
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fill();
    }
  }
}

// ---- the gardener ------------------------------------------------------------
// Drawn at 1.5x, standing at the front edge of the bed so the gardener is
// always visible in front of the crop, with a soft ring underfoot.
export function drawGardener(ctx, x, y, tool, time, watering) {
  const s = 1.5;
  // Ground ring.
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.ellipse(x, y + 14 * s, 20 * s, 7 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  ctx.beginPath(); ctx.ellipse(x, y + 14 * s, 16 * s, 5 * s, 0, 0, Math.PI * 2); ctx.fill();
  const bob = Math.sin(time * 2) * 1.5;
  const X = (dx) => x + dx * s;
  const Y = (dy) => y + dy * s + bob;
  // Body: overalls and shirt.
  ctx.fillStyle = '#3f6fb5';
  rr(ctx, X(-9), Y(-8), 18 * s, 20 * s, 6 * s); ctx.fill();
  ctx.fillStyle = '#e2574c';
  rr(ctx, X(-9), Y(-8), 18 * s, 8 * s, 4 * s); ctx.fill();
  // Head + straw hat.
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(X(0), Y(-16), 9 * s, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f2c230';
  ctx.beginPath(); ctx.ellipse(X(0), Y(-21), 14 * s, 4 * s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(X(0), Y(-22), 8 * s, Math.PI, 0); ctx.fill();
  // The tool in hand.
  if (tool === 'can') {
    ctx.fillStyle = '#5b8dd9';
    rr(ctx, X(8), Y(-6), 12 * s, 9 * s, 3 * s); ctx.fill();
    ctx.strokeStyle = '#3f6fb5'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(X(20), Y(-4)); ctx.lineTo(X(28), Y(0)); ctx.stroke();
    if (watering) {
      ctx.fillStyle = 'rgba(109,183,255,0.9)';
      for (let i = 0; i < 6; i += 1) {
        const dy = ((time * 160 + i * 14) % 44);
        ctx.beginPath(); ctx.arc(X(30) + i * 4, Y(2) + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (tool === 'hoe' || tool === 'shovel' || tool === 'sickle') {
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(X(10), Y(0)); ctx.lineTo(X(22), Y(-16)); ctx.stroke();
    ctx.fillStyle = tool === 'sickle' ? '#c8ccd4' : '#9aa0aa';
    ctx.beginPath(); ctx.arc(X(23), Y(-17), 4 * s, 0, Math.PI * 2); ctx.fill();
  } else if (tool === 'spray') {
    ctx.fillStyle = '#7bc043';
    rr(ctx, X(8), Y(-10), 8 * s, 12 * s, 3 * s); ctx.fill();
    if (watering) {
      ctx.fillStyle = 'rgba(155,225,93,0.8)';
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath(); ctx.arc(X(20) + i * 5, Y(-8) + i * 3, 2, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (tool === 'compost') {
    ctx.fillStyle = '#8a5a2b';
    rr(ctx, X(8), Y(-4), 12 * s, 9 * s, 2 * s); ctx.fill();
    ctx.fillStyle = '#5da83c';
    ctx.beginPath(); ctx.arc(X(14), Y(-6), 4 * s, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#e8d8a8';
    ctx.beginPath(); ctx.arc(X(12), Y(-4), 5 * s, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- the whole frame ---------------------------------------------------------
export function render(ctx, state, time) {
  state._hits = [];
  const season = SEASONS.find((s) => s.id === seasonOf(state.day));
  drawSky(ctx, season, state);
  if (!state.started) { renderTitle(ctx, state, time); return; }
  drawGarden(ctx, state, time, season);
  drawTopBar(ctx, state, time, season);
  drawToolBar(ctx, state);
  drawQuestPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawLog(ctx, state);
  drawParticles(ctx, state);
  drawFloats(ctx, state);
  if (state.dayBannerT > 0) drawDayBanner(ctx, state);
  if (state.marketOpen) drawMarket(ctx, state);
  if (state.shopOpen) drawShop(ctx, state);
  if (state.helpOpen) drawHelp(ctx, state);
  drawWeatherOverlay(ctx, state, time);
}

function drawSky(ctx, season, state) {
  const g = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  g.addColorStop(0, season.sky);
  g.addColorStop(0.5, '#eaf7d8');
  g.addColorStop(1, season.grass);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Sun.
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(1180, 40, 26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,217,74,0.35)';
  ctx.beginPath(); ctx.arc(1180, 40, 36, 0, Math.PI * 2); ctx.fill();
  // Soft clouds drifting.
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, s] of [[220, 34, 1], [520, 22, 0.7], [860, 44, 0.9]]) {
    ctx.beginPath(); ctx.ellipse(cx, cy, 34 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cx + 22 * s, cy + 3, 24 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Grass field behind the beds.
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 64, CANVAS_W, CANVAS_H - 64);
  ctx.fillStyle = season.grassDark;
  for (let i = 0; i < 60; i += 1) {
    const x = (i * 173) % CANVAS_W;
    const y = 90 + ((i * 97) % 640);
    ctx.fillRect(x, y, 3, 7);
  }
}

function drawGarden(ctx, state, time, season) {
  const rows = plotRows(state);
  // Fence around the garden.
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 4;
  ctx.strokeRect(GARDEN_X - 14, GARDEN_Y - 14, PLOT_COLS * (PLOT_W + PLOT_GAP) - PLOT_GAP + 28, rows * (PLOT_H + PLOT_GAP) - PLOT_GAP + 28);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const plot = state.plots[row * PLOT_COLS + col];
      const x = plotScreenX(col);
      const y = plotScreenY(row);
      drawPlot(ctx, state, plot, x, y, time, col, row);
    }
  }
  // The pond (click to refill the watering can).
  const decoY = GARDEN_Y + rows * (PLOT_H + PLOT_GAP) + 26;
  ctx.fillStyle = '#4aa3df';
  rr(ctx, GARDEN_X, decoY, 150, 64, 30); ctx.fill();
  ctx.fillStyle = '#7cc4f0';
  rr(ctx, GARDEN_X + 12, decoY + 10, 126, 40, 22); ctx.fill();
  text(ctx, 'POND — refill can', GARDEN_X + 75, decoY + 32, 11, '#1d4e79', 700, 'center');
  state._hits.push({ kind: 'pond', x: GARDEN_X, y: decoY, w: 150, h: 64 });
  // Compost bin.
  ctx.fillStyle = '#8a5a2b';
  rr(ctx, GARDEN_X + 180, decoY, 110, 64, 8); ctx.fill();
  ctx.fillStyle = '#5da83c';
  rr(ctx, GARDEN_X + 192, decoY + 8, 86, 30, 6); ctx.fill();
  text(ctx, `COMPOST ×${state.compost}`, GARDEN_X + 235, decoY + 50, 11, '#fff', 700, 'center');
  state._hits.push({ kind: 'compost-bin', x: GARDEN_X + 180, y: decoY, w: 110, h: 64 });
  // Market stall.
  ctx.fillStyle = '#e2574c';
  rr(ctx, GARDEN_X + 330, decoY - 8, 190, 72, 10); ctx.fill();
  ctx.fillStyle = '#fff';
  rr(ctx, GARDEN_X + 330, decoY - 8, 190, 22, 10); ctx.fill();
  text(ctx, 'MARKET STALL', GARDEN_X + 425, decoY + 3, 12, '#e2574c', 800, 'center');
  text(ctx, 'Buy seeds · Sell harvest', GARDEN_X + 425, decoY + 32, 11, '#fff', 600, 'center');
  text(ctx, 'Click to open', GARDEN_X + 425, decoY + 50, 11, '#ffe9a8', 700, 'center');
  state._hits.push({ kind: 'market', x: GARDEN_X + 330, y: decoY - 8, w: 190, h: 72 });
  // Scarecrow, when owned.
  if (state.upgrades.includes('scarecrow')) {
    const sx = GARDEN_X + 570;
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(sx, decoY + 64); ctx.lineTo(sx, decoY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(sx - 18, decoY + 12); ctx.lineTo(sx + 18, decoY + 12); ctx.stroke();
    ctx.fillStyle = '#f2c230';
    ctx.beginPath(); ctx.arc(sx, decoY - 6, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#3f6fb5';
    rr(ctx, sx - 16, decoY + 8, 32, 26, 5); ctx.fill();
  }
  // The gardener, walking between plots.
  const g = state.gardener || { x: GARDEN_X + 48, y: GARDEN_Y + 61 };
  drawGardener(ctx, g.x, g.y, state.selectedTool, time, state.wateringAnim > 0);
  // Beehive, when owned.
  if (state.upgrades.includes('beehive')) {
    const bx = GARDEN_X + 640;
    ctx.fillStyle = '#f2b705';
    rr(ctx, bx, decoY + 8, 44, 40, 8); ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(bx + 6, decoY + 20, 32, 3);
    ctx.fillRect(bx + 6, decoY + 34, 32, 3);
    text(ctx, 'BEEHIVE', bx + 22, decoY + 58, 10, '#6b4a1f', 800, 'center');
  }
}

function drawPlot(ctx, state, plot, x, y, time, col, row) {
  // Soil colour follows moisture: dry is pale, wet is dark.
  const m = plot.moisture / 100;
  const base = plot.tilled ? [122 + (1 - m) * 60, 82 + (1 - m) * 40, 42 + (1 - m) * 20] : [96, 160, 66];
  ctx.fillStyle = `rgb(${base[0] | 0},${base[1] | 0},${base[2] | 0})`;
  rr(ctx, x, y, PLOT_W, PLOT_H, 10); ctx.fill();
  if (plot.tilled) {
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath(); ctx.moveTo(x + 8, y + (i * PLOT_H) / 4); ctx.lineTo(x + PLOT_W - 8, y + (i * PLOT_H) / 4); ctx.stroke();
    }
    // Moisture bar at the bottom of the bed.
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    rr(ctx, x + 8, y + PLOT_H - 10, PLOT_W - 16, 5, 2); ctx.fill();
    ctx.fillStyle = '#4aa3df';
    rr(ctx, x + 8, y + PLOT_H - 10, (PLOT_W - 16) * m, 5, 2); ctx.fill();
  } else {
    // Untilled grass tufts.
    ctx.strokeStyle = '#4c8f2e';
    ctx.lineWidth = 2;
    for (const dx of [18, 48, 76]) {
      ctx.beginPath(); ctx.moveTo(x + dx, y + 58); ctx.lineTo(x + dx - 4, y + 46); ctx.moveTo(x + dx, y + 58); ctx.lineTo(x + dx + 4, y + 46); ctx.stroke();
    }
    text(ctx, 'TILL ME', x + PLOT_W / 2, y + 22, 10, 'rgba(255,255,255,0.75)', 700, 'center');
  }
  if (plot.crop) {
    const crop = cropById(plot.crop);
    if (plot.withered) {
      ctx.strokeStyle = '#8a6d3b';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x + 48, y + 70); ctx.lineTo(x + 48, y + 30); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 48, y + 45); ctx.lineTo(x + 34, y + 32); ctx.moveTo(x + 48, y + 45); ctx.lineTo(x + 62, y + 32); ctx.stroke();
      text(ctx, 'WITHERED', x + PLOT_W / 2, y + 16, 10, '#fff', 800, 'center');
    } else {
      drawCrop(ctx, crop, plot.growth, x + 8, y + 6, PLOT_W - 16, time);
      if (plot.growth >= 1) {
        ctx.fillStyle = '#2f7a1e';
        rr(ctx, x + PLOT_W / 2 - 26, y - 2, 52, 15, 7); ctx.fill();
        text(ctx, 'READY!', x + PLOT_W / 2, y + 6, 10, '#fff', 800, 'center');
      } else if (plot.fed) {
        text(ctx, '+fed', x + PLOT_W - 6, y + 12, 9, '#e8d8ff', 800, 'right');
      }
    }
  }
  if (plot.pest) {
    const pest = PESTS[plot.pest];
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x + PLOT_W - 14, y + 16, 12, 0, Math.PI * 2); ctx.fill();
    text(ctx, pest.emoji === '🐜' ? 'ANT' : pest.emoji === '🐌' ? 'SLUG' : 'CROW', x + PLOT_W - 14, y + 16, 8, '#c22e1f', 800, 'center');
    text(ctx, 'PEST!', x + PLOT_W - 14, y + 32, 9, '#c22e1f', 800, 'center');
  }
  state._hits.push({ kind: 'plot', col, row, x, y, w: PLOT_W, h: PLOT_H });
}

function drawTopBar(ctx, state, time, season) {
  ctx.fillStyle = 'rgba(47, 94, 28, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 64);
  text(ctx, 'SUNNYBROOK HOLLOW', 16, 22, 22, '#ffe9a8', 800);
  text(ctx, 'Grow · Sell · Feast', 16, 46, 11, '#cfe8b0', 600);
  // Coins.
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(286, 32, 13, 0, Math.PI * 2); ctx.fill();
  text(ctx, 'C', 286, 33, 14, '#8a5a2b', 800, 'center');
  text(ctx, `${state.coins}`, 306, 32, 20, '#fff', 800);
  text(ctx, `earned ${state.stats.earned}`, 306, 50, 10, '#cfe8b0', 600);
  // Season calendar: 4 seasons, 7 day-dots each, today ringed.
  let cx = 400;
  for (const s of SEASONS) {
    const active = s.id === season.id;
    text(ctx, s.name.toUpperCase(), cx + 42, 14, 10, active ? '#ffe9a8' : '#9db08a', 800, 'center');
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dayNum = s.day + d;
      const dx = cx + d * 12;
      ctx.fillStyle = dayNum === state.day ? '#ffd94a' : dayNum < state.day ? '#7bc043' : 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.arc(dx, 34, dayNum === state.day ? 6 : 4.5, 0, Math.PI * 2); ctx.fill();
      if (dayNum === state.day) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(dx, 34, 9, 0, Math.PI * 2); ctx.stroke();
      }
    }
    cx += 96;
  }
  text(ctx, `Day ${state.day} of 28 · ${season.name} ${dayOfSeason(state.day)}/7`, 400, 54, 11, '#cfe8b0', 600);
  // Weather today + tomorrow's forecast.
  const w = WEATHERS[state.weather];
  const f = WEATHERS[state.forecast];
  text(ctx, `${w.icon} ${w.name}`, 800, 24, 16, '#fff', 800);
  text(ctx, w.desc, 800, 44, 10, '#cfe8b0', 600);
  text(ctx, `Tomorrow: ${f.icon} ${f.name}`, 800, 58, 10, '#cfe8b0', 600);
  // Stamina.
  text(ctx, 'STAMINA', 990, 16, 10, '#cfe8b0', 800);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  rr(ctx, 990, 24, 120, 10, 5); ctx.fill();
  ctx.fillStyle = state.stamina < 25 ? '#e2574c' : '#7bc043';
  rr(ctx, 990, 24, 120 * (state.stamina / 100), 10, 5); ctx.fill();
  text(ctx, `${state.stamina}`, 1118, 30, 12, '#fff', 800);
  // Level + XP.
  const xp = xpProgress(state);
  text(ctx, `LV ${state.level} Gardener`, 990, 50, 11, '#ffe9a8', 800);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  rr(ctx, 1090, 46, 60, 8, 4); ctx.fill();
  ctx.fillStyle = '#b18cff';
  rr(ctx, 1090, 46, 60 * xp.pct, 8, 4); ctx.fill();
  // Sleep button.
  ctx.fillStyle = '#e2574c';
  rr(ctx, 1168, 12, 96, 40, 10); ctx.fill();
  text(ctx, 'SLEEP  (N)', 1216, 33, 13, '#fff', 800, 'center');
  state._hits.push({ kind: 'sleep', x: 1168, y: 12, w: 96, h: 40 });
}

function drawToolBar(ctx, state) {
  ctx.fillStyle = 'rgba(255, 250, 235, 0.95)';
  rr(ctx, 8, 72, 172, 560, 12); ctx.fill();
  text(ctx, 'TOOLS', 94, 92, 13, '#2f5e1c', 800, 'center');
  text(ctx, 'Click a tool, then a bed', 94, 110, 10, '#6b7a5e', 600, 'center');
  let y = 122;
  for (const tool of TOOLS) {
    const selected = state.selectedTool === tool.id;
    ctx.fillStyle = selected ? '#2f5e1c' : '#fff';
    rr(ctx, 16, y, 156, 44, 9); ctx.fill();
    if (selected) { ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3; rr(ctx, 16, y, 156, 44, 9); ctx.stroke(); }
    text(ctx, `${tool.key}  ${tool.name}`, 26, y + 14, 13, selected ? '#fff' : '#2f5e1c', 800);
    text(ctx, tool.desc, 26, y + 32, 9.5, selected ? '#cfe8b0' : '#6b7a5e', 600);
    state._hits.push({ kind: 'tool', tool: tool.id, x: 16, y, w: 156, h: 44 });
    y += 50;
  }
  // Can water, compost, spray meters.
  y += 6;
  text(ctx, `Watering can: ${state.canWater}/${[8, 16, 30][state.canTier]}`, 94, y + 8, 11, '#1d4e79', 700, 'center');
  ctx.fillStyle = 'rgba(0,0,0,0.15)';
  rr(ctx, 16, y + 18, 156, 8, 4); ctx.fill();
  ctx.fillStyle = '#4aa3df';
  rr(ctx, 16, y + 18, 156 * (state.canWater / [8, 16, 30][state.canTier]), 8, 4); ctx.fill();
  text(ctx, `Compost ×${state.compost}    Spray ×${state.spray}`, 94, y + 42, 11, '#2f5e1c', 700, 'center');
  // Shop + help buttons.
  ctx.fillStyle = '#f2b705';
  rr(ctx, 16, y + 56, 156, 36, 9); ctx.fill();
  text(ctx, 'UPGRADES  (U)', 94, y + 75, 13, '#6b4a1f', 800, 'center');
  state._hits.push({ kind: 'shop', x: 16, y: y + 56, w: 156, h: 36 });
  ctx.fillStyle = '#fff';
  rr(ctx, 16, y + 98, 156, 36, 9); ctx.fill();
  ctx.strokeStyle = '#2f5e1c'; ctx.lineWidth = 2; rr(ctx, 16, y + 98, 156, 36, 9); ctx.stroke();
  text(ctx, 'HOW TO PLAY  (H)', 94, y + 117, 12, '#2f5e1c', 800, 'center');
  state._hits.push({ kind: 'help', x: 16, y: y + 98, w: 156, h: 36 });
}

function drawQuestPanel(ctx, state) {
  ctx.fillStyle = 'rgba(255, 250, 235, 0.95)';
  rr(ctx, 1096, 72, 176, 300, 12); ctx.fill();
  text(ctx, 'VILLAGER ORDERS', 1184, 92, 13, '#2f5e1c', 800, 'center');
  let y = 108;
  for (let i = 0; i < state.quests.length; i += 1) {
    const q = state.quests[i];
    const crop = cropById(q.crop);
    const have = state.harvest[q.crop] ?? 0;
    const ready = have >= q.amount;
    ctx.fillStyle = q.done ? '#e8f5d8' : '#fff';
    rr(ctx, 1104, y, 160, 76, 9); ctx.fill();
    if (q.done) { ctx.strokeStyle = '#7bc043'; ctx.lineWidth = 2; rr(ctx, 1104, y, 160, 76, 9); ctx.stroke(); }
    text(ctx, `${q.emoji} ${q.giver}`, 1112, y + 13, 11, '#2f5e1c', 800);
    text(ctx, `${crop.name} ×${q.amount}  (have ${have})`, 1112, y + 31, 11, '#333', 600);
    text(ctx, `Reward ${q.reward}c · by Day ${q.deadline}`, 1112, y + 48, 10, '#6b7a5e', 600);
    if (q.done) {
      text(ctx, 'DONE ✓', 1112, y + 65, 11, '#2f7a1e', 800);
    } else if (ready) {
      ctx.fillStyle = '#2f7a1e';
      rr(ctx, 1112, y + 56, 144, 16, 6); ctx.fill();
      text(ctx, 'DELIVER — click here', 1184, y + 65, 10, '#fff', 800, 'center');
      state._hits.push({ kind: 'quest', index: i, x: 1104, y, w: 160, h: 76 });
    } else {
      text(ctx, `Need ${q.amount - have} more`, 1112, y + 65, 10, '#c22e1f', 700);
    }
    y += 84;
  }
  // Market prices mini-list.
  text(ctx, 'MARKET PRICES', 1184, y + 14, 12, '#2f5e1c', 800, 'center');
  y += 30;
  const listed = CROPS.filter((c) => state.level >= c.unlock).slice(0, 6);
  for (const crop of listed) {
    const price = sellPrice(state, crop.id);
    const up = price > crop.price;
    text(ctx, crop.name, 1112, y, 11, '#333', 600);
    text(ctx, `${price}c${up ? ' ▲' : price < crop.price ? ' ▼' : ''}`, 1256, y, 11, up ? '#2f7a1e' : '#c22e1f', 700, 'right');
    y += 17;
  }
  text(ctx, 'Full market at the stall →', 1184, y + 8, 10, '#6b7a5e', 600, 'center');
}

function drawBottomBar(ctx, state) {
  ctx.fillStyle = 'rgba(47, 94, 28, 0.95)';
  ctx.fillRect(0, 736, CANVAS_W, 64);
  text(ctx, 'SEEDS', 16, 752, 11, '#ffe9a8', 800);
  let x = 16;
  for (const crop of CROPS) {
    const locked = state.level < crop.unlock;
    const selected = state.selectedCrop === crop.id;
    const count = state.seeds[crop.id] ?? 0;
    ctx.fillStyle = selected ? '#ffd94a' : 'rgba(255,255,255,0.14)';
    rr(ctx, x, 758, 62, 36, 8); ctx.fill();
    if (locked) { ctx.fillStyle = 'rgba(0,0,0,0.45)'; rr(ctx, x, 758, 62, 36, 8); ctx.fill(); }
    if (!locked) drawCrop(ctx, crop, 1, x + 4, 758, 26, 0);
    text(ctx, locked ? `Lv${crop.unlock}` : `×${count}`, x + 31, 780, 11, locked ? '#fff' : '#2f5e1c', 800, 'center');
    if (!locked) state._hits.push({ kind: 'seed', crop: crop.id, x, y: 758, w: 62, h: 36 });
    x += 68;
  }
  // Harvest inventory on the right.
  const harvestIds = Object.keys(state.harvest).filter((id) => state.harvest[id] > 0);
  text(ctx, 'HARVEST', 712, 752, 11, '#ffe9a8', 800);
  let hx = 712;
  if (harvestIds.length === 0) {
    text(ctx, 'Nothing harvested yet — ripe crops sparkle!', 712, 778, 11, '#cfe8b0', 600);
  }
  for (const id of harvestIds.slice(0, 6)) {
    const crop = cropById(id);
    drawCrop(ctx, crop, 1, hx, 758, 26, 0);
    text(ctx, `${crop.name} ×${state.harvest[id]}`, hx + 30, 776, 11, '#fff', 700);
    hx += 92;
  }
  text(ctx, 'Click the stall to sell', 712, 792, 10, '#cfe8b0', 600);
}

function drawLog(ctx, state) {
  // The log lives on the grass below the pond / stall row, clear of the panels.
  const decoY = GARDEN_Y + plotRows(state) * (PLOT_H + PLOT_GAP) + 26;
  let y = decoY + 84;
  ctx.font = `600 11px ${FONT}`;
  for (const line of state.log.slice(0, 3)) {
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    const ww = Math.min(700, ctx.measureText(line).width + 18);
    rr(ctx, GARDEN_X, y, ww, 18, 9); ctx.fill();
    text(ctx, line, GARDEN_X + 8, y + 9, 11, '#fff', 600);
    y += 22;
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.t / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloats(ctx, state) {
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, 1 - f.t / 1.2);
    text(ctx, f.text, f.x, f.y - f.t * 30, 14, f.color, 800, 'center');
  }
  ctx.globalAlpha = 1;
}

function drawDayBanner(ctx, state) {
  ctx.fillStyle = 'rgba(47, 94, 28, 0.92)';
  rr(ctx, CANVAS_W / 2 - 220, 300, 440, 64, 14); ctx.fill();
  ctx.strokeStyle = '#ffd94a'; ctx.lineWidth = 3; rr(ctx, CANVAS_W / 2 - 220, 300, 440, 64, 14); ctx.stroke();
  text(ctx, state.dayBanner, CANVAS_W / 2, 322, 20, '#ffe9a8', 800, 'center');
  text(ctx, 'A new day in the hollow — good luck, gardener!', CANVAS_W / 2, 348, 12, '#cfe8b0', 600, 'center');
}

function drawMarket(ctx, state) {
  panelBackdrop(ctx);
  const x = 300, y = 90, w = 680, h = 560;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#2f5e1c'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, 'MARKET STALL', x + w / 2, y + 30, 22, '#2f5e1c', 800, 'center');
  text(ctx, `Your purse: ${state.coins} coins`, x + w / 2, y + 56, 13, '#6b7a5e', 700, 'center');
  text(ctx, 'BUY SEEDS', x + 24, y + 88, 13, '#2f5e1c', 800);
  text(ctx, 'SELL HARVEST', x + 380, y + 88, 13, '#2f5e1c', 800);
  let by = y + 104;
  for (const crop of CROPS) {
    const locked = state.level < crop.unlock;
    drawCrop(ctx, crop, 1, x + 24, by - 4, 30, 0);
    text(ctx, crop.name, x + 62, by + 8, 13, locked ? '#aaa' : '#333', 700);
    text(ctx, locked ? `Unlocks Lv${crop.unlock}` : `${crop.seedCost}c / seed · have ${state.seeds[crop.id] ?? 0}`, x + 62, by + 24, 10, '#6b7a5e', 600);
    if (!locked) {
      ctx.fillStyle = '#2f7a1e';
      rr(ctx, x + 250, by, 76, 28, 8); ctx.fill();
      text(ctx, `BUY ×1`, x + 288, by + 15, 12, '#fff', 800, 'center');
      state._hits.push({ kind: 'buy-seed', crop: crop.id, x: x + 250, y: by, w: 76, h: 28 });
    }
    by += 40;
  }
  let sy = y + 104;
  for (const crop of CROPS) {
    const have = state.harvest[crop.id] ?? 0;
    if (have <= 0) continue;
    drawCrop(ctx, crop, 1, x + 380, sy - 4, 30, 0);
    text(ctx, `${crop.name} ×${have}`, x + 418, sy + 8, 13, '#333', 700);
    text(ctx, `${sellPrice(state, crop.id)}c each`, x + 418, sy + 24, 10, '#6b7a5e', 600);
    ctx.fillStyle = '#f2b705';
    rr(ctx, x + 540, sy, 96, 28, 8); ctx.fill();
    text(ctx, `SELL ${have} = ${sellPrice(state, crop.id) * have}c`, x + 588, sy + 15, 11, '#6b4a1f', 800, 'center');
    state._hits.push({ kind: 'sell', crop: crop.id, x: x + 540, y: sy, w: 96, h: 28 });
    sy += 40;
  }
  if (sy === y + 104) text(ctx, 'No harvest to sell yet — go pick something ripe!', x + 380, sy + 12, 12, '#6b7a5e', 600);
  ctx.fillStyle = '#e2574c';
  rr(ctx, x + 380, y + h - 56, 200, 34, 9); ctx.fill();
  text(ctx, 'SELL EVERYTHING', x + 480, y + h - 38, 13, '#fff', 800, 'center');
  state._hits.push({ kind: 'sell-all', x: x + 380, y: y + h - 56, w: 200, h: 34 });
  ctx.fillStyle = '#2f5e1c';
  rr(ctx, x + w - 130, y + h - 56, 100, 34, 9); ctx.fill();
  text(ctx, 'CLOSE  (Esc)', x + w - 80, y + h - 38, 13, '#fff', 800, 'center');
  state._hits.push({ kind: 'close-modal', x: x + w - 130, y: y + h - 56, w: 100, h: 34 });
}

function drawShop(ctx, state) {
  panelBackdrop(ctx);
  const x = 340, y = 110, w = 600, h = 520;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#2f5e1c'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, 'GARDEN UPGRADES', x + w / 2, y + 30, 22, '#2f5e1c', 800, 'center');
  text(ctx, `Your purse: ${state.coins} coins · Bug spray ×${state.spray} (10c at stall)`, x + w / 2, y + 56, 12, '#6b7a5e', 700, 'center');
  let uy = y + 84;
  for (const up of UPGRADES) {
    const owned = state.upgrades.includes(up.id);
    ctx.fillStyle = owned ? '#e8f5d8' : '#fff';
    rr(ctx, x + 24, uy, w - 48, 52, 10); ctx.fill();
    text(ctx, up.name, x + 40, uy + 16, 14, '#2f5e1c', 800);
    text(ctx, up.desc, x + 40, uy + 36, 11, '#6b7a5e', 600);
    if (owned) {
      text(ctx, 'OWNED ✓', x + w - 48, uy + 26, 12, '#2f7a1e', 800, 'right');
    } else {
      ctx.fillStyle = state.coins >= up.cost ? '#f2b705' : '#ccc';
      rr(ctx, x + w - 140, uy + 10, 96, 32, 8); ctx.fill();
      text(ctx, `BUY ${up.cost}c`, x + w - 92, uy + 27, 12, '#6b4a1f', 800, 'center');
      state._hits.push({ kind: 'buy-upgrade', upgrade: up.id, x: x + w - 140, y: uy + 10, w: 96, h: 32 });
    }
    uy += 60;
  }
  ctx.fillStyle = '#2f5e1c';
  rr(ctx, x + w / 2 - 50, y + h - 52, 100, 34, 9); ctx.fill();
  text(ctx, 'CLOSE  (Esc)', x + w / 2, y + h - 34, 13, '#fff', 800, 'center');
  state._hits.push({ kind: 'close-modal', x: x + w / 2 - 50, y: y + h - 52, w: 100, h: 34 });
}

function drawHelp(ctx, state) {
  panelBackdrop(ctx);
  const x = 340, y = 120, w = 600, h = 500;
  ctx.fillStyle = '#fffaf0';
  rr(ctx, x, y, w, h, 16); ctx.fill();
  ctx.strokeStyle = '#2f5e1c'; ctx.lineWidth = 3; rr(ctx, x, y, w, h, 16); ctx.stroke();
  text(ctx, 'HOW TO PLAY', x + w / 2, y + 32, 22, '#2f5e1c', 800, 'center');
  const lines = [
    ['1  Hoe', 'till grass into a bed, then plant a seed.'],
    ['2  Seeds', 'pick a seed below, click a tilled bed.'],
    ['3  Watering can', 'wet beds grow faster — refill at the pond.'],
    ['4  Sickle', 'harvest crops when they sparkle READY.'],
    ['5  Shovel', 'clear withered crops.'],
    ['6  Bug spray', 'chase aphids, slugs and crows away.'],
    ['7  Compost', 'feed a bed for +50% harvest.'],
    ['', ''],
    ['Seasons', '4 seasons × 7 days. Crops love their own season;'],
    ['', 'winter only grows hardy roots. Rain waters free,'],
    ['', 'heatwaves dry the soil twice as fast.'],
    ['', ''],
    ['Money', 'sell harvest at the market stall, finish villager'],
    ['', 'orders for big coin, buy upgrades and new seeds.'],
    ['', ''],
    ['Day ends', 'when stamina runs out — press N or SLEEP.'],
    ['', 'Crops grow overnight. Reach level 3 to unlock'],
    ['', 'pumpkins, lavender and sunflowers!'],
  ];
  let ly = y + 66;
  for (const [head, body] of lines) {
    if (head) text(ctx, head, x + 36, ly, 13, '#2f5e1c', 800);
    if (body) text(ctx, body, x + 150, ly, 12, '#333', 600);
    ly += 22;
  }
  ctx.fillStyle = '#2f7a1e';
  rr(ctx, x + w / 2 - 70, y + h - 56, 140, 34, 9); ctx.fill();
  text(ctx, 'START GARDENING', x + w / 2, y + h - 38, 13, '#fff', 800, 'center');
  state._hits.push({ kind: 'close-modal', x: x + w / 2 - 70, y: y + h - 56, w: 140, h: 34 });
}

function panelBackdrop(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 10, 0.55)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawWeatherOverlay(ctx, state, time) {
  if (state.weather === 'rain' || state.weather === 'storm') {
    ctx.strokeStyle = state.weather === 'storm' ? 'rgba(174,194,224,0.7)' : 'rgba(120,170,220,0.55)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 70; i += 1) {
      const x = (i * 97 + time * 220) % (CANVAS_W + 40) - 20;
      const y = (i * 53 + time * 480) % CANVAS_H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 6, y + 16); ctx.stroke();
    }
    if (state.weather === 'storm') {
      ctx.fillStyle = 'rgba(30,40,70,0.18)';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    }
  }
  if (state.weather === 'heatwave') {
    ctx.fillStyle = 'rgba(255,140,26,0.08)';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  }
  if (seasonOf(state.day) === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 211 + time * 30) % CANVAS_W;
      const y = (i * 137 + time * 40) % CANVAS_H;
      ctx.beginPath(); ctx.arc(x, y, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function renderTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(20, 50, 10, 0.45)';
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // A little title garden: rows of crops at every stage.
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 10; col += 1) {
      const crop = CROPS[(row * 3 + col) % CROPS.length];
      const growth = [0.15, 0.5, 0.85, 1][(col + row) % 4];
      drawCrop(ctx, crop, growth, 190 + col * 92, 480 + row * 72, 64, time);
    }
  }
  text(ctx, 'SUNNYBROOK', CANVAS_W / 2, 150, 84, '#ffe9a8', 800, 'center');
  text(ctx, 'H O L L O W', CANVAS_W / 2, 228, 44, '#fff', 800, 'center');
  text(ctx, 'Grow 10 crops across 4 seasons · water, feed, fight pests, sell at the market', CANVAS_W / 2, 290, 17, '#e8f5d8', 600, 'center');
  text(ctx, '10 crops · 7 tools · 4 seasons · 5 weather moods · villager orders · garden upgrades', CANVAS_W / 2, 320, 14, '#cfe8b0', 600, 'center');
  ctx.fillStyle = '#f2b705';
  rr(ctx, CANVAS_W / 2 - 170, 360, 340, 56, 14); ctx.fill();
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; rr(ctx, CANVAS_W / 2 - 170, 360, 340, 56, 14); ctx.stroke();
  text(ctx, 'CLICK TO START GARDENING', CANVAS_W / 2, 389, 18, '#6b4a1f', 800, 'center');
  text(ctx, 'WASD / arrows move · 1–7 tools · click a bed to use a tool · N sleep · M mute', CANVAS_W / 2, 448, 13, '#e8f5d8', 600, 'center');
  state._hits.push({ kind: 'start', x: CANVAS_W / 2 - 170, y: 360, w: 340, h: 56 });
}
