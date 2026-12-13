// main.js — bootstrap: canvas fit, the frame loop, restart, and the
// ?shot= screenshot scenes. Game rules live in world.js, paint in render.js.

import { VIEW } from './config.js';
import { newNight, update } from './world.js';
import { render } from './render.js';
import { renderOverlays } from './panels.js';
import { makeInput } from './input.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = params.has('seed') ? Number(params.get('seed')) : (Math.random() * 1e9) | 0;
let G = newNight(seed);
if (params.has('shot')) applyShot(G, params.get('shot'));

let input = null;
function restart() {
  const keepShot = G.shotFreeze;
  G = newNight((Math.random() * 1e9) | 0);
  G.mode = 'aim';
  if (keepShot) G.shotFreeze = false;
  input = makeInput(G, canvas, { restart });
}
input = makeInput(G, canvas, { restart });

function fitCanvas() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

let last = performance.now();
let announced = '';
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  input.poll(dt);
  update(G, dt, input);

  // Letterbox the 1280x720 stage into whatever window we get.
  const scale = Math.min(canvas.width / VIEW.w, canvas.height / VIEW.h);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0a1226';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale,
    (canvas.width - VIEW.w * scale) / 2, (canvas.height - VIEW.h * scale) / 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, VIEW.w, VIEW.h);
  ctx.clip();
  G.buttons = [];
  render(G, ctx);
  renderOverlays(G, ctx);
  ctx.restore();

  const line = `${G.mode}: ${G.catches} caught, ${G.coins} coins`;
  if (line !== announced) { announced = line; status.textContent = line; }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
