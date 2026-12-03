import { it, expect } from 'vitest';
import { makeRand } from '../../src/core/rng';
import { legacyHelpers } from './legacy';

it('makeRand gives the same sequence as the legacy rand() (the city layout depends on it)', () => {
  const legacy = legacyHelpers().rand, mine = makeRand();
  for (let i = 0; i < 5000; i++) expect(mine()).toBe(legacy());
});
