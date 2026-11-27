// Boot and game loop: fit the canvas, wire the input, run the world at a
// fixed step, draw it, and mind the screens — title, run, the two endings,
// pause. A ?shot=start|play|escaped|caught parameter stages a screenshot
// scene instead (see shots.js) and holds it still; ?seed=N fixes the lane.

import { STEP, VIEW_HEIGHT, VIEW_WIDTH } from './config.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { draw } from './render.js';
import { stageShot } from './shots.js';
import { createWorld, SCREEN_CAUGHT, SCREEN_ESCAPED, SCREEN_PLAY, SCREEN_TITLE } from './world.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(window.location.search);

const seedParam = Number(params.get('seed'));
const baseSeed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 90000) + 1;

const world = createWorld(baseSeed);
const input = createInput(window);
const audio = createAudio();

// A handle for headless testing and curious consoles: the same world the
// loop is driving, nothing more.
window.__gobbleWorld = world;

let best = 0;
try {
  best = Number(window.localStorage.getItem('gobble-bolt-best')) || 0;
} catch {
  best = 0;
}

let paused = false;
let lastScreen = world.state.screen;
let runSeed = baseSeed;

/** Fit the canvas to the window, letterboxed, at most 1.5x for crispness. */
function fit() {
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const width = Math.floor(window.innerWidth * dpr);
  const height = Math.floor(window.innerHeight * dpr);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  const scale = Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
  ctx.setTransform(scale, 0, 0, scale, (width - VIEW_WIDTH * scale) / 2, (height - VIEW_HEIGHT * scale) / 2);
}

/** Keep the best score, in memory and (where allowed) in localStorage. */
function noteScore() {
  if (world.state.score > best) {
    best = Math.floor(world.state.score);
    try {
      window.localStorage.setItem('gobble-bolt-best', String(best));
    } catch {
      // Private modes forget; the run still counts.
    }
  }
}

/** Announce screen changes on the screen-reader status line. */
function announce() {
  const state = world.state;
  if (state.screen === lastScreen) return;
  lastScreen = state.screen;
  if (state.screen === SCREEN_PLAY) status.textContent = 'The run begins. Jump the ovens, duck the knives.';
  if (state.screen === SCREEN_CAUGHT) status.textContent = `Caught! Final score ${Math.floor(state.score)}. Press space to run again.`;
  if (state.screen === SCREEN_ESCAPED) status.textContent = `Pardoned! Final score ${Math.floor(state.score)}. Press space to run again.`;
  if (state.screen === SCREEN_TITLE) status.textContent = 'Gobble and Bolt. Press space or click to run.';
}

const shot = params.get('shot');
if (shot) {
  // A staged scene: play it forward once, then hold the frame still.
  stageShot(shot, world);
  noteScore();
  const renderStill = () => {
    fit();
    draw(ctx, world, { best, paused: false, muted: false, still: true });
    requestAnimationFrame(renderStill);
  };
  requestAnimationFrame(renderStill);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    fit();
    const controls = input.poll();
    if (controls.mute) audio.toggleMuted();
    if (controls.action) audio.unlock();

    const state = world.state;
    if (controls.pause && state.screen === SCREEN_PLAY) paused = !paused;

    if (controls.action) {
      if (state.screen === SCREEN_TITLE) {
        world.start();
        audio.gobble();
      } else if (state.screen === SCREEN_CAUGHT || state.screen === SCREEN_ESCAPED) {
        runSeed = (runSeed * 1103515245 + 12345) % 2147483648;
        world.reset(runSeed % 90000 + 1);
        world.start();
        audio.gobble();
      }
    }

    if (!paused) {
      accumulator += Math.min(0.1, (now - last) / 1000);
      let events = 0;
      let first = true;
      while (accumulator >= STEP) {
        // Only the first step of a frame may spend the queued jump.
        events |= world.step(STEP, first ? controls : { jump: false, duck: controls.duck });
        first = false;
        accumulator -= STEP;
      }
      if (events) audio.play(events);
      if (state.screen !== SCREEN_PLAY) noteScore();
    }
    last = now;
    announce();
    draw(ctx, world, { best, paused, muted: audio.muted, still: false });
  }
  requestAnimationFrame(frame);
}
