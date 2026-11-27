# How Gobble & Bolt was built

## The brief

make.fun's turkey-run-game-01 asks for the best turkey escape game: an
original, complete browser game in which a turkey escapes becoming
Thanksgiving dinner — chased by the farmer, dodging the oven and the
carving knife — with a title screen, a run in play with a HUD of score,
distance or lives, and an end screen for caught or escaped with a restart.
Static files, no network, keyboard and mouse.

## Design choices

**Genre.** A side-scrolling auto-runner. The turkey runs on its own; the
player's whole vocabulary is *jump*, *hop* (a smaller second jump,
mid-air) and *duck*. Three verbs are enough because the lane asks three
questions: an oven (jump), a hay bale (short jump) and a carving knife at
standing-head height (duck — or be exactly high enough that it passes
under you, which the collision boxes make a real but risky alternative).

**The farmer is a pressure system, not a sprite.** He is modelled as a
single number, the gap behind the turkey. A clean run stretches it
(+0.55 m/s up to 30 m); a crash costs a feather *and* lets him lunge
7.5 m closer; at zero he has you. That one number drives his on-screen
position, the HUD's FARMER GAP meter (which reddens under 8 m), the
progress-track markers, and the escape bonus (4 points per metre of
daylight at the fence). Tension comes from watching the meter, not from
a fail state you cannot see coming.

**A finish line, not just survival.** The Freedom Fence at 1,200 m turns
an endless runner into a race with two distinct endings — CAUGHT! and
PARDONED! — each with its own flavour line, stats table and restart.

**Determinism.** All randomness flows from one mulberry32 generator
seeded per run. The spawner lays obstacles ahead of the turkey with gaps
that scale with speed (same thinking time at any pace), and knives only
join the lane after 140 m, once the player has learned to jump. A seed
fully determines a lane, which is what makes the screenshots below
honest: they are staged by *playing*, not by posing.

## Structure

- `game/src/world.js` — the whole simulation (turkey physics, farmer
  gap, spawner, collisions, scoring) with no DOM in it, stepped at a
  fixed 1/120 s. Because it is pure, it is smoke-tested in Node.
- `game/src/render.js` — flat-shape canvas drawing in the same metre
  coordinates the simulation uses; parallax hills, barns and clouds are
  placed by a deterministic hash of the camera position, so the scenery
  never pops.
- `game/src/input.js` — keyboard / mouse / touch reduced to
  `{jump, duck, action, pause, mute}` per frame. The world never sees the
  DOM, which is what lets the autopilots in `shots.js` fabricate the same
  controls object.
- `game/src/audio.js` — WebAudio oscillators only: chirps, a corn pop, a
  crash thud, a two-note gobble, and little sting/jingle phrases for the
  endings. Created lazily on the first gesture, so it can never break a
  headless run.
- `game/src/shots.js` — two autopilots. The *runner* reads the lane like
  a player (jump windows scaled by speed, duck while a knife crosses)
  and stages the play and escaped scenes; the *sitting duck* does nothing
  and stages the caught scene in about three crashes.
- `main.ts` — the hand-in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via the vendored library.
  It never chmods anything — the grader runs it as a different user than
  the output directory's owner, and copies are all it needs.

## Balance notes

The numbers in `config.js` were tuned against the autopilot and by hand:
a full jump is airborne for about 0.76 s and clears roughly 7 m at cruise
speed, against an oven 1.05 m wide — generous, because the *next* obstacle
is the real difficulty. A crash's 7.5 m lunge takes about 14 clean seconds
to earn back at the 0.55 m/s recovery rate, so two quick crashes put the
farmer visibly on screen (he enters the frame under a 9 m gap) and three
end the run on feathers alone. Top speed arrives after about 115 seconds,
a little before a clean runner reaches the fence — the last stretch is
meant to be the fast one.

## Testing

- The simulation is exercised in Node: all four screenshot scenes are
  staged headlessly and asserted (title shows, the runner is still alive
  mid-run, the runner escapes, the sitting duck is caught), and a
  no-input run is asserted to end caught, never escaped.
- The game is served locally (`node serve.ts`) and loaded in headless
  Chromium for every screenshot; the console is checked for errors.
- `main.ts` is run with `MAKEFUN_OUTPUT_DIR` pointed at a scratch
  directory and the output (game copy, screenshots, dossier.json) is
  verified before the entry is committed.
