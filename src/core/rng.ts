// The game's seeded random numbers (mulberry32), the same maths as `rand()` in src/legacy/000-helpers-rng-store.js.
// The city is built from seed 20261024; tests/unit/rng.test.ts checks this copy gives the same sequence.
export const CITY_SEED = 20261024;

export function makeRand(seed: number = CITY_SEED): () => number {
  return () => {
    seed |= 0; seed = seed + 0x6D2B79F5 | 0;
    let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
