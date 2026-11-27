// Seeded randomness: one small mulberry32 generator plus the helpers the
// game draws with. A run is built from a seed, so the same seed lays the
// same lane — the screenshots in shots.js lean on that to stage the exact
// frame they want, and a player who shares a seed shares the same escape.

/** A mulberry32 generator: tiny, fast, and good enough for a farm lane. */
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A draw in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** A whole-number draw in [min, max], both ends included. */
export function rangeInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** True with probability p. */
export function chance(rng, p) {
  return rng() < p;
}

/** Clamp a value into [min, max]. */
export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

/** Linear interpolation, for the renderer's smooth bits. */
export function lerp(a, b, t) {
  return a + (b - a) * t;
}

/**
 * A deterministic hash of a number into [0, 1). The renderer places
 * clouds, barns and dirt speckles with it: the same stretch of lane
 * always grows the same scenery, and none of it needs storing.
 */
export function hash01(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
