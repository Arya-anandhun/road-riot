// The game's seeded random numbers (mulberry32). The city is built from seed 20261024 with the ONE shared `rand`
// below: every building, road detail and tree takes numbers from it in load order, so never call it from new code
// that runs while the city is built unless you mean to move the city (tests/layout-hash.spec.ts will tell you).
// For your own feature, make a private stream with makeRand(yourSeed).
export const CITY_SEED = 20261024;

export function makeRand(seed: number = CITY_SEED): () => number {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

/** the shared city stream (was `rand()` in src/legacy/000-helpers-rng-store.js) */
export const rand: () => number = makeRand(CITY_SEED);
