// random.js — seeded RNG (mulberry32) so ?seed=N always builds the same pass.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return {
    next() {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); },
    pick(list) { return list[Math.floor(this.next() * list.length)]; },
    chance(p) { return this.next() < p; },
  };
}
export function seedFromUrl() {
  const q = new URLSearchParams(location.search);
  const raw = q.get("seed");
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? Math.abs(Math.floor(n)) % 100000 : 4176;
}
