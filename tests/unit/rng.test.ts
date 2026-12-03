import { it, expect } from 'vitest';
import { makeRand, rand, CITY_SEED } from '../../src/core/rng';
import { legacyHelpers } from './legacy';

it('makeRand gives the same sequence as the original rand() (the city layout depends on it)', () => {
  const legacy = legacyHelpers().rand, mine = makeRand();
  for (let i = 0; i < 5000; i++) expect(mine()).toBe(legacy());
});

it('the shared city rand starts at the city seed', () => {
  const ref = makeRand(CITY_SEED);
  for (let i = 0; i < 100; i++) expect(rand()).toBe(ref());
});
