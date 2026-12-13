// input.js — keyboard and mouse. Translates events into world actions and
// dispatches the buttons the renderers registered this frame.

import { pressDown, pressUp, setSpot, cycleBait, sellAll, buyBait, buyGear } from './world.js';
import { ensureAudio, setMuted, isMuted, sfx } from './audio.js';
import { clamp } from './random.js';

export function makeInput(G, canvas, hooks) {
  const input = { held: false, keys: new Set() };

  const toGame = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * 1280,
      y: ((e.clientY - r.top) / r.height) * 720,
    };
  };

  function dispatch(action) {
    if (action.startsWith('spot:')) setSpot(G, Number(action.slice(5)));
    else if (action.startsWith('tab:')) { G.overlay = action.slice(4); sfx.ui(); }
    else if (action.startsWith('buy-bait:')) buyBait(G, action.slice(9));
    else if (action.startsWith('buy-gear:')) buyGear(G, action.slice(9));
    else if (action === 'shop') { G.overlay = G.overlay === 'shop' ? null : 'shop'; sfx.ui(); }
    else if (action === 'log') { G.overlay = G.overlay === 'log' ? null : 'log'; sfx.ui(); }
    else if (action === 'help') { G.overlay = G.overlay === 'help' ? null : 'help'; sfx.ui(); }
    else if (action === 'close-overlay') { G.overlay = null; sfx.ui(); }
    else if (action === 'bait') cycleBait(G);
    else if (action === 'sell') sellAll(G);
    else if (action === 'mute') setMuted(!isMuted());
    else if (action === 'dismiss-catch') pressDown(G);
    else if (action === 'restart') hooks.restart();
  }

  canvas.addEventListener('pointermove', (e) => {
    const p = toGame(e);
    if (G.mode === 'aim' || G.mode === 'charge') {
      // Mouse height steers the cast angle.
      G.angle = clamp(70 - (p.y / 720) * 46, 24, 70);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    ensureAudio();
    const p = toGame(e);
    const hit = [...G.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (hit) { dispatch(hit.action); return; }
    if (G.overlay) return;
    input.held = true;
    pressDown(G);
  });

  const release = () => {
    if (input.held) { input.held = false; pressUp(G); }
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (e) => {
    if (e.repeat) { if (e.code === 'Space') e.preventDefault(); return; }
    ensureAudio();
    input.keys.add(e.code);
    switch (e.code) {
      case 'Space': case 'Enter':
        e.preventDefault();
        if (!input.held && !G.overlay) { input.held = true; pressDown(G); }
        break;
      case 'Digit1': setSpot(G, 0); break;
      case 'Digit2': setSpot(G, 1); break;
      case 'Digit3': setSpot(G, 2); break;
      case 'KeyQ': case 'KeyE': cycleBait(G); break;
      case 'KeyB': dispatch('shop'); break;
      case 'KeyL': dispatch('log'); break;
      case 'KeyH': dispatch('help'); break;
      case 'KeyM': setMuted(!isMuted()); break;
      case 'KeyP': if (!G.overlay) G.paused = !G.paused; break;
      case 'Escape':
        if (G.overlay) G.overlay = null;
        else G.paused = !G.paused;
        break;
      case 'KeyR': hooks.restart(); break;
      case 'ArrowLeft': case 'KeyA': G.angle = clamp(G.angle - 3, 24, 70); break;
      case 'ArrowRight': case 'KeyD': G.angle = clamp(G.angle + 3, 24, 70); break;
    }
  });

  window.addEventListener('keyup', (e) => {
    input.keys.delete(e.code);
    if (e.code === 'Space' || e.code === 'Enter') release();
  });

  // Held arrow keys keep steering the aim.
  input.poll = (dt) => {
    if (G.mode !== 'aim' && G.mode !== 'charge') return;
    if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) G.angle = clamp(G.angle - dt * 34, 24, 70);
    if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) G.angle = clamp(G.angle + dt * 34, 24, 70);
  };

  return input;
}
