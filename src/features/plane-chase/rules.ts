// The numbers of the fight after you take a jet, without three.js, so the unit tests can check them.
// Flying faster than sound shakes the police jets off slowly, but it also heats your jet up until parts start to break.
export type Diff = 'easy' | 'normal' | 'hard';
export interface Fight { /** jets: at first, at most */ jets: [number, number]; /** seconds after take-off until the first one comes */ first: number; /** seconds between new ones */ more: number; /** how many may shoot at once */ guns: number; /** how far a bullet may miss (radians) */ miss: number; /** health a bullet and a missile cost */ bullet: number; missile: number; /** seconds between missiles */ every: number; /** seconds faster than sound until you have lost them all */ lose: number }
export const FIGHT: Record<Diff, Fight> = {
  easy: { jets: [1, 3], first: 16, more: 20, guns: 1, miss: 0.07, bullet: 1, missile: 20, every: 20, lose: 12 },
  normal: { jets: [2, 6], first: 10, more: 12, guns: 2, miss: 0.05, bullet: 1.3, missile: 30, every: 13, lose: 20 },
  hard: { jets: [3, 8], first: 7, more: 9, guns: 3, miss: 0.038, bullet: 1.7, missile: 40, every: 8, lose: 28 },
};
export const SOUND = 343, /** police jets can't fly faster than this */ TOP = 326, /** seconds faster than sound until it is too hot */ HOT_S = 14, COOL_S = 9, FLARES = 4, FLARE_S = 9, /** pull this hard, or roll, just before it hits and a missile misses */ DODGE_G = 5;

/** how many police jets want to be in the air, t seconds after take-off, when you have lost this part (0 to 1) of them */
export function wanted(f: Fight, t: number, lost: number): number {
  if (t < f.first) return 0; const n = Math.min(f.jets[1], f.jets[0] + Math.floor((t - f.first) / f.more)); return Math.min(n, Math.max(0, Math.ceil(f.jets[1] * (1 - lost))));
}
/** how much you have lost them: 0 to 1. Slower than sound it slips back, but only slowly */
export const lose = (f: Fight, lost: number, v: number, dt: number): number => Math.min(1, Math.max(0, lost + (v >= SOUND ? dt / f.lose : -dt * 0.012)));
/** the heat of the jet's skin: 0 cold, 1 too hot */
export const heat = (h: number, v: number, dt: number): number => Math.min(1, Math.max(0, h + (v >= SOUND ? dt / HOT_S : -dt / COOL_S)));
/** does a missile this many seconds away miss you? */
export const dodges = (eta: number, g: number, rolling: boolean): boolean => eta < 0.9 && (rolling || g > DODGE_G);
