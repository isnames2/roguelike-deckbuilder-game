// rng.js — a small seeded random number generator (mulberry32) and helpers.
// Every random choice in the game flows through one of these, so a run can be
// replayed from a single seed (used by the ?seed= demo hook).
'use strict';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Create an rng object with the helpers the game uses.
function makeRng(seed) {
  const next = mulberry32(seed);
  return {
    seed,
    next,
    // Integer in [min, max] inclusive.
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    // Pick one element of an array.
    pick(arr) {
      return arr[Math.floor(next() * arr.length)];
    },
    // Fisher-Yates shuffle, returns a new array.
    shuffle(arr) {
      const out = arr.slice();
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        const tmp = out[i]; out[i] = out[j]; out[j] = tmp;
      }
      return out;
    },
    // Chance in [0, 1).
    chance(p) {
      return next() < p;
    },
  };
}

// A seed from the clock, for real runs (demo shots pass their own seed).
function randomSeed() {
  return (Date.now() % 2147483647) | 0;
}
