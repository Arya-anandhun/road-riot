import { describe, expect, it } from 'vitest';
import { radio, tower, type Deed, type Line, type Look } from '../../src/features/atc/brain';
import { clock, deg3, headingOf, miles, runwayOf, town, wind } from '../../src/features/atc/words';

const CHENNAI = { i: 0, name: 'Chennai', x: 690, z0: -460, z1: 460 }, ISLE = { i: 1, name: 'Candy Isle', x: 11330, z0: -4700, z1: -4100 };
const base: Look = { id: 1, call: 'Hawk 27', liner: false, x: 690, y: 0, z: -420, h: 0, v: 0, vy: 0, ground: true, gear: true, port: CHENNAI, wind: 'wind calm', qnh: 1012, busy: null, near: null, city: false, edge: false, hp: 100, engine: false, stolen: false, chase: false, quiet: false, gearKey: 'Press N' };
function sky() {
  const said: Line[] = [], did: Deed[] = [], T = tower(l => said.push(l), d => did.push(d)); let L = { ...base };
  const go = (s: number, o: Partial<Look> = {}, move = true) => { L = { ...L, ...o }; for (let t = 0; t < s; t += 0.25) { if (move) { L.x += Math.sin(L.h) * L.v * 0.25; L.z += Math.cos(L.h) * L.v * 0.25; L.y = Math.max(0, L.y + L.vy * 0.25); } T.step({ ...L }, 0.25); } };
  return { said, did, T, go, has: (r: RegExp) => said.some(l => r.test(l.text)), get L() { return L; } };
}
const start = (s: ReturnType<typeof sky>) => { s.go(3); s.go(8, { v: 60 }); s.go(8, { v: 120, ground: false, vy: 15 }); };
const land = (s: ReturnType<typeof sky>) => { s.go(1, { ground: false, port: ISLE, x: ISLE.x, z: ISLE.z0 - 2400, y: 400, h: 0, v: 90, vy: -12 }); s.go(27); s.go(4, { ground: true, y: 0, vy: 0, v: 40 }); s.go(3, { v: 0 }); };

describe('the words of the tower', () => {
  it('runways and headings: north is 360, and 18 is flown to the south', () => {
    expect(runwayOf(0)).toBe('18'); expect(runwayOf(Math.PI)).toBe('36'); expect(deg3(headingOf(0))).toBe('180'); expect(deg3(headingOf(Math.PI))).toBe('360'); expect(deg3(headingOf(Math.PI / 2))).toBe('090');
  });
  it('wind, distance, clock and names', () => {
    expect(wind(0, 0)).toBe('wind calm'); expect(wind(-5, 0)).toBe('wind 090 degrees 10 knots'); expect(miles(300)).toBe('1 mile'); expect(miles(5600)).toBe('3 miles'); expect(town('Chennai Intl')).toBe('Chennai');
    expect(clock(0, 0, 100)).toBe(12); expect(clock(0, -100, 0)).toBe(3); expect(clock(0, 100, 0)).toBe(9); expect(clock(Math.PI, 100, 0)).toBe(3);
  });
});
describe('a flight', () => {
  it('take-off, landing and the small reward', () => {
    const s = sky(); start(s); expect(s.has(/ready for departure/)).toBe(true); expect(s.has(/runway 18, cleared for take-off/)).toBe(true); expect(s.has(/radar contact/)).toBe(true);
    s.go(20, { vy: 0 }); land(s); expect(s.has(/runway 18, cleared to land/)).toBe(true); expect(s.has(/welcome to Candy Isle/)).toBe(true); expect(s.did).toEqual(['pay']);
    expect(s.said.filter(l => /cleared for take-off/.test(l.text) && l.who === 'tower').length).toBe(1); s.go(10); expect(s.said.filter(l => /cleared for take-off/.test(l.text) && l.who === 'tower').length).toBe(2);
  });
  it('back where you started, or in a stolen plane, pays nothing', () => {
    const s = sky(); start(s); s.go(20, { vy: 0 }); s.go(1, { x: 690, z: -3000, y: 400, h: 0, v: 90, vy: -12 }); s.go(27); s.go(4, { ground: true, y: 0, vy: 0, v: 40 }); s.go(3, { v: 0 }); expect(s.has(/welcome to Chennai/)).toBe(true); expect(s.did).toEqual([]);
  });
  it('a busy runway: wait, then go; leaving anyway gives a warning only', () => {
    const s = sky(), busy = { call: 'Kuruvi 409', what: 'land' as const }; s.go(6, { busy }); expect(s.has(/hold position, Kuruvi 409 is landing/)).toBe(true); expect(s.has(/cleared for take-off/)).toBe(false); s.go(1, { busy: null }); expect(s.has(/cleared for take-off/)).toBe(true);
    const b = sky(); b.go(12, { busy }); b.go(3, { v: 50 }); expect(b.has(/not cleared for take-off/)).toBe(true); expect(b.did).toEqual([]);
  });
  it('the wheels, and a runway that is not free', () => {
    const s = sky(); start(s); s.go(12, { vy: 0 }); s.go(14, { port: ISLE, x: ISLE.x, z: ISLE.z0 - 2000, y: 300, v: 90, vy: -12, gear: false }); expect(s.said.filter(l => /gear is not down/.test(l.text)).length).toBe(1);
    const b = sky(); start(b); b.go(12, { vy: 0 }); b.go(20, { x: 690, z: -2400, y: 320, h: 0, v: 90, vy: -12, busy: { call: 'Kuruvi 409', what: 'go' } }); expect(b.has(/number two/)).toBe(true); expect(b.has(/go around/)).toBe(true);
  });
  it('low over the city: a warning first, then one star', () => {
    const s = sky(); start(s); s.go(14, { vy: 0, x: 0, z: 0, y: 300 }); s.go(6, { city: true, y: 60, v: 0 }); expect(s.has(/minimum altitude/)).toBe(true); expect(s.did).toEqual([]); s.go(10); expect(s.did).toEqual(['star']); s.go(30); expect(s.did).toEqual(['star']);
    const b = sky(); start(b); b.go(14, { vy: 0, x: 0, z: 0, y: 300 }); b.go(5, { city: true, y: 60, v: 0 }); b.go(60, { y: 300 }); expect(b.did).toEqual([]);
  });
  it('a bounce is still one landing, and a warning on one flight does not spoil the next', () => {
    const s = sky(); start(s); s.go(14, { vy: 0, x: 0, z: 0, y: 300 }); s.go(5, { city: true, y: 60, v: 0 }); s.go(3, { city: false, y: 300 }); s.go(1, { ground: false, port: ISLE, x: ISLE.x, z: ISLE.z0 - 2400, y: 400, h: 0, v: 90, vy: -12 }); s.go(27);
    s.go(1, { ground: true, y: 0, vy: 0, v: 60 }); s.go(0.5, { ground: false, y: 1 }); s.go(2, { ground: true, y: 0, v: 40 }); s.go(3, { v: 0 }); expect(s.has(/welcome to Candy Isle/)).toBe(true); expect(s.did).toEqual([]);
    s.go(10, { z: -4680 }); s.go(5, { v: 120, ground: false, vy: 15 }); s.go(20, { vy: 0 }); s.go(1, { port: CHENNAI, x: 690, z: -2860, y: 400, h: 0, v: 90, vy: -12 }); s.go(27); s.go(1, { ground: true, y: 0, vy: 0, v: 60 }); s.go(0.5, { ground: false, y: 1 }); s.go(2, { ground: true, y: 0, v: 40 }); s.go(3, { v: 0 }); expect(s.did).toEqual(['pay']);
  });
  it('far from Chennai its traffic does not matter; who stops when told gets a clearance later', () => {
    const busy = { call: 'Kuruvi 409', what: 'land' as const }, s = sky(); s.go(3, { busy, port: ISLE, x: ISLE.x, z: -4680 }); expect(s.has(/hold position/)).toBe(false); expect(s.has(/cleared for take-off/)).toBe(true);
    const b = sky(); b.go(12, { busy }); b.go(2, { v: 50 }); expect(b.has(/not cleared/)).toBe(true); b.go(4, { v: 0, z: -400 }); b.go(1, { busy: null }); expect(b.has(/runway 18, cleared for take-off/)).toBe(true);
  });
  it('low all the way from the runway to the city counts too, and so does one very fast pass', () => {
    const s = sky(); s.go(3); s.go(6, { v: 60 }); s.go(34, { ground: false, y: 40, v: 0, x: 0, z: 0 }); s.go(6, { city: true }); expect(s.has(/minimum altitude/)).toBe(true);
    const b = sky(); start(b); b.go(14, { vy: 0, x: 0, z: 0, y: 500 }); b.go(2, { city: true, v: 380 }); expect(b.has(/supersonic/)).toBe(true); expect(b.did).toEqual([]);
  });
  it('landing right after "go around" is still seen', () => {
    const s = sky(), busy = { call: 'Kuruvi 409', what: 'go' as const }; start(s); s.go(14, { vy: 0, x: 690, z: -3000, y: 400, v: 0 }); s.go(1, { x: 690, z: -1300, y: 120, h: 0, v: 90, vy: -12, busy }); expect(s.has(/go around/)).toBe(true);
    s.go(1, { z: -440, y: 0, ground: true, vy: 0, v: 60 }); expect(s.has(/landed without clearance/)).toBe(true); s.go(2, { v: 0 }); expect(s.has(/welcome to Chennai/)).toBe(true); expect(s.did).toEqual([]);
  });
  it('mayday once, and no rules while it lasts', () => {
    const s = sky(); start(s); s.go(14, { vy: 0, x: 0, z: 0, y: 300 }); s.go(30, { city: true, y: 60, v: 0, hp: 30 }); expect(s.said.filter(l => /MAYDAY/.test(l.text)).length).toBe(1); expect(s.has(/roger mayday/)).toBe(true); expect(s.did).toEqual([]);
  });
  it('quiet in races; a stolen plane only gets orders', () => {
    const s = sky(); s.go(20, { quiet: true }); expect(s.said).toEqual([]); const b = sky(); b.go(30, { chase: true }); expect(b.has(/no clearance/)).toBe(true); expect(b.has(/cleared for take-off/)).toBe(false);
  });
});
describe('the radio', () => {
  it('one line at a time; urgent lines jump the queue; others only when it is quiet', () => {
    const seen: string[] = [], R = radio(l => seen.push(l ? l.text : '-')), l = (text: string, pri = 0, who: Line['who'] = 'tower'): Line => ({ who, text, from: 'T', pri });
    R.say(l('a')); R.tick(0.1); R.say(l('b')); R.say(l('x', 0, 'other')); R.say(l('now', 2)); for (let i = 0; i < 100; i++) R.tick(0.1); expect(seen).toEqual(['a', 'now', '-']); R.say(l('x', 0, 'other')); R.tick(0.1); expect(seen[3]).toBe('x');
  });
});
