// The screenshot scenes behind ?shot=start|play|escaped|caught. Every
// scene is the real game played forward from a fresh world by an
// autopilot, so the frame is one real play can produce, and the same seed
// always gives the same frame. Two pilots:
//
// - the runner reads the lane the way a player does — jump the ovens and
//   bales, duck the knives — and plays to escape. The play scene stops it
//   mid-run; the escaped scene lets it finish, retrying on a fresh seed
//   whenever the farmer wins after all.
// - the sitting duck never jumps and never ducks. Three crashes later the
//   farmer has his bird: the caught scene.

import { STEP, TURKEY_WIDTH } from './config.js';
import { SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const PLAY_SECONDS = 22;
const ESCAPE_LIMIT_SECONDS = 420;
const CAUGHT_LIMIT_SECONDS = 150;
const RETRIES = 6;

/**
 * The runner's controls for one step: act on the nearest threat ahead.
 * A knife is ducked while it crosses the turkey's stretch of lane; an
 * oven or bale is jumped once it is close enough that the arc clears it.
 * The knife wins ties: when one is crossing, jumping for the oven behind
 * it would rise straight into the blade, so the jump waits the fraction
 * of a second the knife needs to pass — the oven's window is wide enough
 * to spare it. And ducking is a ground move only: in the air it would
 * fast-fall the turkey onto whatever it was clearing.
 */
function runnerControls(world) {
  const state = world.state;
  const turkeyRight = state.distance + TURKEY_WIDTH;
  let jump = false;
  let duck = false;

  let knifeCrossing = false;
  for (const o of state.obstacles) {
    if (o.hit || o.kind !== 'knife') continue;
    const ahead = o.x - turkeyRight; // metres between beak and blade
    if (ahead < 2.6 && o.x + o.width > state.distance - 0.4) knifeCrossing = true;
  }
  if (knifeCrossing) {
    return { jump: false, duck: state.turkey.grounded };
  }

  for (const o of state.obstacles) {
    if (o.hit) continue;
    const ahead = o.x - turkeyRight; // metres between beak and trouble
    if (o.kind === 'oven' || o.kind === 'bale') {
      const window = o.kind === 'oven' ? state.speed * 0.30 : state.speed * 0.28;
      if (ahead > -0.1 && ahead < window && state.turkey.grounded) jump = true;
      // Still rising toward a tall oven? The hop buys the extra height.
      if (o.kind === 'oven' && ahead > -0.5 && ahead < 0.6 && !state.turkey.grounded && state.turkey.vy < 2) {
        jump = true;
      }
    }
  }
  return { jump, duck };
}

/** The sitting duck's controls: none. The lane does the rest. */
function duckControls() {
  return { jump: false, duck: false };
}

// Exported for the Node smoke test, which plays real runs with the same
// pilot the screenshots use.
export { runnerControls as runnerPilot };

/** Play `world` forward with a pilot until a screen or the clock ends it. */
function playWith(world, pilot, limitSeconds, stopAt = null) {
  const steps = Math.floor(limitSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    world.step(STEP, pilot(world));
    if (stopAt && world.state.screen === stopAt) break;
    if (world.state.screen === SCREEN_CAUGHT || world.state.screen === SCREEN_ESCAPED) break;
  }
  return world.state.screen;
}

/**
 * Set `world` to the named scene and return the screen it landed on.
 * Unknown names stage the title.
 */
export function stageShot(name, world) {
  const seed = world.state.seed;
  if (name === 'play') {
    for (let attempt = 0; attempt < RETRIES; attempt += 1) {
      world.reset(seed + attempt * 7919);
      world.start();
      playWith(world, runnerControls, PLAY_SECONDS);
      if (world.state.screen === SCREEN_PLAY) return SCREEN_PLAY;
    }
    return world.state.screen;
  }
  if (name === 'escaped') {
    for (let attempt = 0; attempt < RETRIES; attempt += 1) {
      world.reset(seed + attempt * 104729);
      world.start();
      playWith(world, runnerControls, ESCAPE_LIMIT_SECONDS, SCREEN_ESCAPED);
      if (world.state.screen === SCREEN_ESCAPED) return SCREEN_ESCAPED;
    }
    return world.state.screen;
  }
  if (name === 'caught') {
    world.reset(seed);
    world.start();
    playWith(world, duckControls, CAUGHT_LIMIT_SECONDS, SCREEN_CAUGHT);
    return world.state.screen;
  }
  world.reset(seed);
  return SCREEN_TITLE;
}

export const SHOT_NAMES = ['start', 'play', 'escaped', 'caught'];
