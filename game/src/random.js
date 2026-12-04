// STARWARD SURVEY — seeded random numbers.
// One job: a tiny deterministic generator so the Ember Reach is the
// same map on every load. No Math.random anywhere in world building.

function hashSeed(text) {
  // A short string hash (FNV-1a) that turns a name into a stable seed.
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeSeededRandom(seed) {
  // Mulberry32: small, fast, and repeatable for a fixed seed.
  let a = seed >>> 0;
  function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function range(min, max) {
    return min + next() * (max - min);
  }
  function intIn(min, max) {
    // Inclusive on both ends.
    return min + Math.floor(next() * (max - min + 1));
  }
  function pick(list) {
    return list[Math.floor(next() * list.length)];
  }
  function chance(p) {
    return next() < p;
  }
  return { next, range, intIn, pick, chance };
}
