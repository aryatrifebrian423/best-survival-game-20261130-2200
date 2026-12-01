// Emberfall Isle — seeded randomness. One job: every random choice in the game
// comes from an explicit seed, so the same seed always builds the same isle.
export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** mulberry32: small, fast, deterministic. Returns a function yielding [0, 1). */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makeRng(seedText) {
  return mulberry32(hashString(seedText));
}

/** Deterministic pick from an array using a rng function. */
export function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

/** Deterministic float in [min, max). */
export function range(rng, min, max) {
  return min + rng() * (max - min);
}

/** Deterministic integer in [min, max]. */
export function rangeInt(rng, min, max) {
  return min + Math.floor(rng() * (max - min + 1));
}

/** Deterministic 2D value noise in [0, 1): smooth enough for biome borders. */
export function valueNoise2D(x, y, seed) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const s = (a, b) => {
    let h = (a * 374761393 + b * 668265263 + seed * 974634211) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) % 10000) / 10000;
  };
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = s(xi, yi);
  const b = s(xi + 1, yi);
  const c = s(xi, yi + 1);
  const d = s(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
