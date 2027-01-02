// How pilots and the tower write things: runway numbers, compass headings, wind, distances. No three.js, so the unit tests can check it.
// In this game forward is (sin h, cos h), north is -z and east is +x.
const PI2 = Math.PI * 2;
export const compass = (dx: number, dz: number): number => { const d = Math.atan2(dx, -dz) * 360 / PI2; return (d + 360) % 360; };
export const headingOf = (h: number): number => compass(Math.sin(h), Math.cos(h));
/** three figures, and north is 360, never 000 */
export const deg3 = (d: number): string => { const n = Math.round(d / 10) * 10 % 360 || 360; return String(n).padStart(3, '0'); };
const WAY = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const way = (d: number): string => WAY[Math.round(d / 45) % 8];
/** every runway lies north to south: 18 is flown southwards, 36 northwards */
export type Runway = '18' | '36';
export const runwayOf = (h: number): Runway => Math.cos(h) >= 0 ? '18' : '36';
export const miles = (m: number): string => { const n = Math.max(1, Math.round(m / 1852)); return n === 1 ? '1 mile' : n + ' miles'; };
/** wx, wz: where the air goes, metres a second */
export function wind(wx: number, wz: number): string { const k = Math.round(Math.hypot(wx, wz) * 1.944); return k < 2 ? 'wind calm' : `wind ${deg3(compass(-wx, -wz))} degrees ${k} knots`; }
/** the other plane on a clock face, seen from you: 12 is straight ahead, 3 is right */
export function clock(h: number, dx: number, dz: number): number { const d = (compass(dx, dz) - headingOf(h) + 720) % 360; return Math.round(d / 30) % 12 || 12; }
export const side = (c: number): string => c === 12 || c === 1 || c === 11 ? 'in front of you' : c < 6 ? 'on your right' : c === 6 ? 'behind you' : 'on your left';
export const title = (s: string): string => s.toLowerCase().replace(/(^| )[a-z]/g, c => c.toUpperCase());
/** 'Chennai Intl' > 'Chennai' */
export const town = (name: string): string => name.replace(/ Intl$/, '');
