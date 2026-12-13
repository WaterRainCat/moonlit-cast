// render.js — paints the lake: sky and moon, the water column with the fish
// school in it, the dock and angler, line and bobber, and the HUD. Overlays
// (shop, log, help, dawn summary) live in panels.js.

import { VIEW, SPOTS, BAITS, RARITY_COLORS, clockLabel } from './config.js';
import { ROD_TIP, spot, baitDef, phase, unsoldValue, dayWorth, zoneOf, castTarget, fishLength } from './world.js';
import { drawFish } from './fish-art.js';
import { roundRect, panel, text, button, bar } from './ui.js';
import { isMuted } from './audio.js';
import { clamp, lerp } from './random.js';

const W = VIEW.w, H = VIEW.h, WY = VIEW.waterY;

// Deterministic starfield / reeds so the scene is stable frame to frame.
const STARS = Array.from({ length: 150 }, (_, i) => ({
  x: (i * 173.3) % W, y: (i * 97.7) % 250, r: 0.6 + ((i * 31) % 10) / 7, tw: i * 1.7,
}));
const REEDS = Array.from({ length: 46 }, (_, i) => ({
  x: 352 + ((i * 61.7) % 900), h: 34 + ((i * 43) % 52), lean: ((i * 29) % 10 - 5) / 14,
}));
const PLANTS = Array.from({ length: 26 }, (_, i) => ({
  x: 370 + ((i * 113.9) % 880), h: 60 + ((i * 71) % 130), sway: i * 0.9,
}));

function skyColors(nightT) {
  // dusk ember -> deep night -> dawn rose
  const stops = [
    [0.0, ['#2b2a55', '#7a4a6e', '#e88a5a']],
    [0.16, ['#131c40', '#2c3a6e', '#5a6ea8']],
    [0.5, ['#070f2c', '#12224e', '#27406e']],
    [0.84, ['#101a3e', '#33477e', '#7a7fb0']],
    [1.0, ['#3a4470', '#a86a7e', '#f2b183']],
  ];
  for (let i = 1; i < stops.length; i++) {
    if (nightT <= stops[i][0]) {
      const [t0, c0] = stops[i - 1], [t1, c1] = stops[i];
      const f = (nightT - t0) / (t1 - t0);
      return c0.map((c, k) => mix(c, c1[k], f));
    }
  }
  return stops[stops.length - 1][1];
}
function mix(a, b, f) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(lerp(v, pb[i], f))).join(',')})`;
}

export function render(G, ctx) {
  drawSky(G, ctx);
  drawWater(G, ctx);
  drawSchool(G, ctx);
  drawShore(G, ctx);
  drawLineAndBobber(G, ctx);
  drawAngler(G, ctx);
  drawEffects(G, ctx);
  drawHud(G, ctx);
  if (G.mode === 'title') drawTitle(G, ctx);
  if (G.paused && !G.overlay) drawPaused(ctx);
}

function drawSky(G, ctx) {
  const [top, mid, low] = skyColors(G.nightT);
  const grad = ctx.createLinearGradient(0, 0, 0, WY);
  grad.addColorStop(0, top); grad.addColorStop(0.62, mid); grad.addColorStop(1, low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WY);

  const starAlpha = clamp(1 - Math.abs(G.nightT - 0.5) * 2.4, 0.08, 1);
  for (const s of STARS) {
    ctx.globalAlpha = starAlpha * (0.45 + 0.55 * Math.abs(Math.sin(G.time * 0.8 + s.tw)));
    ctx.fillStyle = '#eaf2ff';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // The moon rides an arc across the night.
  const mx = lerp(460, 1120, G.nightT);
  const my = 238 - Math.sin(G.nightT * Math.PI) * 108;
  const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 150);
  glow.addColorStop(0, 'rgba(255,240,200,0.5)');
  glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(mx - 160, my - 160, 320, 320);
  ctx.fillStyle = '#fdf3d0';
  ctx.beginPath(); ctx.arc(mx, my, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(214,196,150,0.55)';
  for (const [dx, dy, r] of [[-11, -6, 7], [9, 10, 5], [14, -13, 4], [-4, 15, 4]]) {
    ctx.beginPath(); ctx.arc(mx + dx, my + dy, r, 0, Math.PI * 2); ctx.fill();
  }
  G.moonX = mx;

  // Far hills and pine shore.
  ctx.fillStyle = 'rgba(16,26,52,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, WY);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, WY - 34 - Math.sin(x * 0.004 + 2) * 26 - Math.sin(x * 0.013) * 9);
  ctx.lineTo(W, WY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,18,38,0.95)';
  for (let i = 0; i < 30; i++) {
    const x = 356 + i * 32 + ((i * 47) % 13);
    const hgt = 30 + ((i * 59) % 44);
    pine(ctx, x, WY - 6, hgt);
  }
  // Fireflies over the reeds.
  for (let i = 0; i < 16; i++) {
    const fx = 420 + ((i * 167.3 + Math.sin(G.time * 0.4 + i * 2.4) * 46) % 800);
    const fy = WY - 26 - ((i * 53) % 60) + Math.sin(G.time * 1.3 + i) * 7;
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(G.time * 1.7 + i * 1.9));
    ctx.fillStyle = '#ffe9a0';
    ctx.beginPath(); ctx.arc(fx, fy, 2.1, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function pine(ctx, x, baseY, hgt) {
  ctx.beginPath();
  ctx.moveTo(x, baseY - hgt);
  ctx.lineTo(x - hgt * 0.3, baseY - hgt * 0.35);
  ctx.lineTo(x - hgt * 0.14, baseY - hgt * 0.35);
  ctx.lineTo(x - hgt * 0.38, baseY);
  ctx.lineTo(x + hgt * 0.38, baseY);
  ctx.lineTo(x + hgt * 0.14, baseY - hgt * 0.35);
  ctx.lineTo(x + hgt * 0.3, baseY - hgt * 0.35);
  ctx.closePath(); ctx.fill();
}

function drawWater(G, ctx) {
  const grad = ctx.createLinearGradient(0, WY, 0, H);
  grad.addColorStop(0, '#1d4a6e');
  grad.addColorStop(0.35, '#143a5e');
  grad.addColorStop(0.75, '#0c2748');
  grad.addColorStop(1, '#071a34');
  ctx.fillStyle = grad;
  ctx.fillRect(0, WY, W, H - WY);

  // Moon glitter path.
  const mx = G.moonX || 640;
  for (let i = 0; i < 46; i++) {
    const y = WY + 8 + i * 9;
    const spread = 26 + i * 3.4;
    const x = mx + Math.sin(G.time * 1.6 + i * 2.7) * spread * 0.55 + ((i * 89) % 40 - 20);
    ctx.globalAlpha = clamp(0.5 - i * 0.009, 0.05, 0.5);
    ctx.fillStyle = '#ffeec2';
    roundRect(ctx, x - spread * 0.32, y, spread * 0.64, 2.6, 1.3);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Surface line with a slow wave.
  ctx.strokeStyle = 'rgba(190,225,255,0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 330; x <= W; x += 14) {
    const y = WY + Math.sin(x * 0.03 + G.time * 2.1) * 1.8;
    x === 330 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Light shafts and drifting motes under the surface.
  ctx.save();
  ctx.globalAlpha = 0.07;
  ctx.fillStyle = '#bfe0ff';
  for (let i = 0; i < 5; i++) {
    const x = 480 + i * 170 + Math.sin(G.time * 0.3 + i) * 16;
    ctx.beginPath();
    ctx.moveTo(x, WY); ctx.lineTo(x + 54, WY); ctx.lineTo(x + 130, H); ctx.lineTo(x + 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = 'rgba(200,230,255,0.5)';
  for (let i = 0; i < 34; i++) {
    const x = 360 + ((i * 149.7 + G.time * (4 + (i % 5))) % 900);
    const y = WY + 26 + ((i * 83.3) % 380) + Math.sin(G.time + i) * 5;
    ctx.globalAlpha = 0.16 + (i % 4) * 0.07;
    ctx.beginPath(); ctx.arc(x, y, 1.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Lake bed, plants, rocks.
  ctx.fillStyle = '#0a2038';
  ctx.beginPath();
  ctx.moveTo(330, H);
  for (let x = 330; x <= W; x += 44) ctx.lineTo(x, H - 26 - Math.sin(x * 0.008 + 1) * 16);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(64,140,110,0.75)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const p of PLANTS) {
    const sway = Math.sin(G.time * 1.1 + p.sway) * 9;
    ctx.beginPath();
    ctx.moveTo(p.x, H - 30);
    ctx.quadraticCurveTo(p.x + sway * 0.4, H - 30 - p.h * 0.6, p.x + sway, H - 30 - p.h);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x + 9, H - 30);
    ctx.quadraticCurveTo(p.x + 9 - sway * 0.3, H - 30 - p.h * 0.4, p.x + 6 - sway * 0.7, H - 30 - p.h * 0.66);
    ctx.stroke();
  }
  ctx.fillStyle = '#12283f';
  for (let i = 0; i < 9; i++) {
    const x = 430 + i * 104 + ((i * 37) % 30);
    ctx.beginPath();
    ctx.ellipse(x, H - 34, 30 + (i % 3) * 13, 13 + (i % 2) * 6, 0, Math.PI, 0);
    ctx.fill();
  }

  // Zone markers on the surface: where the cast lands matters.
  if (G.mode === 'aim' || G.mode === 'charge') {
    for (const [x0, x1, label] of [[400, 640, 'SHALLOWS'], [640, 940, 'MID-WATER'], [940, 1240, 'THE DEEP']]) {
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = '#cfe8ff';
      ctx.fillRect(x0, WY + 3, x1 - x0 - 3, 15);
      ctx.globalAlpha = 0.85;
      text(ctx, label, (x0 + x1) / 2, WY + 11, { size: 11, align: 'center', weight: 800, color: '#dcefff' });
    }
    ctx.globalAlpha = 1;
  }
}

function drawSchool(G, ctx) {
  const sorted = [...G.school].sort((a, b) => a.len - b.len);
  for (const f of sorted) {
    const depthFade = clamp(1.15 - (f.y - WY) / 520, 0.42, 0.95);
    drawFish(ctx, f.sp, f.x, f.y, f.len, f.dir, G.time + f.phase, {
      alpha: f.isBiter ? 1 : depthFade,
      glow: f.sp.id === 'catfish' || f.sp.id === 'koi',
    });
  }
  if (G.hooked) {
    const h = G.hooked;
    const len = fishLength(h.sp, h.kg);
    const leap = h.y < WY + 6;
    drawFish(ctx, h.sp, h.x, h.y, len, -1, G.time * 1.6, {
      thrash: true, glow: h.sp.rarity === 'rare' || h.sp.rarity === 'legendary',
    });
    if (leap) {
      ctx.strokeStyle = 'rgba(220,240,255,0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(h.x, WY + 3, len * 0.42, 7, 0, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawShore(G, ctx) {
  const kind = spot(G).id;
  // Left bank.
  ctx.fillStyle = '#0d1c33';
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, WY - 58);
  ctx.quadraticCurveTo(190, WY - 66, 338, WY + 6);
  ctx.quadraticCurveTo(392, WY + 190, 452, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#13273f';
  ctx.beginPath();
  ctx.moveTo(0, WY - 58);
  ctx.quadraticCurveTo(190, WY - 66, 338, WY + 6);
  ctx.lineTo(338, WY + 26);
  ctx.quadraticCurveTo(180, WY - 34, 0, WY - 26);
  ctx.closePath(); ctx.fill();

  if (kind === 'pier') {
    // Cracked stone pier.
    ctx.fillStyle = '#3d4a63';
    ctx.fillRect(120, WY - 16, 252, 20);
    ctx.fillStyle = '#2c3850';
    for (let x = 128; x < 368; x += 44) ctx.fillRect(x, WY - 16, 3, 20);
    ctx.fillRect(150, WY + 4, 26, 92); ctx.fillRect(318, WY + 4, 26, 118);
    ctx.strokeStyle = 'rgba(10,16,30,0.6)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(210, WY - 15); ctx.lineTo(228, WY + 2); ctx.lineTo(222, WY + 4); ctx.stroke();
  } else {
    // Wooden dock planks and posts.
    ctx.fillStyle = '#5a4030';
    ctx.fillRect(96, WY - 14, 262, 13);
    ctx.fillStyle = '#6e4f3a';
    for (let x = 100; x < 354; x += 30) ctx.fillRect(x, WY - 14, 26, 13);
    ctx.fillStyle = '#43301f';
    ctx.fillRect(128, WY - 1, 14, 96); ctx.fillRect(322, WY - 1, 14, 122);
    ctx.fillRect(128, WY + 34, 208, 8);
  }

  // Reeds, denser at the shallows.
  const reedCount = kind === 'reeds' ? 46 : kind === 'deep' ? 14 : 22;
  ctx.lineCap = 'round';
  for (let i = 0; i < reedCount; i++) {
    const r = REEDS[i];
    const sway = Math.sin(G.time * 1.4 + i * 0.8) * 3;
    ctx.strokeStyle = i % 3 ? 'rgba(52,110,84,0.9)' : 'rgba(74,140,102,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(r.x, WY + 16);
    ctx.quadraticCurveTo(r.x + r.lean * 10, WY - r.h * 0.6, r.x + r.lean * 22 + sway, WY - r.h);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#7a5230';
      roundRect(ctx, r.x + r.lean * 22 + sway - 3, WY - r.h - 12, 6, 17, 3);
      ctx.fill();
    }
  }

  // Dock lantern: the shop keeper's light.
  const lx = 108, ly = WY - 92;
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(lx, WY - 12); ctx.lineTo(lx, ly - 14); ctx.lineTo(lx + 22, ly - 14); ctx.stroke();
  const flicker = 0.85 + Math.sin(G.time * 9) * 0.08 + Math.sin(G.time * 23) * 0.05;
  const lg = ctx.createRadialGradient(lx + 22, ly, 2, lx + 22, ly, 86 * flicker);
  lg.addColorStop(0, 'rgba(255,196,96,0.55)');
  lg.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(lx - 70, ly - 96, 190, 190);
  ctx.fillStyle = '#ffca6a';
  roundRect(ctx, lx + 14, ly - 12, 16, 22, 4); ctx.fill();
  ctx.strokeStyle = '#2c2118'; ctx.lineWidth = 2;
  roundRect(ctx, lx + 14, ly - 12, 16, 22, 4); ctx.stroke();

  // Creel basket showing the night's keep.
  ctx.fillStyle = '#8a6b3d';
  ctx.beginPath();
  ctx.moveTo(262, WY - 14); ctx.lineTo(272, WY - 44); ctx.lineTo(312, WY - 44); ctx.lineTo(320, WY - 14);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(70,50,24,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(266 + i * 3, WY - 24 - i * 8); ctx.lineTo(316 - i * 2, WY - 24 - i * 8); ctx.stroke();
  }
  const keep = G.log.filter((e) => !e.sold).length;
  if (keep) text(ctx, `${keep}`, 291, WY - 30, { size: 16, align: 'center', weight: 800, color: '#fff3d0' });
}

function rodTip(G) {
  // The rod bends toward the fish as tension climbs.
  const bend = G.hooked ? G.hooked.tension / 100 : G.mode === 'charge' ? G.power / 260 : 0;
  return { x: ROD_TIP.x + bend * 34, y: ROD_TIP.y + bend * 46 };
}

function drawAngler(G, ctx) {
  const baseX = 228, baseY = WY - 14;
  const tip = rodTip(G);
  const lean = G.hooked ? -G.hooked.tension / 900 : G.mode === 'charge' ? -G.power / 1400 : Math.sin(G.time * 1.2) * 0.012;
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(lean);
  // Legs and boots.
  ctx.strokeStyle = '#22314f'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(-13, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(2, -52); ctx.lineTo(17, -4); ctx.stroke();
  ctx.fillStyle = '#161f33';
  roundRect(ctx, -24, -8, 20, 8, 3); ctx.fill();
  roundRect(ctx, 10, -8, 20, 8, 3); ctx.fill();
  // Coat.
  const coat = ctx.createLinearGradient(0, -118, 0, -44);
  coat.addColorStop(0, '#37507a'); coat.addColorStop(1, '#24365a');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(-15, -44);
  ctx.quadraticCurveTo(-19, -92, -9, -114);
  ctx.lineTo(13, -114);
  ctx.quadraticCurveTo(21, -88, 17, -44);
  ctx.quadraticCurveTo(0, -38, -15, -44);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.fillRect(-14, -62, 31, 5); // belt
  // Scarf.
  ctx.fillStyle = '#c65b4e';
  roundRect(ctx, -9, -120, 24, 9, 4); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -114); ctx.lineTo(-20 + Math.sin(G.time * 2.2) * 3, -84); ctx.lineTo(-6, -86); ctx.closePath(); ctx.fill();
  // Head and hat.
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(3, -130, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2e4470';
  ctx.beginPath(); ctx.ellipse(3, -140, 21, 6, -0.06, 0, Math.PI * 2); ctx.fill();
  roundRect(ctx, -10, -156, 27, 17, 6); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.beginPath(); ctx.arc(17, -148, 3.4, 0, Math.PI * 2); ctx.fill(); // hat moon pin
  // Arms to the rod grip.
  ctx.strokeStyle = '#2c4266'; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.moveTo(8, -106); ctx.quadraticCurveTo(34, -96, 52, -104); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(6, -96); ctx.quadraticCurveTo(30, -82, 44, -90); ctx.stroke();
  ctx.fillStyle = '#eec39a';
  ctx.beginPath(); ctx.arc(52, -104, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(44, -90, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  // Rod: a tapered curve from grip to the (bending) tip.
  const grip = { x: baseX + 40, y: baseY - 94 };
  ctx.strokeStyle = '#8a6b45';
  ctx.lineWidth = 4.5; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(grip.x - 16, grip.y + 14);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.55), lerp(grip.y, tip.y, 0.4) - 16, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lerp(grip.x, tip.x, 0.6), lerp(grip.y, tip.y, 0.52) - 12);
  ctx.quadraticCurveTo(lerp(grip.x, tip.x, 0.85), lerp(grip.y, tip.y, 0.78) - 6, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#d9a441';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a6b1f';
  ctx.beginPath(); ctx.arc(grip.x + 4, grip.y + 12, 3.5, 0, Math.PI * 2); ctx.fill();
}

function drawLineAndBobber(G, ctx) {
  const tip = rodTip(G);
  // Aim guide: dotted arc to the landing ring.
  if (G.mode === 'aim' || G.mode === 'charge') {
    const power = G.mode === 'charge' ? G.power : 55;
    const tx = castTarget(G, G.angle, power);
    ctx.save();
    ctx.setLineDash([3, 9]);
    ctx.strokeStyle = 'rgba(255,233,176,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + tx) / 2, tip.y - 60 - power * 1.15, tx, WY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(tx, WY + 2, 26 + Math.sin(G.time * 4) * 3, 7, 0, 0, Math.PI * 2); ctx.stroke();
    text(ctx, zoneOf(tx).toUpperCase(), tx, WY - 18, { size: 12, align: 'center', weight: 800, color: '#ffe9b0' });
    ctx.restore();
    // Slack line to the lure at the rod tip.
    ctx.strokeStyle = 'rgba(230,240,255,0.65)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(tip.x + 4, tip.y + 26); ctx.stroke();
    drawBobber(ctx, tip.x + 4, tip.y + 30, 0.8);
    return;
  }

  let end = null;
  if (G.mode === 'cast' && G.bobber) end = G.bobber;
  else if ((G.mode === 'wait' || G.mode === 'bite') && G.bobber) end = { x: G.bobber.x, y: WY - 4 + (G.bobber.dip || 0) * 9 };
  else if (G.mode === 'reel' && G.hooked) end = { x: G.hooked.x + fishLength(G.hooked.sp, G.hooked.kg) * 0.46, y: G.hooked.y };

  if (end) {
    const tension = G.hooked ? G.hooked.tension : 0;
    ctx.strokeStyle = tension > 78 ? '#ff7a6b' : tension > 52 ? '#ffd166' : 'rgba(235,244,255,0.9)';
    ctx.lineWidth = tension > 52 ? 2.2 : 1.6;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = G.mode === 'wait' ? 44 : clamp(30 - tension * 0.3, 2, 30);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.max(tip.y, end.y) + sag - 30, end.x, end.y);
    ctx.stroke();
    // Line continues under water to the lure.
    if ((G.mode === 'wait' || G.mode === 'bite') && G.lure) {
      ctx.strokeStyle = 'rgba(220,238,255,0.55)'; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(end.x, end.y); ctx.lineTo(G.lure.x, G.lure.y); ctx.stroke();
      drawLure(G, ctx, G.lure.x, G.lure.y);
    }
  }
  if ((G.mode === 'wait' || G.mode === 'bite' || G.mode === 'cast') && G.bobber) {
    const dip = G.mode === 'bite' ? 1 : (G.bobber.dip || 0);
    drawBobber(ctx, G.bobber.x, (G.mode === 'cast' ? G.bobber.y : WY - 4) + dip * 9, 1);
    if (G.mode === 'bite') {
      const pulse = 1 + Math.sin(G.time * 16) * 0.16;
      ctx.save();
      ctx.translate(G.bobber.x, WY - 58);
      ctx.scale(pulse, pulse);
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#7a4d05'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      text(ctx, '!', 0, 2, { size: 30, align: 'center', weight: 900, color: '#5a3803' });
      ctx.restore();
      text(ctx, 'STRIKE!', G.bobber.x, WY - 96, { size: 21, align: 'center', weight: 900, color: '#ffe9b0' });
    }
  }
}

function drawBobber(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#f4f6f8';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#ffd166';
  ctx.fillRect(-1.6, -17, 3.2, 9);
  ctx.restore();
}

function drawLure(G, ctx, x, y) {
  if (G.baitId === 'grub') {
    const g = ctx.createRadialGradient(x, y, 1, x, y, 30);
    g.addColorStop(0, 'rgba(160,255,190,0.75)');
    g.addColorStop(1, 'rgba(160,255,190,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - 32, y - 32, 64, 64);
    ctx.fillStyle = '#b8ffc9';
    ctx.beginPath(); ctx.ellipse(x, y, 7, 4.4, 0.5, 0, Math.PI * 2); ctx.fill();
  } else if (G.baitId === 'spoon') {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(Math.sin(G.time * 5) * 0.7);
    ctx.fillStyle = '#e8f2f8';
    ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#9fc4dd';
    ctx.beginPath(); ctx.ellipse(-2, -1, 5, 2.4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  } else {
    ctx.strokeStyle = '#e8a0a8'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 6, y);
    ctx.quadraticCurveTo(x, y - 6 + Math.sin(G.time * 6) * 2, x + 6, y + 2);
    ctx.stroke();
  }
}

function drawEffects(G, ctx) {
  for (const r of G.ripples) {
    ctx.globalAlpha = Math.max(0, r.alpha);
    ctx.strokeStyle = '#cfe8ff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y + 2, r.r, r.r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#e6f4ff';
  for (const p of G.particles) {
    ctx.globalAlpha = clamp(1 - p.t / p.life, 0, 1);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of G.floaters) {
    ctx.globalAlpha = clamp(1.4 - f.t / 1.6, 0, 1);
    text(ctx, f.text, f.x, f.y, { size: 21, align: 'center', weight: 900, color: f.color });
  }
  ctx.globalAlpha = 1;
}

function drawHud(G, ctx) {
  // Top bar: night clock, coins, catches, day worth.
  panel(ctx, 14, 12, 1252, 54);
  text(ctx, 'MOONLIT CAST', 34, 39, { size: 21, weight: 900, color: '#ffe9b0' });
  // Clock with moon-phase pip.
  text(ctx, `☾ ${clockLabel(G.nightT)}`, 268, 39, { size: 20, weight: 800 });
  bar(ctx, 368, 31, 150, 15, G.nightT, '#ffd166');
  text(ctx, phase(G).toUpperCase(), 530, 39, { size: 13, weight: 800, color: '#a9c6e8' });
  text(ctx, `● ${G.coins} coins`, 640, 39, { size: 18, weight: 800, color: '#ffd166' });
  text(ctx, `🐟 ${G.catches} caught`, 782, 39, { size: 18, weight: 800, color: '#bfe8ff' });
  text(ctx, `Night worth ${dayWorth(G)}c`, 912, 39, { size: 17, weight: 800, color: '#9fe8b8' });
  button(G, ctx, 1108, 22, 66, 34, 'Shop', 'shop');
  button(G, ctx, 1182, 22, 66, 34, isMuted() ? 'Muted' : 'Sound', 'mute');

  // Spot + bait selectors, left under the bar.
  SPOTS.forEach((s, i) => {
    button(G, ctx, 14 + i * 152, 72, 144, 30, `${s.key} ${s.name}`, `spot:${i}`, { active: G.spotIdx === i, size: 13.5 });
  });
  const bait = baitDef(G);
  const baitCount = G.baitId === 'worm' ? '∞' : G.bait[G.baitId];
  button(G, ctx, 14, 108, 216, 30, `Bait: ${bait.name} (${baitCount})  [Q]`, 'bait', { size: 13.5 });
  button(G, ctx, 238, 108, 96, 30, 'Log [L]', 'log', { size: 13.5 });
  button(G, ctx, 342, 108, 96, 30, 'Help [H]', 'help', { size: 13.5 });

  // Message toast, kept clear of the spot buttons on the left.
  if (G.message && G.time < G.messageUntil && G.mode !== 'title') {
    const w = Math.min(700, Math.max(320, G.message.length * 8.8));
    panel(ctx, 1266 - w, 72, w, 38, 'rgba(10,18,38,0.85)');
    text(ctx, G.message, 1266 - w / 2, 92, { size: 15.5, align: 'center', weight: 700 });
  }

  // Bottom hint line, contextual.
  const hints = {
    aim: '←/→ aim · HOLD Space or mouse to charge, release to cast · 1/2/3 spot · Q bait · B shop',
    charge: 'Release to cast! Further = deeper water, bigger fish.',
    cast: '…',
    wait: 'Wait for the bobber to plunge and the ! — nibbles are lies. Striking early scares it.',
    bite: 'NOW! Press Space or click to strike!',
    reel: 'HOLD to reel · release when it surges (splash + shaking) or the line snaps',
    caught: 'Press Space to keep fishing',
    title: '', end: '',
  };
  if (hints[G.mode]) {
    panel(ctx, (W - 860) / 2, H - 46, 860, 34, 'rgba(8,14,30,0.66)');
    text(ctx, hints[G.mode], W / 2, H - 28, { size: 15, align: 'center', weight: 600, color: '#cfe2f5' });
  }

  // Charge power meter.
  if (G.mode === 'charge') {
    bar(ctx, W / 2 - 190, H - 96, 380, 24, G.power / 100,
      G.power > 82 ? '#ff9a5a' : '#ffd166', `POWER ${Math.round(G.power)}%`);
  }

  // Reel fight meters.
  if (G.mode === 'reel' && G.hooked) {
    const h = G.hooked;
    panel(ctx, W / 2 - 270, 156, 540, 86, 'rgba(10,18,38,0.85)');
    const surgeLabel = h.state === 'surge' ? '⚠ IT SURGES — EASE OFF!' : h.state === 'telegraph' ? 'It is gathering itself…' : 'Reel it in!';
    text(ctx, surgeLabel, W / 2, 176, {
      size: 17, align: 'center', weight: 900,
      color: h.state === 'surge' ? '#ff9a8a' : h.state === 'telegraph' ? '#ffd166' : '#bfe8ff',
    });
    bar(ctx, W / 2 - 240, 190, 480, 18, h.progress / 100, '#5ad68a', `REELING ${Math.round(h.progress)}%`);
    bar(ctx, W / 2 - 240, 214, 480, 18, h.tension / 100,
      h.tension > 78 ? '#ff5a4a' : h.tension > 52 ? '#ffb84d' : '#6ec3ff',
      `LINE TENSION ${Math.round(h.tension)}%${h.tension > 78 ? ' — ABOUT TO SNAP!' : ''}`);
  }
}

function drawTitle(G, ctx) {
  ctx.fillStyle = 'rgba(6,10,26,0.34)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 330, 118, 660, 300, 'rgba(10,18,40,0.9)');
  text(ctx, '☾  MOONLIT CAST  ☽', W / 2, 172, { size: 46, align: 'center', weight: 900, color: '#ffe9b0' });
  text(ctx, 'One night. One lake. How much is the dark worth?', W / 2, 212, { size: 18, align: 'center', weight: 600, color: '#cfe2f5' });
  const lines = [
    'Aim with ←/→ or the mouse, HOLD to charge, release to cast.',
    'Wait out the nibbles — strike only when the bobber plunges.',
    'Reel against the tension: hold to gain, ease off on the surge.',
    'Sell the creel, buy glow grubs and better gear, chase the',
    'Moonfin Koi at midnight. Dawn ends the night at 06:00.',
  ];
  lines.forEach((l, i) => text(ctx, l, W / 2, 252 + i * 27, { size: 16.5, align: 'center', weight: 550, color: '#eaf2fb' }));
  const pulse = 0.75 + Math.sin(G.time * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  text(ctx, 'Press SPACE or click to start fishing', W / 2, 398, { size: 19, align: 'center', weight: 900, color: '#ffd166' });
  ctx.globalAlpha = 1;
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(6,10,26,0.55)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 170, H / 2 - 70, 340, 140);
  text(ctx, 'PAUSED', W / 2, H / 2 - 26, { size: 34, align: 'center', weight: 900, color: '#ffe9b0' });
  text(ctx, 'P or Esc to resume · R restart night', W / 2, H / 2 + 20, { size: 15, align: 'center', color: '#cfe2f5' });
}

export { RARITY_COLORS };
