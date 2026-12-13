# Moonlit Cast

[![make.fun](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/WaterRainCat/moonlit-cast/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/WaterRainCat/moonlit-cast/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

One night. One lake. How much is the dark worth?

**Moonlit Cast** is a complete night-fishing game in plain static files — no
build step, no network, no libraries. You fish a moonlit lake from dusk
(18:00) to dawn (06:00) in a side-on cross-section: the sky, the dock and
the angler above the waterline, the whole fish school swimming below it.

## How to run

```sh
node serve.ts        # then open http://localhost:8080
```

Any static file server pointed at `game/` works just as well.

## How to play

- **Aim** with ←/→, A/D, or the mouse. The dotted arc and ring show where
  the cast lands: shallows, mid-water, or the deep.
- **Cast**: hold Space or the mouse button to charge power, release to cast.
  Further casts reach deeper water and bigger fish.
- **Wait**: nibbles dip the bobber — they are lies. Strike (Space / click)
  only when the bobber plunges and the **!** appears. Striking early scares
  the fish; striking late loses it.
- **Reel**: hold to gain line, but watch the tension meter. The fish
  telegraphs a surge (splash, shaking, warning) — ease off or the line snaps.
- **Spots**: `1` Reed Shallows, `2` Moonlit Deep, `3` Old Stone Pier. Each
  holds different species.
- **Bait**: `Q` cycles earthworms (free), glow grubs and silver spoons.
  Bait, zone and the hour decide who bites — the Moonfin Koi only rises at
  midnight, and the Old Grandfather Carp is down in the deep.
- **Shop & log**: `B` / `L` opens the Lantern Dock. Sell the creel, buy bait,
  upgrade line, reel and rod. The log shows every catch and what the night
  is worth so far.
- `P` pause, `M` mute, `H` help, `R` restart the night.

Nine original species (Ember Minnow to Lantern Catfish), a full night clock
with dusk/midnight/dawn behaviour, synthesized WebAudio sound (water,
crickets, bite plip, reel clicks, catch chime), and a dawn summary that
totals what the night was worth.

## Layout

- `game/index.html` — the page; `game/src/` holds one-job ES modules:
  `config.js` (species/spots/bait/gear tables), `world.js` (rules and the
  cast–bite–reel loop), `render.js` (lake, angler, HUD), `fish-art.js`
  (procedural species portraits), `panels.js` (shop, log, help, dawn),
  `input.js`, `audio.js`, `shots.js` (deterministic screenshot scenes),
  `ui.js`, `random.js`, `main.js`.
- `main.ts` hands the entry in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` via the vendored `vendor/makefun-game.ts`.
- `screenshots/` — real browser renders via `?shot=cover|bite|shop|end`.

MIT licensed. All art, names and sounds are original and drawn/synthesized
in code.
