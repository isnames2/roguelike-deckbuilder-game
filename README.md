# Glimmerdeep Delve — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/isnames2/roguelike-deckbuilder-game/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/isnames2/roguelike-deckbuilder-game/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

Descend into the crystal Hollow, one card at a time. **Glimmerdeep Delve** is an
original roguelike deckbuilder: draw a hand, spend energy, outplay enemies
that show their intent before they strike, draft new cards after every fight,
and climb a branching map of battles, elites, campfires, treasure and shops —
nine floors down to the Hollow King.

## How to play

- Open `game/index.html` in a desktop browser (or serve `game/` with any
  static server). No network, no build step.
- **Click a card** to select it, then **click an enemy** to strike it. Cards
  that hit everyone or help you play at once on a second click.
- **Keys 1–7** play cards, **E** ends the turn, **M** mutes the sound.
- Enemies show their intent above their heads: ⚔ attack, 🛡 block,
  ▲ strength, Weak, Vulnerable, ✚ heal. Plan around it.
- After a fight, pick 1 of 3 cards for your deck (or skip). At a campfire,
  heal 18 HP or upgrade a card. At the Lantern Market, spend gold on cards
  or pay 50 gold to remove one.
- Beat the Hollow King on floor 9 to win the run.

## Files

- `game/index.html` — the game page (classic scripts, no modules, no network)
- `game/src/rng.js` — seeded RNG (mulberry32)
- `game/src/cards.js` — the 18 cards (common / uncommon / rare)
- `game/src/deck.js` — draw pile, hand, discard, exhaust
- `game/src/enemies.js` — the Hollow's creatures and their intents
- `game/src/map.js` — the branching 9-floor map
- `game/src/combat.js` — the battle state machine
- `game/src/audio.js` — WebAudio synth sounds (no audio files)
- `game/src/render.js` — every screen, drawn on canvas
- `game/src/game.js` — state machine, input, main loop
- `game/src/main.js` — boot
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes `dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## Build the hand-in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots live in `screenshots/` (the first by name is the cover). For
repeatable demo shots, open the game with `?shot=title|map|battle|boss|victory`
and an optional `&seed=N`.

MIT licensed. Built for the make.fun bounty above.
