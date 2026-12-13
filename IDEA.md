# Moonlit Cast — idea

A fishing game you can read in one frame. The lake is a cross-section:
moon, dock and angler above the waterline; the living fish school, the
sinking lure and the hooked fish below it. Nothing is hidden behind a
menu — the bite, the fight and the value of the night are all on screen.

The loop is the real rhythm of fishing, compressed into one night
(18:00 → 06:00, five minutes):

1. **Choose where and how**: three spots, three cast zones, three baits,
   and a clock that changes who is awake. Dusk is minnows and perch;
   midnight is when the Moonfin Koi and the Lantern Catfish move; dawn
   brings the Glass Pike. Placement and timing are the strategy.
2. **Read the bite**: nibbles are lies that dip the bobber; only the
   plunge with the "!" is a strike. Mashing scares the fish away.
3. **Fight the tension**: hold to reel, but the fish telegraphs its
   surges — splash, shaking, a warning line — and holding through a
   surge snaps the line. Reading beats mashing.
4. **Count the night**: every catch lands in the log with species,
   weight, hour and coin value; the creel sells at the Lantern Dock
   shop for bait and gear (braided line, smooth reel, willow rod) that
   visibly change the next fight. The HUD always shows what the night
   is worth, and dawn totals it.

Originality: all nine species, the lake, the angler and every sound are
invented and procedural — canvas-drawn fish with species patterns (gold
crescent koi, lantern-lured catfish, starbelly trout) and WebAudio
synthesis (water wash, crickets, plips, reel clicks). No assets, no
libraries, no network.

Screenshots are deterministic scenes (`?shot=cover|bite|shop|end`) that
build real mid-game states through the same code paths as play: a koi on
the line at midnight, the strike moment at dusk, the catch log, and the
dawn summary.
