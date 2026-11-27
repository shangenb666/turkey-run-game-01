# Gobble & Bolt

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/shangenb666/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/shangenb666/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A pocket turkey-escape game in the browser: you are **Pardonne-moi**, a plump
Thanksgiving turkey with no intention of becoming dinner. The farmer is right
behind you with his apron on. Sprint down the farm lane, hurdle the hot ovens,
duck the flying carving knives, snatch corn for points — and reach the Freedom
Fence 1,200 metres away before he grabs you or you run out of feathers.

No library, no network, no build step: plain ES modules on a canvas, with
synthesised gobble-and-cluck sound effects.

## How to play

- **SPACE / ↑ / W / click** — jump (press again mid-air for a smaller second hop).
- **↓ / S / hold the lower half of the screen** — duck. Ducking drops you fast
  in mid-air, and a ducking turkey is short enough for a carving knife to sail
  over its head.
- **P / ESC** — pause. **M** — mute.
- Ovens and hay bales are jumped; carving knives are ducked. Every crash costs
  a feather (you have three) and lets the farmer gain ground. If he reaches
  you, or your last feather goes, the run ends on the dinner table.
- Corn cobs are worth 25 points each. Distance is worth 1 point a metre.
  Crossing the Freedom Fence ends the run in a pardon — the bigger the
  farmer's gap behind you, the bigger the escape bonus.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static server. `?seed=N` fixes the lane's obstacle
draw; `?shot=start|play|escaped|caught` stages a screenshot scene (see
`shots.json`).

## Build the entry

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` into the output directory and
writes `dossier.json` with the vendored make.fun library. The game sources
live in `game/src/`: `config.js` (tuning and palette), `random.js` (seeded
draws), `world.js` (the simulation: turkey, farmer, obstacles, spawner),
`render.js` (the canvas renderer and HUD), `input.js` (keyboard, mouse,
touch), `audio.js` (synthesised sound), `shots.js` (screenshot scenes and
autopilots) and `main.js` (boot and game loop). See `METHODOLOGY.md` for how
it was built and tested.

## License

MIT — see `LICENSE`.

---

Entered on [make.fun](https://make.fun/?ref=xt6z1twn&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards
