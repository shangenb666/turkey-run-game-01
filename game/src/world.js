// The world: Gobble & Bolt's whole simulation, with no DOM in it. A world
// is a turkey, a farmer, a lane of obstacles and the rules that move them;
// the renderer draws whatever state it finds here, and both real play and
// the staged screenshots drive it through the same step() — so a staged
// frame is always a frame the rules themselves produced.
//
// One step is one fixed STEP of game time. The turkey auto-runs to the
// right; the player only jumps, hops and ducks. Ovens and hay bales are
// jumped, carving knives fly at standing-head height and are ducked, corn
// is grabbed. A crash costs a feather and lets the farmer lunge closer;
// reach the Freedom Fence at ESCAPE_DISTANCE and the run is a pardon.

import {
  BALE,
  CORN,
  CORN_POINTS,
  ESCAPE_BONUS_PER_METRE,
  ESCAPE_DISTANCE,
  FARMER_LUNGE,
  FARMER_MAX_GAP,
  FARMER_RECOVER,
  FARMER_START_GAP,
  FAST_FALL,
  GRAVITY,
  HOP_VELOCITY,
  INVULNERABLE_SECONDS,
  JUMP_VELOCITY,
  KNIFE,
  OVEN,
  SPEED_RAMP,
  START_FEATHERS,
  START_SPEED,
  STEP,
  STUMBLE_FACTOR,
  STUMBLE_SECONDS,
  TOP_SPEED,
  TURKEY_DUCK_HEIGHT,
  TURKEY_HEIGHT,
  TURKEY_WIDTH,
} from './config.js';
import { chance, clamp, makeRng, range } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_CAUGHT = 'caught';
export const SCREEN_ESCAPED = 'escaped';

export const EVENT_JUMP = 1;
export const EVENT_HOP = 2;
export const EVENT_CORN = 4;
export const EVENT_HIT = 8;
export const EVENT_CAUGHT = 16;
export const EVENT_ESCAPED = 32;

/** How far ahead of the turkey the spawner keeps the lane stocked. */
const SPAWN_AHEAD = 60;
/** How far behind the turkey an obstacle may be forgotten. */
const FORGET_BEHIND = 18;

export function createWorld(seed = 1) {
  const state = {
    seed,
    screen: SCREEN_TITLE,
    time: 0, // seconds on the current screen (title idles, ends linger)
    runTime: 0, // seconds since this run began
    distance: 0, // metres from the farmhouse door = the turkey's x
    speed: START_SPEED,
    score: 0,
    corn: 0,
    crashes: 0,
    feathers: START_FEATHERS,
    farmerGap: FARMER_START_GAP,
    turkey: { y: 0, vy: 0, ducking: false, grounded: true, hops: 0, runPhase: 0 },
    obstacles: [],
    stumble: 0,
    invulnerable: 0,
    escapeBonus: 0,
  };
  let rng = makeRng(seed);
  let spawnX = 26; // the first obstacle waits a fair way down the lane

  /** Lay one obstacle (or a little corn arc) at x, drawn from the seed. */
  function spawnAt(x) {
    const roll = rng();
    const knifeAllowed = state.distance > 110 || x > 140;
    if (roll < 0.34) {
      state.obstacles.push({ kind: 'oven', x, width: OVEN.width, height: OVEN.height, y: 0, hit: false });
    } else if (roll < 0.52) {
      state.obstacles.push({ kind: 'bale', x, width: BALE.width, height: BALE.height, y: 0, hit: false });
    } else if (roll < 0.72 && knifeAllowed) {
      state.obstacles.push({ kind: 'knife', x, width: KNIFE.width, height: KNIFE.height, y: KNIFE.flyHeight, hit: false });
    } else {
      // A little arc of corn: low, high, low — the shape of a good jump.
      const lift = chance(rng, 0.5) ? 0.72 : 0.12;
      for (let i = 0; i < 3; i += 1) {
        const arc = i === 1 ? lift : 0.12;
        state.obstacles.push({ kind: 'corn', x: x + i * 0.85, width: CORN.width, height: CORN.height, y: arc, hit: false });
      }
    }
  }

  /** Keep the lane ahead stocked and forget what is far behind. */
  function maintainLane() {
    while (spawnX < state.distance + SPAWN_AHEAD) {
      spawnAt(spawnX);
      // The gap grows with speed: at full tilt the player needs the same
      // thinking time, which is more metres.
      const speedFactor = clamp(state.speed / START_SPEED, 1, 1.9);
      spawnX += range(rng, 8.5, 15) * speedFactor;
    }
    state.obstacles = state.obstacles.filter((o) => o.x + o.width > state.distance - FORGET_BEHIND);
  }

  /** A crash: a feather gone, a stumble, and the farmer lunges closer. */
  function crash(events) {
    state.feathers -= 1;
    state.crashes += 1;
    state.stumble = STUMBLE_SECONDS;
    state.invulnerable = INVULNERABLE_SECONDS;
    state.farmerGap = Math.max(0, state.farmerGap - FARMER_LUNGE);
    events |= EVENT_HIT;
    if (state.feathers <= 0 || state.farmerGap <= 0) {
      state.screen = SCREEN_CAUGHT;
      events |= EVENT_CAUGHT;
    }
    return events;
  }

  /** Box overlap between the turkey and one obstacle. */
  function overlaps(o) {
    const height = state.turkey.ducking ? TURKEY_DUCK_HEIGHT : TURKEY_HEIGHT;
    const tLeft = state.distance;
    const tRight = state.distance + TURKEY_WIDTH;
    const tBottom = state.turkey.y;
    const tTop = state.turkey.y + height;
    return tRight > o.x && tLeft < o.x + o.width && tTop > o.y && tBottom < o.y + o.height;
  }

  const world = {
    state,

    /** Back to the title screen with a fresh lane drawn from `nextSeed`. */
    reset(nextSeed = state.seed) {
      state.seed = nextSeed;
      state.screen = SCREEN_TITLE;
      state.time = 0;
      state.runTime = 0;
      state.distance = 0;
      state.speed = START_SPEED;
      state.score = 0;
      state.corn = 0;
      state.crashes = 0;
      state.feathers = START_FEATHERS;
      state.farmerGap = FARMER_START_GAP;
      state.turkey.y = 0;
      state.turkey.vy = 0;
      state.turkey.ducking = false;
      state.turkey.grounded = true;
      state.turkey.hops = 0;
      state.turkey.runPhase = 0;
      state.obstacles = [];
      state.stumble = 0;
      state.invulnerable = 0;
      state.escapeBonus = 0;
      rng = makeRng(nextSeed);
      spawnX = 26;
      maintainLane();
    },

    /** Leave the title screen and run. */
    start() {
      if (state.screen === SCREEN_PLAY) return;
      world.reset(state.seed);
      state.screen = SCREEN_PLAY;
      state.time = 0;
    },

    /**
     * Advance one fixed step under `controls` ({jump, duck}) and return
     * the EVENT_* flags that fired, for sound and announcements.
     */
    step(dt, controls = {}) {
      let events = 0;
      state.time += dt;
      if (state.screen !== SCREEN_PLAY) return events;

      state.runTime += dt;
      if (state.stumble > 0) state.stumble -= dt;
      if (state.invulnerable > 0) state.invulnerable -= dt;

      // Speed: the legs warm up over the run, and a stumble halves them.
      const base = Math.min(TOP_SPEED, START_SPEED + SPEED_RAMP * state.runTime);
      state.speed = base * (state.stumble > 0 ? STUMBLE_FACTOR : 1);
      state.distance += state.speed * dt;
      state.score += state.speed * dt; // a point a metre
      state.turkey.runPhase += state.speed * dt * 2.6;

      // The farmer falls behind a clean run and is on you after a crash
      // (the lunge itself lands in crash()).
      if (state.stumble <= 0) {
        state.farmerGap = Math.min(FARMER_MAX_GAP, state.farmerGap + FARMER_RECOVER * dt);
      }
      if (state.farmerGap <= 0) {
        state.screen = SCREEN_CAUGHT;
        return events | EVENT_CAUGHT;
      }

      // The turkey: jump, hop, duck, fall.
      const turkey = state.turkey;
      turkey.ducking = Boolean(controls.duck) && turkey.grounded;
      if (controls.jump) {
        if (turkey.grounded) {
          turkey.vy = JUMP_VELOCITY;
          turkey.grounded = false;
          turkey.hops = 0;
          events |= EVENT_JUMP;
        } else if (turkey.hops < 1) {
          turkey.vy = Math.max(turkey.vy, HOP_VELOCITY);
          turkey.hops += 1;
          events |= EVENT_HOP;
        }
      }
      if (!turkey.grounded) {
        const gravity = GRAVITY + (controls.duck ? FAST_FALL : 0);
        turkey.vy -= gravity * dt;
        turkey.y += turkey.vy * dt;
        if (turkey.y <= 0) {
          turkey.y = 0;
          turkey.vy = 0;
          turkey.grounded = true;
          turkey.ducking = Boolean(controls.duck);
        }
      }

      // Knives fly toward the turkey on top of the lane's own scroll.
      for (const o of state.obstacles) {
        if (o.kind === 'knife') o.x -= KNIFE.speed * dt;
      }

      maintainLane();

      // Collisions.
      for (const o of state.obstacles) {
        if (o.hit) continue;
        if (!overlaps(o)) continue;
        if (o.kind === 'corn') {
          o.hit = true;
          state.corn += 1;
          state.score += CORN_POINTS;
          events |= EVENT_CORN;
        } else if (state.invulnerable <= 0) {
          o.hit = true;
          events = crash(events);
          if (state.screen !== SCREEN_PLAY) return events;
        }
      }

      // The fence: cross it and the run is a pardon.
      if (state.distance >= ESCAPE_DISTANCE) {
        state.escapeBonus = Math.floor(state.farmerGap) * ESCAPE_BONUS_PER_METRE;
        state.score += state.escapeBonus;
        state.screen = SCREEN_ESCAPED;
        events |= EVENT_ESCAPED;
      }
      return events;
    },
  };

  world.reset(seed);
  return world;
}

export { STEP };
