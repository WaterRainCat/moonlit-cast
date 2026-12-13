// fish-art.js — every fish is drawn from its species table: body plan,
// tail and fin shapes, then its pattern. No images anywhere in the game.
// drawFish(ctx, sp, x, y, len, dir, t, opts) — dir 1 faces right, -1 left;
// opts: { silhouette, alpha, thrash, glow } for shadows and the hooked fight.

const PLANS = {
  minnow:  { h: 0.30, tail: 0.26, snout: 0.55, fin: 0.5 },
  perch:   { h: 0.42, tail: 0.30, snout: 0.6,  fin: 1.0 },
  dace:    { h: 0.30, tail: 0.34, snout: 0.55, fin: 0.5 },
  trout:   { h: 0.34, tail: 0.32, snout: 0.62, fin: 0.6 },
  eel:     { h: 0.16, tail: 0.10, snout: 0.5,  fin: 0.25 },
  pike:    { h: 0.24, tail: 0.26, snout: 0.85, fin: 0.7 },
  catfish: { h: 0.36, tail: 0.30, snout: 0.95, fin: 0.8 },
  koi:     { h: 0.38, tail: 0.52, snout: 0.7,  fin: 1.3 },
  carp:    { h: 0.44, tail: 0.34, snout: 0.75, fin: 0.9 },
};

export function drawFish(ctx, sp, x, y, len, dir, t, opts = {}) {
  const plan = PLANS[sp.shape] || PLANS.perch;
  const h = len * plan.h;
  const swim = Math.sin(t * 6 + x * 0.01) * (opts.thrash ? 0.55 : 0.14);
  const body = opts.silhouette ? 'rgba(10,24,44,0.85)' : sp.body;
  const belly = opts.silhouette ? 'rgba(10,24,44,0.85)' : sp.belly;
  const fin = opts.silhouette ? 'rgba(10,24,44,0.8)' : sp.fin;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.globalAlpha = opts.alpha ?? 1;
  if (opts.glow && !opts.silhouette) { ctx.shadowColor = sp.fin; ctx.shadowBlur = 18; }

  // Tail, wagging from the peduncle.
  const tailLen = len * plan.tail;
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  const wag = swim * h * 0.9;
  if (sp.shape === 'koi') { // flowing veil tail
    ctx.bezierCurveTo(-len * 0.42 - tailLen * 0.7, -h * 0.9 + wag, -len * 0.42 - tailLen, -h * 0.2 + wag * 1.4, -len * 0.42 - tailLen * 0.92, wag * 1.2);
    ctx.bezierCurveTo(-len * 0.42 - tailLen, h * 0.5 + wag, -len * 0.42 - tailLen * 0.6, h * 0.8 + wag * 0.6, -len * 0.42, h * 0.18);
  } else if (sp.shape === 'eel') {
    ctx.bezierCurveTo(-len * 0.6, wag, -len * 0.85, -wag, -len * 0.98, wag * 1.3);
    ctx.bezierCurveTo(-len * 0.85, h * 0.4 - wag, -len * 0.6, h * 0.35 + wag, -len * 0.42, h * 0.2);
  } else {
    ctx.lineTo(-len * 0.42 - tailLen, -h * 0.62 + wag);
    ctx.quadraticCurveTo(-len * 0.42 - tailLen * 0.55, wag * 0.5, -len * 0.42 - tailLen, h * 0.62 + wag);
    ctx.closePath();
  }
  ctx.fill();

  // Body: a tapered lens, fuller toward the head.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, body); grad.addColorStop(0.62, body); grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.34, -h * 0.52, -len * 0.1, -h * 0.5, -len * 0.44, -h * 0.1);
  ctx.bezierCurveTo(-len * 0.46, 0, -len * 0.46, h * 0.08, -len * 0.44, h * 0.14);
  ctx.bezierCurveTo(-len * 0.08, h * 0.52, len * 0.32, h * 0.5, len * 0.5, 0);
  ctx.fill();

  if (!opts.silhouette) drawPattern(ctx, sp, len, h, t);

  // Dorsal + pectoral fins.
  ctx.fillStyle = fin;
  ctx.globalAlpha = (opts.alpha ?? 1) * 0.92;
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -h * 0.44);
  ctx.quadraticCurveTo(-len * 0.02, -h * (0.44 + 0.42 * plan.fin), -len * 0.24, -h * 0.4);
  ctx.quadraticCurveTo(-len * 0.04, -h * 0.34, len * 0.16, -h * 0.44);
  ctx.fill();
  const flap = Math.sin(t * 7 + x * 0.02) * 0.25;
  ctx.beginPath();
  ctx.moveTo(len * 0.18, h * 0.18);
  ctx.quadraticCurveTo(len * 0.02, h * (0.62 + flap), -len * 0.12, h * 0.55);
  ctx.quadraticCurveTo(len * 0.02, h * 0.3, len * 0.18, h * 0.18);
  ctx.fill();
  ctx.globalAlpha = opts.alpha ?? 1;

  // Gill curve and eye.
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(20,30,50,0.35)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.22, 0, h * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#101826';
    ctx.beginPath(); ctx.arc(len * 0.36, -h * 0.13, Math.max(1.6, len * 0.028), 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath(); ctx.arc(len * 0.37, -h * 0.16, Math.max(0.7, len * 0.01), 0, Math.PI * 2); ctx.fill();
    // Mouth, opening when it thrashes on the line.
    ctx.strokeStyle = 'rgba(20,30,50,0.55)';
    ctx.beginPath();
    const open = opts.thrash ? h * 0.14 : h * 0.03;
    ctx.moveTo(len * 0.5, -open * 0.4);
    ctx.quadraticCurveTo(len * 0.44, open, len * 0.5, open);
    ctx.stroke();
  }

  if (sp.shape === 'catfish') drawWhiskers(ctx, len, h, t, fin);
  ctx.restore();
}

function drawWhiskers(ctx, len, h, t, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.2, len * 0.014);
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(len * 0.47, s * h * 0.08);
    ctx.quadraticCurveTo(len * 0.72, s * h * 0.3 + Math.sin(t * 3 + s) * 2, len * 0.86, s * h * 0.52);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(len * 0.46, s * h * 0.14);
    ctx.quadraticCurveTo(len * 0.64, s * h * 0.44, len * 0.72, s * h * 0.72);
    ctx.stroke();
  }
  // The lantern: a glowing lure bud above the head.
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(len * 0.34, -h * 0.4);
  ctx.quadraticCurveTo(len * 0.5, -h * 0.85, len * 0.66, -h * 0.78);
  ctx.stroke();
  const pulse = 0.75 + Math.sin(t * 4) * 0.25;
  ctx.save();
  ctx.shadowColor = '#ffd98a'; ctx.shadowBlur = 22 * pulse;
  ctx.fillStyle = '#ffe9b0';
  ctx.beginPath(); ctx.arc(len * 0.66, -h * 0.78, Math.max(2.5, len * 0.035), 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPattern(ctx, sp, len, h, t) {
  ctx.save();
  ctx.beginPath(); // clip to the body lens
  ctx.moveTo(len * 0.5, 0);
  ctx.bezierCurveTo(len * 0.34, -h * 0.52, -len * 0.1, -h * 0.5, -len * 0.44, -h * 0.1);
  ctx.bezierCurveTo(-len * 0.44, h * 0.14, -len * 0.08, h * 0.52, len * 0.32, h * 0.5);
  ctx.quadraticCurveTo(len * 0.46, h * 0.3, len * 0.5, 0);
  ctx.clip();
  switch (sp.pattern) {
    case 'stripe':
      ctx.fillStyle = 'rgba(255,240,200,0.75)';
      ctx.fillRect(-len * 0.45, -h * 0.07, len * 0.95, h * 0.14);
      break;
    case 'bars':
      ctx.fillStyle = 'rgba(38,58,32,0.55)';
      for (let i = 0; i < 5; i++) ctx.fillRect(len * (0.26 - i * 0.16), -h * 0.55, len * 0.07, h * 1.1);
      break;
    case 'shine':
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-len * 0.45, -h * 0.34, len * 0.95, h * 0.16);
      ctx.fillStyle = 'rgba(120,180,220,0.45)';
      ctx.fillRect(-len * 0.45, h * 0.05, len * 0.95, h * 0.12);
      break;
    case 'stars':
      ctx.fillStyle = 'rgba(255,244,190,0.95)';
      for (let i = 0; i < 14; i++) {
        const px = -len * 0.4 + ((i * 37) % 80) / 100 * len;
        const py = -h * 0.35 + ((i * 53) % 70) / 100 * h;
        star(ctx, px, py, Math.max(1.6, len * 0.02));
      }
      break;
    case 'velvet':
      ctx.fillStyle = 'rgba(190,170,255,0.28)';
      ctx.fillRect(-len * 0.5, -h * 0.5, len, h * 0.34);
      break;
    case 'glass':
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      for (let i = 0; i < 9; i++) {
        ctx.beginPath();
        ctx.ellipse(-len * 0.36 + i * len * 0.1, (i % 2 ? -1 : 1) * h * 0.16, len * 0.035, h * 0.1, 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'lantern':
      ctx.fillStyle = 'rgba(255,217,138,0.85)';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.34 + i * len * 0.12, Math.sin(i * 2.1) * h * 0.18, Math.max(1.8, len * 0.022), 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    case 'moon': {
      // A gold crescent on the flank, plus drifting ink-gold patches.
      ctx.fillStyle = 'rgba(232,176,76,0.8)';
      ctx.beginPath(); ctx.ellipse(-len * 0.18, -h * 0.16, len * 0.13, h * 0.3, 0.4, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(len * 0.2, h * 0.2, len * 0.1, h * 0.24, -0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#e8b04c';
      ctx.beginPath(); ctx.arc(len * 0.02, -h * 0.05, h * 0.3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = sp.body;
      ctx.beginPath(); ctx.arc(len * 0.02 + h * 0.16, -h * 0.14, h * 0.26, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'scales':
      ctx.strokeStyle = 'rgba(60,42,18,0.4)';
      ctx.lineWidth = Math.max(1, len * 0.01);
      for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.36 + i * len * 0.11 + (r % 2) * len * 0.05, -h * 0.26 + r * h * 0.26, len * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
      break;
  }
  ctx.restore();
}

function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const rad = i % 2 ? r * 0.4 : r;
    const px = x + Math.cos(ang) * rad, py = y + Math.sin(ang) * rad;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
