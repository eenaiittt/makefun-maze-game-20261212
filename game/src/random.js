// Seeded randomness so a night can be replayed from its seed.
// mulberry32: tiny, fast, and good enough for garden mazes.

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function randomInt(rng, exclusiveMax) {
  return Math.floor(rng() * exclusiveMax);
}

export function shuffle(rng, items) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = randomInt(rng, i + 1);
    const held = copy[i];
    copy[i] = copy[j];
    copy[j] = held;
  }
  return copy;
}

export function pick(rng, items) {
  if (items.length === 0) return null;
  return items[randomInt(rng, items.length)];
}

export function seedForNight(baseSeed, levelIndex) {
  // Each level gets its own stream from the run seed, so retrying a
  // level replays the same maze while the next night differs.
  return (baseSeed ^ Math.imul(levelIndex + 1, 0x9e3779b9)) >>> 0;
}

export function freshRunSeed() {
  return (Date.now() % 2147483647) >>> 0;
}
