// config.js — every tunable table for Moonlit Cast: the lake, the fish, the
// spots, the bait and the gear. Rendering and rules read from here only.

export const VIEW = { w: 1280, h: 720, waterY: 302 };
export const NIGHT_SECONDS = 300;          // one night, dusk 18:00 to dawn 06:00
export const START_COINS = 30;

// Species: shape drives fish-art.js, zones/times/bait drive who bites where.
// value is coins per kilogram; strength drives the reel fight.
export const SPECIES = [
  { id: 'minnow',  name: 'Ember Minnow',       shape: 'minnow',  kg: [0.05, 0.3],  value: 26, strength: 0.25, rarity: 'common',
    body: '#e8a04c', belly: '#f7d9a8', fin: '#c46a2a', pattern: 'stripe', zones: ['shallow'], times: ['dusk', 'dawn'], bait: ['worm', 'grub'] },
  { id: 'perch',   name: 'Reed Perch',         shape: 'perch',   kg: [0.2, 0.9],   value: 22, strength: 0.45, rarity: 'common',
    body: '#7fa653', belly: '#e6e3b8', fin: '#d97b3f', pattern: 'bars', zones: ['shallow', 'mid'], times: ['dusk', 'night', 'dawn'], bait: ['worm', 'grub', 'spoon'] },
  { id: 'dace',    name: 'Silver Dace',        shape: 'dace',    kg: [0.15, 0.7],  value: 30, strength: 0.5, rarity: 'common',
    body: '#b9c9d6', belly: '#f2f6f8', fin: '#7d97a8', pattern: 'shine', zones: ['mid'], times: ['night', 'dawn'], bait: ['spoon', 'worm'] },
  { id: 'trout',   name: 'Starbelly Trout',    shape: 'trout',   kg: [0.5, 2.2],   value: 42, strength: 0.8, rarity: 'uncommon',
    body: '#5d7fa8', belly: '#dfe9f2', fin: '#3d5a7d', pattern: 'stars', zones: ['mid', 'deep'], times: ['night'], bait: ['grub', 'spoon'] },
  { id: 'eel',     name: 'Velvet Eel',         shape: 'eel',     kg: [0.4, 1.8],   value: 48, strength: 0.9, rarity: 'uncommon',
    body: '#4a3f6e', belly: '#8d7fb8', fin: '#2e2650', pattern: 'velvet', zones: ['deep', 'mid'], times: ['night', 'midnight'], bait: ['worm', 'grub'] },
  { id: 'pike',    name: 'Glass Pike',         shape: 'pike',    kg: [0.8, 3.4],   value: 55, strength: 1.15, rarity: 'uncommon',
    body: '#9fc4b8', belly: '#eef7f0', fin: '#5d8a7a', pattern: 'glass', zones: ['mid', 'shallow'], times: ['dawn', 'dusk'], bait: ['spoon'] },
  { id: 'catfish', name: 'Lantern Catfish',    shape: 'catfish', kg: [1.2, 5.0],   value: 64, strength: 1.3, rarity: 'rare',
    body: '#3c4a6b', belly: '#93a5c4', fin: '#28334d', pattern: 'lantern', zones: ['deep'], times: ['midnight', 'night'], bait: ['grub', 'worm'] },
  { id: 'koi',     name: 'Moonfin Koi',        shape: 'koi',     kg: [1.0, 4.2],   value: 120, strength: 1.25, rarity: 'rare',
    body: '#f0e6d2', belly: '#fffaf0', fin: '#e8b04c', pattern: 'moon', zones: ['mid', 'deep'], times: ['midnight'], bait: ['grub'] },
  { id: 'carp',    name: 'Old Grandfather Carp', shape: 'carp',  kg: [4.0, 11.0],  value: 95, strength: 1.9, rarity: 'legendary',
    body: '#8a6b3d', belly: '#d9c08a', fin: '#5f4726', pattern: 'scales', zones: ['deep'], times: ['midnight'], bait: ['grub', 'spoon'] },
];
export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Three places to stand. Each reshapes the water: depth profile, which zones
// a cast can reach, and how the shore is drawn.
export const SPOTS = [
  { id: 'reeds', name: 'Reed Shallows', key: '1', depth: 0.55, blurb: 'Warm shallows. Small fish, quick bites.',
    weights: { minnow: 3, perch: 3, dace: 1, pike: 1 } },
  { id: 'deep', name: 'Moonlit Deep', key: '2', depth: 1.0, blurb: 'The moon pool. Big shapes move below.',
    weights: { dace: 2, trout: 2, eel: 2, catfish: 2, koi: 1.4, carp: 0.5, perch: 1 } },
  { id: 'pier', name: 'Old Stone Pier', key: '3', depth: 0.8, blurb: 'Cracked stone, deep edge, dawn hunters.',
    weights: { perch: 2, pike: 2.4, trout: 1.6, dace: 1.6, eel: 1, koi: 0.6 } },
];

// Bait is spent one per cast. Worms are free forever so a broke angler can
// always fish; the others pull rarer mouths and bite faster.
export const BAITS = [
  { id: 'worm',  name: 'Earthworm',   price: 0,  biteSpeed: 1.0,  rareBoost: 0,    blurb: 'Free, honest, everywhere.' },
  { id: 'grub',  name: 'Glow Grub',   price: 6,  biteSpeed: 1.35, rareBoost: 1.8,  blurb: 'Shines. Night fish cannot resist.' },
  { id: 'spoon', name: 'Silver Spoon', price: 9, biteSpeed: 1.2,  rareBoost: 1.3,  blurb: 'Flashes like a fleeing minnow.' },
];

// Gear upgrades, three levels each, bought at the dock shop.
export const GEAR = [
  { id: 'line', name: 'Braided Line', prices: [40, 90, 180], blurb: 'Tension builds slower; big fish stay on.' },
  { id: 'reel', name: 'Smooth Reel',  prices: [35, 80, 160], blurb: 'Reels faster for the same effort.' },
  { id: 'rod',  name: 'Willow Rod',   prices: [45, 100, 200], blurb: 'Longer casts reach the deep zone.' },
];

export const RARITY_COLORS = { common: '#b9c9d6', uncommon: '#7fd6a4', rare: '#6ec3ff', legendary: '#ffd166' };

// Night clock: 0 = 18:00 dusk, 0.5 = midnight, 1 = 06:00 dawn.
export function phaseOf(nightT) {
  if (nightT < 0.18) return 'dusk';
  if (nightT < 0.38) return 'night';
  if (nightT < 0.62) return 'midnight';
  if (nightT < 0.85) return 'night';
  return 'dawn';
}
export function clockLabel(nightT) {
  const mins = 18 * 60 + nightT * 12 * 60;
  const h = Math.floor(mins / 60) % 24, m = Math.floor(mins % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
