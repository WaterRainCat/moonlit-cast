// shots.js — deterministic scenes for screenshots: ?shot=cover|bite|shop|end
// Each builds a real mid-game state (same code paths as play) and freezes it,
// so the screenshots are honest renders of the game itself.

import { VIEW, speciesById } from './config.js';
import { splash, floater } from './world.js';

function giveLog(G, entries) {
  G.log = entries.map(([id, kg, value, clock, sold]) => ({
    sp: speciesById(id), kg, value, clock, sold: !!sold, spot: 'Moonlit Deep',
  }));
  G.catches = G.log.length;
  G.bestKg = Math.max(...G.log.map((e) => e.kg));
}

export function applyShot(G, name) {
  G.shotFreeze = true;
  G.time = 7.3;
  if (name === 'cover') {
    // Midnight, a Moonfin Koi on the line, tension high, log already fat.
    G.nightT = 0.5; G.mode = 'reel'; G.spotIdx = 1; G.baitId = 'grub';
    G.coins = 86; G.casts = 9; G.escaped = 2;
    G.gear = { line: 1, reel: 1, rod: 0 };
    giveLog(G, [
      ['perch', 0.62, 14, '19:12', true], ['dace', 0.44, 13, '20:03', true],
      ['trout', 1.48, 62, '22:41', false], ['eel', 1.05, 50, '23:18', false],
      ['catfish', 2.9, 186, '23:52', false],
    ]);
    const sp = speciesById('koi');
    G.hooked = {
      sp, kg: 3.1, value: 372, x: 742, y: VIEW.waterY + 30, startX: 1010,
      progress: 47, tension: 64, state: 'telegraph', stateT: 9,
    };
    splash(G, 742, VIEW.waterY, 26);
    splash(G, 690, VIEW.waterY, 12);
    G.message = 'Hooked! Something heavy — hold to reel, ease off when it surges!';
    G.messageUntil = 99;
  } else if (name === 'bite') {
    // Dusk at the shallows: bobber plunging, perch closing on the lure.
    G.nightT = 0.1; G.mode = 'bite'; G.spotIdx = 0; G.baitId = 'worm';
    G.coins = 44; G.casts = 4;
    giveLog(G, [['minnow', 0.18, 5, '18:37', false], ['perch', 0.55, 12, '18:58', false]]);
    G.bobber = { x: 618, y: VIEW.waterY, dip: 1 };
    G.lure = { x: 618, y: VIEW.waterY + 96, targetY: VIEW.waterY + 96 };
    G.biter = { sp: speciesById('perch'), kg: 0.7, value: 15 };
    const biterFish = G.school[0];
    biterFish.sp = speciesById('perch'); biterFish.len = 118;
    biterFish.x = 560; biterFish.y = VIEW.waterY + 104; biterFish.dir = 1; biterFish.isBiter = true;
    splash(G, 618, VIEW.waterY, 22);
    G.message = 'The bobber plunges — strike now!';
    G.messageUntil = 99;
  } else if (name === 'shop') {
    // The catch log over the lake: what the night is worth, fish by fish.
    G.nightT = 0.58; G.mode = 'aim'; G.spotIdx = 1; G.overlay = 'log';
    G.coins = 132; G.casts = 11; G.escaped = 3; G.snapped = 1;
    G.bait = { worm: Infinity, grub: 4, spoon: 2 };
    G.gear = { line: 1, reel: 1, rod: 1 };
    giveLog(G, [
      ['perch', 0.62, 14, '19:12', true], ['dace', 0.44, 13, '20:03', true],
      ['pike', 1.9, 105, '21:26', true], ['trout', 1.48, 62, '22:41', false],
      ['eel', 1.05, 50, '23:18', false], ['catfish', 2.9, 186, '23:52', false],
      ['koi', 2.2, 264, '00:14', false], ['trout', 0.9, 38, '00:31', false],
    ]);
  } else if (name === 'end') {
    // Dawn summary after a rich night.
    G.nightT = 1; G.mode = 'end'; G.spotIdx = 2;
    G.coins = 214; G.casts = 17; G.escaped = 4; G.snapped = 1;
    giveLog(G, [
      ['perch', 0.62, 14, '19:12', true], ['pike', 2.4, 132, '05:12', false],
      ['catfish', 3.6, 230, '00:48', false], ['koi', 3.1, 372, '00:14', false],
      ['trout', 1.7, 71, '02:20', false], ['eel', 1.3, 62, '01:05', false],
    ]);
    floater(G, 0, -999, '', '#fff'); // keep floaters list shaped like play
    G.floaters = [];
  }
  return G;
}
