// world.js — the night itself: state, the cast-wait-bite-reel loop, the
// fish school, the log and the shop economy. No drawing happens here.

import { VIEW, NIGHT_SECONDS, START_COINS, SPECIES, SPOTS, BAITS, GEAR, speciesById, phaseOf, clockLabel } from './config.js';
import { makeRng, clamp, lerp } from './random.js';
import { sfx } from './audio.js';

export const ROD_TIP = { x: 318, y: 168 };
export const DOCK_X = 330;

export function newNight(seed = (Math.random() * 1e9) | 0) {
  const rng = makeRng(seed);
  const G = {
    rng, seed, time: 0, nightT: 0.04, mode: 'title', overlay: null, paused: false,
    coins: START_COINS, spotIdx: 1, baitId: 'worm',
    bait: { worm: Infinity, grub: 3, spoon: 2 },
    gear: { line: 0, reel: 0, rod: 0 },
    angle: 46, power: 0, powerDir: 1,
    bobber: null, castAnim: null, lure: null,
    waitT: 0, biteAt: 0, nibbles: [], biteWindow: 0, biter: null,
    hooked: null, lastCatch: null, caughtT: 0,
    log: [], casts: 0, catches: 0, escaped: 0, snapped: 0, bestKg: 0,
    school: [], ripples: [], particles: [], floaters: [],
    message: '', messageUntil: 0, buttons: [], pendingEnd: false, shotFreeze: false,
    reelClickT: 0, strainT: 0,
  };
  seedSchool(G);
  return G;
}

export const spot = (G) => SPOTS[G.spotIdx];
export const baitDef = (G) => BAITS.find((b) => b.id === G.baitId);
export const phase = (G) => phaseOf(G.nightT);
export const unsoldValue = (G) => G.log.filter((e) => !e.sold).reduce((s, e) => s + e.value, 0);
export const dayWorth = (G) => G.coins + unsoldValue(G);
export function zoneOf(x) { return x < 640 ? 'shallow' : x < 940 ? 'mid' : 'deep'; }

function say(G, text, secs = 2.6) { G.message = text; G.messageUntil = G.time + secs; }

function seedSchool(G) {
  G.school = [];
  const pool = Object.keys(spot(G).weights);
  for (let i = 0; i < 11; i++) {
    const sp = speciesById(G.rng.pick(pool));
    G.school.push({
      sp, x: G.rng.range(380, 1240), y: G.rng.range(VIEW.waterY + 70, 650),
      len: Math.min(188, fishLength(sp, G.rng.range(sp.kg[0], sp.kg[1]))),
      dir: G.rng.chance(0.5) ? 1 : -1, speed: G.rng.range(14, 42),
      phase: G.rng.range(0, 9), interest: 0,
    });
  }
}

export function fishLength(sp, kg) {
  return clamp(44 + Math.cbrt(kg) * 92, 52, 300);
}

// Where a cast at this angle/power lands. Rod upgrades stretch the range.
export function castTarget(G, angle = G.angle, power = G.power) {
  const reach = 560 + G.gear.rod * 90;
  const dist = (power / 100) * reach * Math.sin((angle * Math.PI) / 180) * 1.55;
  return clamp(ROD_TIP.x + 60 + dist, 400, 1230);
}

// ---- player actions (called from input.js) -------------------------------

export function pressDown(G) {
  if (G.mode === 'title') { G.mode = 'aim'; say(G, 'Hold SPACE or mouse to charge your cast.'); return; }
  if (G.mode === 'end' || G.overlay || G.paused) return;
  if (G.mode === 'aim') { G.mode = 'charge'; G.power = 0; G.powerDir = 1; }
  else if (G.mode === 'wait') scareFish(G, 'Too soon — you scared it off!');
  else if (G.mode === 'bite') hookFish(G);
  else if (G.mode === 'caught' && G.caughtT > 0.5) dismissCatch(G);
}

export function pressUp(G) {
  if (G.mode === 'charge' && !G.overlay && !G.paused) releaseCast(G);
}

export function setSpot(G, idx) {
  if (idx === G.spotIdx || !['aim', 'title'].includes(G.mode)) return;
  G.spotIdx = idx;
  seedSchool(G);
  sfx.ui();
  say(G, `${spot(G).name} — ${spot(G).blurb}`);
}

export function cycleBait(G) {
  const order = BAITS.map((b) => b.id);
  let i = order.indexOf(G.baitId);
  for (let n = 0; n < 3; n++) {
    i = (i + 1) % 3;
    if (G.bait[order[i]] > 0) { G.baitId = order[i]; break; }
  }
  sfx.ui();
  say(G, `Bait: ${baitDef(G).name}${G.baitId === 'worm' ? '' : ` (${G.bait[G.baitId]} left)`}`);
}

function releaseCast(G) {
  if (G.bait[G.baitId] <= 0) { G.baitId = 'worm'; }
  if (G.baitId !== 'worm') G.bait[G.baitId]--;
  const tx = castTarget(G);
  G.mode = 'cast';
  G.casts++;
  G.castAnim = { t: 0, dur: 0.55 + G.power / 160, from: { ...ROD_TIP }, to: { x: tx, y: VIEW.waterY } };
  G.bobber = { x: ROD_TIP.x, y: ROD_TIP.y };
  sfx.cast();
}

function landCast(G) {
  const x = G.castAnim.to.x;
  const zone = zoneOf(x);
  const depthY = VIEW.waterY + (zone === 'shallow' ? 90 : zone === 'mid' ? 190 : 300) * spot(G).depth;
  G.bobber = { x, y: VIEW.waterY };
  G.lure = { x, y: VIEW.waterY + 6, targetY: Math.min(depthY, 668) };
  G.castAnim = null;
  G.mode = 'wait';
  G.waitT = 0;
  const speed = baitDef(G).biteSpeed;
  G.biteAt = G.rng.range(2.6, 7.5) / speed;
  G.nibbles = [0.35, 0.62, 0.85].filter(() => G.rng.chance(0.75)).map((f) => G.biteAt * f * G.rng.range(0.85, 1.1));
  G.biter = pickBiter(G, zone);
  splash(G, x, VIEW.waterY, 14);
  sfx.splash(false);
  say(G, `${zone === 'shallow' ? 'Shallows' : zone === 'mid' ? 'Mid-water' : 'The deep'}… wait for the bite.`, 2.2);
}

// Who is down there: spot table, filtered by zone, time of night and bait.
function pickBiter(G, zone) {
  const ph = phase(G);
  const pairs = [];
  for (const [id, w] of Object.entries(spot(G).weights)) {
    const sp = speciesById(id);
    let weight = w;
    weight *= sp.zones.includes(zone) ? 2.2 : 0.25;
    weight *= sp.times.includes(ph) ? 2.4 : 0.18;
    weight *= sp.bait.includes(G.baitId) ? 1.8 : 0.45;
    if (sp.rarity === 'rare' || sp.rarity === 'legendary') weight *= 1 + baitDef(G).rareBoost;
    pairs.push([sp, weight]);
  }
  const sp = G.rng.weighted(pairs);
  const kg = sp.kg[0] + (sp.kg[1] - sp.kg[0]) * Math.pow(G.rng.next(), 1.55);
  return { sp, kg, value: Math.max(1, Math.round(kg * sp.value * G.rng.range(0.9, 1.15))) };
}

function scareFish(G, text) {
  G.escaped++;
  splash(G, G.bobber.x, VIEW.waterY, 10);
  sfx.escape();
  say(G, text);
  resetLine(G);
}

function hookFish(G) {
  const { sp, kg, value } = G.biter;
  G.mode = 'reel';
  G.hooked = {
    sp, kg, value, x: G.bobber.x, y: VIEW.waterY + 46,
    progress: 4, tension: 18, state: 'calm', stateT: G.rng.range(1.4, 2.6),
    startX: G.bobber.x, jumps: 0,
  };
  splash(G, G.bobber.x, VIEW.waterY, 26);
  sfx.hook(); sfx.splash(true);
  say(G, `Hooked! Something ${kg > 2 ? 'heavy' : kg > 0.8 ? 'strong' : 'lively'} — hold to reel, ease off when it surges!`, 3);
}

function landFish(G) {
  const h = G.hooked;
  const entry = { sp: h.sp, kg: h.kg, value: h.value, clock: clockLabel(G.nightT), sold: false, spot: spot(G).name };
  G.log.push(entry);
  G.catches++;
  G.bestKg = Math.max(G.bestKg, h.kg);
  G.lastCatch = entry;
  G.mode = 'caught';
  G.caughtT = 0;
  G.hooked = null;
  splash(G, DOCK_X + 40, VIEW.waterY, 30);
  sfx.caught(h.sp.rarity === 'rare' || h.sp.rarity === 'legendary');
  floater(G, DOCK_X + 90, VIEW.waterY - 90, `+1 catch · ${h.value}c`, '#ffd166');
}

function dismissCatch(G) {
  resetLine(G);
  if (G.pendingEnd) endNight(G);
}

function resetLine(G) {
  G.mode = 'aim'; G.bobber = null; G.lure = null; G.biter = null; G.hooked = null; G.power = 0;
}

function endNight(G) {
  G.mode = 'end'; G.overlay = null;
  sfx.dawn();
}

// ---- shop -----------------------------------------------------------------

export function sellAll(G) {
  const total = unsoldValue(G);
  if (!total) { sfx.denied(); say(G, 'Nothing in the creel to sell.'); return; }
  for (const e of G.log) e.sold = true;
  G.coins += total;
  sfx.coin();
  say(G, `Sold the creel for ${total} coins.`);
}

export function buyBait(G, id) {
  const def = BAITS.find((b) => b.id === id);
  const pack = 5, cost = def.price * pack;
  if (!cost || G.coins < cost) { sfx.denied(); return; }
  G.coins -= cost; G.bait[id] += pack;
  sfx.buy();
  say(G, `Bought ${pack} × ${def.name}.`);
}

export function buyGear(G, id) {
  const def = GEAR.find((g) => g.id === id);
  const lvl = G.gear[id];
  if (lvl >= 3 || G.coins < def.prices[lvl]) { sfx.denied(); return; }
  G.coins -= def.prices[lvl]; G.gear[id]++;
  sfx.buy();
  say(G, `${def.name} upgraded to level ${G.gear[id]}.`);
}

// ---- effects ---------------------------------------------------------------

export function splash(G, x, y, n) {
  G.ripples.push({ x, y, r: 6, alpha: 0.8 });
  for (let i = 0; i < n; i++) {
    G.particles.push({
      x, y, vx: G.rng.range(-90, 90), vy: G.rng.range(-190, -40),
      life: G.rng.range(0.35, 0.8), t: 0, r: G.rng.range(1.4, 3.4),
    });
  }
}
export function floater(G, x, y, text, color) {
  G.floaters.push({ x, y, text, color, t: 0 });
}

// ---- per-frame update -------------------------------------------------------

export function update(G, dt, input) {
  if (G.shotFreeze) return;
  G.time += dt;
  updateSchool(G, dt);
  updateEffects(G, dt);
  if (G.paused || G.overlay) return;

  if (!['title', 'end'].includes(G.mode)) {
    G.nightT += dt / NIGHT_SECONDS;
    if (G.nightT >= 1) {
      G.nightT = 1;
      if (['aim', 'charge', 'wait', 'bite', 'cast'].includes(G.mode)) endNight(G);
      else G.pendingEnd = true;
    }
  }

  switch (G.mode) {
    case 'charge':
      G.power += G.powerDir * dt * 95;
      if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
      break;
    case 'cast': {
      const a = G.castAnim;
      a.t += dt / a.dur;
      const t = Math.min(1, a.t);
      G.bobber.x = lerp(a.from.x, a.to.x, t);
      G.bobber.y = lerp(a.from.y, a.to.y, t) - Math.sin(t * Math.PI) * (90 + G.power * 1.1);
      if (a.t >= 1) landCast(G);
      break;
    }
    case 'wait': {
      G.waitT += dt;
      G.lure.y = lerp(G.lure.y, G.lure.targetY, dt * 1.6);
      G.lure.x = G.bobber.x + Math.sin(G.time * 1.3) * 4;
      while (G.nibbles.length && G.waitT >= G.nibbles[0]) {
        G.nibbles.shift();
        G.bobber.dip = 1;
        G.ripples.push({ x: G.bobber.x, y: VIEW.waterY, r: 4, alpha: 0.55 });
        sfx.nibble();
      }
      if (G.bobber.dip) G.bobber.dip = Math.max(0, G.bobber.dip - dt * 3);
      if (G.waitT >= G.biteAt) {
        G.mode = 'bite';
        G.biteWindow = 0.9;
        splash(G, G.bobber.x, VIEW.waterY, 20);
        sfx.bite();
      }
      break;
    }
    case 'bite':
      G.biteWindow -= dt;
      if (G.bobber) G.bobber.dip = 1;
      if (G.biteWindow <= 0) scareFish(G, 'It spat the hook. Gone.');
      break;
    case 'reel':
      updateReel(G, dt, input.held);
      break;
    case 'caught':
      G.caughtT += dt;
      break;
  }
}

function updateReel(G, dt, held) {
  const h = G.hooked;
  h.stateT -= dt;
  if (h.stateT <= 0) {
    if (h.state === 'calm') { h.state = 'telegraph'; h.stateT = 0.55; splash(G, h.x, VIEW.waterY, 8); }
    else if (h.state === 'telegraph') { h.state = 'surge'; h.stateT = G.rng.range(0.8, 1.15); splash(G, h.x, VIEW.waterY, 22); sfx.splash(true); }
    else { h.state = 'calm'; h.stateT = G.rng.range(1.5, 2.7) / (0.7 + h.sp.strength * 0.4); }
  }
  const surging = h.state === 'surge';
  if (held) {
    const reelRate = (13 + G.gear.reel * 4.5) * (surging ? 0.25 : 1) / (0.65 + h.sp.strength * 0.45);
    h.progress += reelRate * dt;
    h.tension += (13 + h.sp.strength * 15 - G.gear.line * 3.2 + (surging ? 30 : 0)) * dt;
    G.reelClickT -= dt;
    if (G.reelClickT <= 0) { G.reelClickT = 0.09; sfx.reelClick(); }
  } else {
    h.tension -= 36 * dt;
    h.progress -= (surging ? 5.5 : 1.6) * dt;
  }
  if (h.tension > 78) {
    G.strainT -= dt;
    if (G.strainT <= 0) { G.strainT = 0.4; sfx.strain(); }
  }
  h.progress = clamp(h.progress, 0, 100);
  h.tension = clamp(h.tension, 0, 100);
  h.x = lerp(h.startX, DOCK_X + 56, h.progress / 100) + (surging ? Math.sin(G.time * 22) * 7 : Math.sin(G.time * 5) * 3);
  h.y = VIEW.waterY + 44 - Math.max(0, Math.sin(G.time * 2.6)) * (h.progress > 72 ? 66 : 20);
  if (G.rng.chance(dt * (surging ? 6 : 1.6))) splash(G, h.x, VIEW.waterY, 5);

  if (h.tension >= 100) {
    G.snapped++; G.escaped++;
    splash(G, h.x, VIEW.waterY, 26);
    sfx.snap();
    say(G, `The line snapped! That ${h.sp.name} keeps your ${baitDef(G).name}.`, 3.2);
    resetLine(G);
    if (G.pendingEnd) endNight(G);
  } else if (h.progress >= 100) {
    landFish(G);
  }
}

function updateSchool(G, dt) {
  const lure = (G.mode === 'wait' || G.mode === 'bite') ? G.lure : null;
  let nearest = null, best = 1e9;
  if (lure) for (const f of G.school) {
    const d = Math.abs(f.x - lure.x) + Math.abs(f.y - lure.y);
    if (d < best) { best = d; nearest = f; }
  }
  for (const f of G.school) {
    f.phase += dt;
    if (lure && f === nearest && G.biter) {
      // The biter closes in on the lure, circling tighter as the bite nears.
      const urgency = G.mode === 'bite' ? 1 : clamp(G.waitT / Math.max(0.1, G.biteAt), 0, 1);
      const orbit = lerp(150, 26, urgency);
      const tx = lure.x + Math.cos(G.time * 1.7 + f.phase) * orbit;
      const ty = lure.y + Math.sin(G.time * 2.3 + f.phase) * orbit * 0.32;
      f.dir = tx >= f.x ? 1 : -1;
      f.x = lerp(f.x, tx, dt * (0.7 + urgency * 1.6));
      f.y = lerp(f.y, clamp(ty, VIEW.waterY + 34, 676), dt * 2);
      f.isBiter = true;
    } else {
      f.isBiter = false;
      f.x += f.dir * f.speed * dt;
      f.y += Math.sin(f.phase * 0.9) * 9 * dt;
      f.y = clamp(f.y, VIEW.waterY + 46, 664);
      if (f.x > 1300) { f.x = 1300; f.dir = -1; }
      if (f.x < 356) { f.x = 356; f.dir = 1; }
    }
  }
}

function updateEffects(G, dt) {
  for (const r of G.ripples) { r.r += dt * 46; r.alpha -= dt * 0.75; }
  G.ripples = G.ripples.filter((r) => r.alpha > 0);
  for (const p of G.particles) {
    p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 620 * dt;
  }
  G.particles = G.particles.filter((p) => p.t < p.life);
  for (const f of G.floaters) { f.t += dt; f.y -= dt * 34; }
  G.floaters = G.floaters.filter((f) => f.t < 2.2);
}
