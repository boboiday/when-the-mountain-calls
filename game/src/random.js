// random.js — seeded RNG (mulberry32). Same seed, same mountain.
(function (g) {
  "use strict";
  g.MR = g.MR || {};
  function makeRng(seed) {
    let a = (seed >>> 0) || 1;
    return {
      next() { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; },
      int(n) { return Math.floor(this.next() * n); },
      range(lo, hi) { return lo + this.int(hi - lo + 1); },
      pick(arr) { return arr[this.int(arr.length)]; },
      chance(p) { return this.next() < p; }
    };
  }
  g.MR.makeRng = makeRng;
  if (typeof module !== "undefined" && module.exports) module.exports = { makeRng };
})(typeof window !== "undefined" ? window : globalThis);
