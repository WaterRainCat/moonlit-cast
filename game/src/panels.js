// panels.js — the overlays: the dock shop and catch log (what the night is
// worth), the help card, the catch card, and the dawn summary.

import { VIEW, BAITS, GEAR, SPECIES, RARITY_COLORS, clockLabel } from './config.js';
import { spot, unsoldValue, dayWorth, fishLength } from './world.js';
import { drawFish } from './fish-art.js';
import { panel, text, button, roundRect } from './ui.js';

const W = VIEW.w, H = VIEW.h;

export function renderOverlays(G, ctx) {
  if (G.mode === 'caught' && G.lastCatch) drawCatchCard(G, ctx);
  if (G.mode === 'end') drawDawnSummary(G, ctx);
  if (G.overlay === 'shop') drawShopLog(G, ctx, 'shop');
  else if (G.overlay === 'log') drawShopLog(G, ctx, 'log');
  else if (G.overlay === 'help') drawHelp(G, ctx);
}

function drawCatchCard(G, ctx) {
  const e = G.lastCatch;
  const pop = Math.min(1, G.caughtT * 3.2);
  ctx.save();
  ctx.translate(W / 2, 330);
  ctx.scale(0.8 + pop * 0.2, 0.8 + pop * 0.2);
  panel(ctx, -300, -168, 600, 336, 'rgba(10,20,42,0.94)');
  text(ctx, e.sp.rarity === 'legendary' ? '★ LEGENDARY CATCH ★' : e.sp.rarity === 'rare' ? '✦ RARE CATCH ✦' : 'CAUGHT!',
    0, -132, { size: 30, align: 'center', weight: 900, color: RARITY_COLORS[e.sp.rarity] });
  drawFish(ctx, e.sp, 0, -52, Math.min(330, fishLength(e.sp, e.kg) * 1.35), 1, G.time * 1.4,
    { thrash: G.caughtT < 0.9, glow: e.sp.rarity === 'rare' || e.sp.rarity === 'legendary' });
  text(ctx, e.sp.name, 0, 34, { size: 30, align: 'center', weight: 900, color: '#ffe9b0' });
  text(ctx, `${e.kg.toFixed(2)} kg · worth ${e.value} coins · ${e.clock} at ${e.spot}`,
    0, 70, { size: 17, align: 'center', weight: 700, color: '#cfe2f5' });
  text(ctx, `Catch #${G.catches} of the night · creel holds ${unsoldValue(G)}c · night worth ${dayWorth(G)}c`,
    0, 100, { size: 15, align: 'center', weight: 600, color: '#9fe8b8' });
  button(G, ctx, -130, 122, 260, 38, 'Keep fishing  [Space]', 'dismiss-catch', { active: true, size: 16 });
  ctx.restore();
}

function drawShopLog(G, ctx, tab) {
  ctx.fillStyle = 'rgba(5,9,22,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 150, 84, 980, 552, 'rgba(10,18,40,0.96)');
  text(ctx, '🪔 The Lantern Dock', 196, 126, { size: 28, weight: 900, color: '#ffe9b0' });
  text(ctx, `● ${G.coins} coins · creel ${unsoldValue(G)}c · night worth ${dayWorth(G)}c`,
    1084, 126, { size: 18, align: 'right', weight: 800, color: '#ffd166' });
  button(G, ctx, 196, 152, 170, 38, '🛒 Shop', 'tab:shop', { active: tab === 'shop', size: 16 });
  button(G, ctx, 378, 152, 170, 38, `🐟 Catch log (${G.catches})`, 'tab:log', { active: tab === 'log', size: 16 });
  button(G, ctx, 940, 152, 144, 38, 'Close  [Esc]', 'close-overlay', { size: 16 });
  if (tab === 'shop') drawShop(G, ctx); else drawLog(G, ctx);
}

function drawShop(G, ctx) {
  let y = 224;
  text(ctx, 'BAIT — one spent per cast', 196, y, { size: 16, weight: 900, color: '#a9c6e8' });
  y += 16;
  for (const b of BAITS) {
    y += 34;
    const owned = b.id === 'worm' ? '∞' : G.bait[b.id];
    text(ctx, `${b.name}  ×${owned}`, 216, y, { size: 18, weight: 800 });
    text(ctx, b.blurb, 470, y, { size: 15, weight: 550, color: '#b9cfe8' });
    if (b.price) {
      button(G, ctx, 884, y - 17, 200, 34, `Buy 5 · ${b.price * 5}c`, `buy-bait:${b.id}`,
        { disabled: G.coins < b.price * 5, size: 15 });
    } else {
      text(ctx, 'always free', 984, y, { size: 15, align: 'center', color: '#9fe8b8', weight: 700 });
    }
  }
  y += 52;
  text(ctx, 'GEAR — three levels each', 196, y, { size: 16, weight: 900, color: '#a9c6e8' });
  y += 16;
  for (const g of GEAR) {
    y += 38;
    const lvl = G.gear[g.id];
    const pips = '●'.repeat(lvl) + '○'.repeat(3 - lvl);
    text(ctx, `${g.name}  ${pips}`, 216, y, { size: 18, weight: 800, color: '#ffd166' });
    text(ctx, g.blurb, 470, y, { size: 15, weight: 550, color: '#b9cfe8' });
    if (lvl < 3) {
      button(G, ctx, 884, y - 17, 200, 34, `Upgrade · ${g.prices[lvl]}c`, `buy-gear:${g.id}`,
        { disabled: G.coins < g.prices[lvl], size: 15 });
    } else {
      text(ctx, 'MAX', 984, y, { size: 16, align: 'center', color: '#9fe8b8', weight: 900 });
    }
  }
  y += 58;
  const creel = unsoldValue(G);
  button(G, ctx, 196, y - 20, 430, 44, creel ? `Sell the creel · +${creel} coins` : 'Creel is empty', 'sell',
    { active: creel > 0, disabled: !creel, size: 17 });
  text(ctx, 'Tip: glow grubs at midnight draw the Moonfin Koi.', 660, y + 2, { size: 15, weight: 600, color: '#b9cfe8' });
}

function drawLog(G, ctx) {
  const speciesSeen = new Set(G.log.map((e) => e.sp.id)).size;
  text(ctx, `Tonight: ${G.catches} caught · ${speciesSeen}/${SPECIES.length} species · best ${G.bestKg ? G.bestKg.toFixed(2) + ' kg' : '—'} · ${G.escaped} got away`,
    196, 224, { size: 17, weight: 800, color: '#cfe2f5' });
  if (!G.log.length) {
    text(ctx, 'The creel is empty. The lake is waiting…', W / 2, 340, { size: 20, align: 'center', color: '#a9c6e8' });
    return;
  }
  // Latest first, two columns of entries with a little fish portrait.
  const entries = [...G.log].reverse().slice(0, 12);
  entries.forEach((e, i) => {
    const col = i % 2, row = Math.floor(i / 2);
    const x = 196 + col * 472, y = 262 + row * 56;
    roundRect(ctx, x, y - 24, 452, 48, 10);
    ctx.fillStyle = e.sold ? 'rgba(40,58,88,0.55)' : 'rgba(28,52,92,0.85)';
    ctx.fill();
    ctx.strokeStyle = RARITY_COLORS[e.sp.rarity];
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.save();
    roundRect(ctx, x + 4, y - 22, 116, 44, 8);
    ctx.clip();
    drawFish(ctx, e.sp, x + 66, y, 84, 1, 2.2, { alpha: e.sold ? 0.55 : 1 });
    ctx.restore();
    text(ctx, e.sp.name, x + 128, y - 11, { size: 16.5, weight: 800, color: e.sold ? '#8fa3bd' : '#eaf2fb' });
    text(ctx, `${e.kg.toFixed(2)} kg · ${e.clock} · ${e.spot}`, x + 128, y + 13, { size: 13.5, weight: 550, color: '#a9c6e8' });
    text(ctx, e.sold ? `${e.value}c sold` : `${e.value}c`, x + 436, y, {
      size: 17, align: 'right', weight: 900, color: e.sold ? '#8fa3bd' : '#ffd166',
    });
  });
  const creel = unsoldValue(G);
  button(G, ctx, 196, 578, 430, 42, creel ? `Sell the creel · +${creel} coins` : 'Creel sold — night worth ' + dayWorth(G) + 'c',
    'sell', { active: creel > 0, disabled: !creel, size: 16 });
  text(ctx, `Night worth so far: ${dayWorth(G)} coins`, 1084, 599, { size: 17, align: 'right', weight: 800, color: '#9fe8b8' });
}

function drawHelp(G, ctx) {
  ctx.fillStyle = 'rgba(5,9,22,0.62)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 96, 700, 528, 'rgba(10,18,40,0.96)');
  text(ctx, 'How to fish the night', W / 2, 142, { size: 30, align: 'center', weight: 900, color: '#ffe9b0' });
  const rows = [
    ['Aim', '←/→, A/D or move the mouse. The ring shows the zone.'],
    ['Cast', 'HOLD Space / mouse to charge power, release to cast.'],
    ['Zones', 'Shallows: small & quick. The deep: big & rare.'],
    ['Bite', 'Nibbles dip the bobber — lies. Strike only on the ! plunge.'],
    ['Reel', 'HOLD to reel. When it surges, release or tension snaps the line.'],
    ['Spots', '1 Reed Shallows · 2 Moonlit Deep · 3 Old Stone Pier.'],
    ['Bait', 'Q cycles bait. Glow grubs shine for night fish.'],
    ['Shop', 'B or L: sell the creel, buy bait and gear upgrades.'],
    ['Night', '18:00 → 06:00. Species change with the hour; midnight is richest.'],
    ['Keys', 'P pause · M mute · R restart the night · H this help.'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 192 + i * 40;
    text(ctx, k, 356, y, { size: 17, weight: 900, color: '#ffd166' });
    text(ctx, v, 452, y, { size: 16, weight: 550, color: '#eaf2fb' });
  });
  button(G, ctx, W / 2 - 110, 556, 220, 42, 'Back to the lake', 'close-overlay', { active: true, size: 16 });
}

function drawDawnSummary(G, ctx) {
  ctx.fillStyle = 'rgba(30,24,44,0.42)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 360, 92, 720, 536, 'rgba(12,20,44,0.95)');
  text(ctx, '🌅 DAWN — THE NIGHT IS SOLD', W / 2, 142, { size: 32, align: 'center', weight: 900, color: '#ffe9b0' });
  const speciesSeen = new Set(G.log.map((e) => e.sp.id)).size;
  const best = [...G.log].sort((a, b) => b.value - a.value)[0];
  const rows = [
    ['Fish caught', `${G.catches}  (${speciesSeen}/${SPECIES.length} species)`],
    ['Casts made', `${G.casts}`],
    ['Got away', `${G.escaped}${G.snapped ? `  (${G.snapped} snapped lines)` : ''}`],
    ['Heaviest fish', G.bestKg ? `${G.bestKg.toFixed(2)} kg` : '—'],
    ['Coins in pocket', `${G.coins}c`],
    ['Creel still to sell', `${unsoldValue(G)}c`],
  ];
  rows.forEach(([k, v], i) => {
    const y = 196 + i * 36;
    text(ctx, k, W / 2 - 300, y, { size: 18, weight: 650, color: '#b9cfe8' });
    text(ctx, v, W / 2 + 300, y, { size: 18, align: 'right', weight: 850 });
  });
  if (best) {
    drawFish(ctx, best.sp, W / 2 - 172, 442, 168, 1, 2.4, { glow: true });
    text(ctx, `Best of the night: ${best.sp.name}`, W / 2 - 52, 428, { size: 19, weight: 900, color: RARITY_COLORS[best.sp.rarity] });
    text(ctx, `${best.kg.toFixed(2)} kg · ${best.value} coins · ${best.clock}`, W / 2 - 52, 458, { size: 16, weight: 600, color: '#cfe2f5' });
  }
  panel(ctx, W / 2 - 300, 492, 600, 58, 'rgba(255,209,102,0.16)');
  text(ctx, `WHAT THE NIGHT WAS WORTH:  ${dayWorth(G)} COINS`, W / 2, 521,
    { size: 24, align: 'center', weight: 900, color: '#ffd166' });
  button(G, ctx, W / 2 - 150, 566, 300, 44, 'Fish another night  [R]', 'restart', { active: true, size: 17 });
}
