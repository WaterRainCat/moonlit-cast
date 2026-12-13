// ui.js — shared drawing helpers and the clickable-button registry.
// Every frame the renderers push buttons into G.buttons; input.js hit-tests.

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function panel(ctx, x, y, w, h, fill = 'rgba(10,18,38,0.88)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(160,195,235,0.35)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

export function text(ctx, str, x, y, { size = 16, color = '#eaf2fb', weight = 600, align = 'left', font = 'system-ui, sans-serif' } = {}) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Draws a button and registers its hit area. Returns nothing; input.js
// dispatches the action string.
export function button(G, ctx, x, y, w, h, label, action, { active = false, disabled = false, size = 15 } = {}) {
  roundRect(ctx, x, y, w, h, 9);
  ctx.fillStyle = disabled ? 'rgba(70,85,110,0.5)' : active ? 'rgba(255,209,102,0.92)' : 'rgba(38,64,105,0.92)';
  ctx.fill();
  ctx.strokeStyle = active ? '#ffe9b0' : 'rgba(160,195,235,0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, {
    size, align: 'center', weight: 700,
    color: disabled ? '#8fa3bd' : active ? '#2a1f05' : '#eaf2fb',
  });
  if (!disabled) G.buttons.push({ x, y, w, h, action });
}

export function bar(ctx, x, y, w, h, frac, fill, label, labelColor = '#eaf2fb') {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(8,14,30,0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,210,245,0.4)';
  ctx.lineWidth = 1;
  ctx.stroke();
  if (frac > 0.01) {
    roundRect(ctx, x + 2, y + 2, (w - 4) * Math.min(1, frac), h - 4, (h - 4) / 2);
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (label) text(ctx, label, x + w / 2, y + h / 2 + 1, { size: 13, align: 'center', weight: 800, color: labelColor });
}
