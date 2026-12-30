// the world map's label layout: at every zoom no name covers a name or an icon, and none is cut at an edge
import { describe, expect, it } from 'vitest';
import { layoutMap, overlaps, type Ask } from '../../src/world/islands-planes/map-labels';

// a made-up world: 10 islands far apart, and a crowded city with 160 signs (same numbers every run)
const h = (n: number): number => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const world = (k: number, W: number, H: number, cx = 0, cz = 0): Ask[] => {
  const A: Ask[] = [], px = (x: number) => (x - cx) * k + W / 2, py = (z: number) => (z - cz) * k + H / 2;
  for (let i = 0; i < 10; i++) A.push({ id: 'isle' + i, x: px(1500 + (i % 4) * 1300), y: py(-3300 + i * 750), imp: 90 - i, r: 480 * k, w: 90 + i * 6, h: 20 });
  for (let i = 0; i < 160; i++){ const x = px((h(i) - 0.5) * 1200), y = py((h(i + 500) - 0.5) * 1200); A.push({ id: 's' + i, x, y, imp: 20 + h(i + 900) * 40, r: 11 }); A.push({ id: 's' + i + '#', x, y, imp: 12 + h(i + 900) * 40, r: 11, w: 40 + h(i + 300) * 120, h: 16, needs: 's' + i }); }
  return A;
};
const SIZES = [[1924, 598], [1220, 576], [342, 545], [792, 292]], ZOOMS = [0.03, 0.066, 0.12, 0.2, 0.42, 0.55, 1, 1.7];

describe('map labels', () => {
  for (const [W, H] of SIZES) it(`never overlap and are never cut in ${W}x${H}`, () => {
    const you = { x0: W / 2 - 20, y0: H / 2 - 20, x1: W / 2 + 20, y1: H / 2 + 34 }, prev = new Map<string, number>();
    for (const k of ZOOMS) for (const cx of [0, 300, 2500]){
      const P = layoutMap(world(k, W, H, cx), { w: W, h: H, pad: 6 }, [you], prev); prev.clear(); for (const p of P) if (p.text) prev.set(p.id, p.slot);
      expect(overlaps(P)).toEqual([]);
      for (const p of P){ if (p.text){ expect(p.x0).toBeGreaterThanOrEqual(5.9); expect(p.y0).toBeGreaterThanOrEqual(5.9); expect(p.x1).toBeLessThanOrEqual(W - 5.9); expect(p.y1).toBeLessThanOrEqual(H - 5.9); }
        expect(p.x0 < you.x1 && p.x1 > you.x0 && p.y0 < you.y1 && p.y1 > you.y0).toBe(false); }
    }
  });
  it('shows the important name when two want one spot', () => {
    const P = layoutMap([{ id: 'small', x: 100, y: 100, imp: 1, r: 10 }, { id: 'big', x: 101, y: 100, imp: 9, r: 10 }], { w: 200, h: 200 });
    expect(P.map(p => p.id)).toEqual(['big']);
  });
  it('drops a name whose icon has no room', () => {
    const P = layoutMap([{ id: 'a', x: 100, y: 100, imp: 9, r: 10 }, { id: 'b', x: 100, y: 100, imp: 5, r: 10 }, { id: 'b#', x: 100, y: 100, imp: 4, r: 10, w: 30, h: 12, needs: 'b' }], { w: 200, h: 200 });
    expect(P.map(p => p.id)).toEqual(['a']);
  });
  it('leaves an island free when its name fits on another side', () => {
    const P = layoutMap([{ id: 'canyon', x: 250, y: 100, imp: 5, r: 15, w: 100, h: 14 }], { w: 310, h: 220, pad: 6 }, [], new Map([['canyon', 2]]));   // right of it there is no room: pushed inside, it would cover the island
    expect(P.length).toBe(1); expect(P[0].y0).toBeGreaterThan(110);
  });
  it('gives every island a name when a neighbour can move its own', () => {
    const isle = (id: string, x: number, y: number, imp: number): Ask => ({ id, x, y, imp, r: 15, w: 90, h: 14 });   // the lower one only has room above it, just where the upper one likes to be
    const P = layoutMap([isle('jungle', 250, 100, 9), isle('windmill', 270, 140, 5)], { w: 320, h: 164, pad: 6 }, [{ x0: 0, y0: 130, x1: 250, y1: 164 }]);
    expect(P.map(p => p.id).sort()).toEqual(['jungle', 'windmill']); expect(overlaps(P)).toEqual([]);
  });
  it('never writes the name of one island on another', () => {
    const isle = (id: string, x: number, y: number, imp: number): Ask => ({ id, x, y, imp, r: 15, w: 100, h: 16 }), I = [isle('ember', 150, 100, 5), isle('canyon', 245, 102, 9)];
    for (const p of layoutMap(I, { w: 300, h: 220, pad: 6 }, [{ x0: 200, y0: 118, x1: 300, y1: 220 }])) for (const o of I) if (o.id !== p.id) expect(o.x > p.x0 && o.x < p.x1 && Math.abs(o.y - p.y) < 23).toBe(false);
  });
});
