// Word Loom — a tiny seeded random generator (mulberry32), so a screenshot
// mode or a daily grid can be replayed exactly from one seed number.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pick an integer in [0, n).
export function intBelow(rng, n) {
  return Math.floor(rng() * n);
}

// Pick one item from an array.
export function pick(rng, arr) {
  return arr[intBelow(rng, arr.length)];
}

// Shuffle a copy of an array in place order, using the seeded generator.
export function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = intBelow(rng, i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
