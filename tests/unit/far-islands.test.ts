import { describe, expect, it } from 'vitest';
import { FAR_ISLES } from '../../src/world/far-islands/isles';
import { WORLD, keepX, keepZ, pastEdge } from '../../src/world/world-size';

// the eleven islands near the city: x, z (r is never more than 520)
const NEAR = [[2400, -1700], [2700, 1700], [4400, -150], [1300, 3100], [900, -3500], [5200, -2500], [4400, 3300], [6300, 900], [-1000, 4100], [3300, -3300], [7000, -1100]];

describe('the far islands', () => {
  it('are five different ones, well inside the edge of the world for every vehicle', () => {
    expect(FAR_ISLES).toHaveLength(5);
    expect(new Set(FAR_ISLES.map(i => i.name)).size).toBe(5);
    expect(new Set(FAR_ISLES.map(i => i.theme)).size).toBe(5);
    for (const i of FAR_ISLES) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) expect(pastEdge(i.x + dx! * (i.r + 1000), i.z + dz! * (i.r + 1000), 600), i.name).toBe(false);
  });
  it('lie far from each other and from the old islands', () => {
    FAR_ISLES.forEach((a, k) => {
      for (const b of FAR_ISLES.slice(k + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), a.name + ' to ' + b.name).toBeGreaterThan(4000);
      for (const [x, z] of NEAR) expect(Math.hypot(a.x - x!, a.z - z!), a.name).toBeGreaterThan(4000);
    });
  });
  it('are wide enough for the runway (660 m long, 170 m west of the middle)', () => {
    for (const i of FAR_ISLES) expect(Math.hypot(170 + 22, 330), i.name).toBeLessThan(i.r - 20);
  });
});

describe('the edge of the world', () => {
  it('is twice as far as it was, and keeps you inside', () => {
    expect([WORLD.cx - WORLD.hx, WORLD.cx + WORLD.hx, WORLD.hz]).toEqual([-13500, 18500, 14000]);
    expect(pastEdge(0, 0)).toBe(false); expect(pastEdge(18501, 0)).toBe(true); expect(pastEdge(0, -14001)).toBe(true); expect(pastEdge(18000, 0, 600)).toBe(true);
    expect([keepX(99999), keepX(-99999), keepX(12), keepZ(99999), keepZ(-99999)]).toEqual([18500, -13500, 12, 14000, -14000]);
  });
});
