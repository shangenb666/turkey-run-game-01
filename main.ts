// Gobble & Bolt — a turkey-run-game-01 entry (Node 22, standard library
// only). The game is this directory's game/ folder: plain static files a
// desktop browser loads offline (game/index.html and its ES modules, no
// library, no network request). This program hands the game in: it copies
// game/ and screenshots/ from beside this file to the output directory and
// writes dossier.json there, the summary the judge reads, built with the
// vendored make.fun library (vendor/makefun-game.ts, copied unchanged).
//
// The game itself is a side-scrolling escape run: a turkey sprints down a
// farm lane away from the farmer, hurdling ovens, ducking carving knives
// and grabbing corn, with a title screen, a HUD of score, distance and
// feathers, and caught / escaped end screens that offer a restart.
// Screenshots are real renders of the game's own code, staged by
// game/src/shots.js (?shot=start|play|escaped|caught) and taken in a
// headless browser; the first by name is the cover.
//
// Serve the game locally with `node serve.ts`, then open
// http://localhost:8080. Outside the grader, MAKEFUN_OUTPUT_DIR stands in
// for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Note on permissions: this program never chmods the output directory or
// anything it did not create itself — the grader runs it as a different
// user than the output directory's owner, and a stray chmod there would
// raise and sink the hand-in. Plain copies only.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail loudly and early if the game itself is missing: a hand-in without
// game/ is worthless, and a clear message beats a stack trace from cpSync.
if (!existsSync(join(here, 'game', 'index.html'))) {
  throw new Error('game/index.html is missing beside main.ts — there is no game to hand in');
}

// The hand-in: the playable game first, then the screenshots beside it, so
// /output holds exactly what the scorer expects — game/, screenshots/ and
// dossier.json.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps (the kit's reference gate): only text_max_bytes
// shapes the dossier's bytes; the rest refuse an entry the scorer would
// refuse anyway — more than 4 screenshots or one over 256 KiB, more than
// 993 files in game/ or 48 MiB of game files in all, or a path under game/
// over 1000 bytes.
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

console.log(`Gobble & Bolt handed in to ${out} (game/, screenshots/, dossier.json)`);
