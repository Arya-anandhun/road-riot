// What a pilot's body does when the plane pulls hard: the sums only (no screen, no sound), so they can be tested.
// g pushes the blood out of your head. A short pull is fine; hold it and the colours go, then the edges, then everything.

export interface Body {
  /** the g you feel (a little behind the real one) */ g: number;
  /** how empty your head is: 0 fine, 1 you pass out */ dark: number;
  /** seconds until you wake up (0: awake) */ out: number;
}
export const START = 5.5;     // below this many g your body copes, and your sight comes back
export const OUT_S = 2;       // how long you are out
export const fresh = (): Body => ({ g: 1, dark: 0, out: 0 });

/** one step; true in the step where you pass out */
export function step(b: Body, g: number, dt: number): boolean {
  b.g += (g - b.g) * Math.min(1, dt * 4);
  if (b.out > 0) { b.out = Math.max(0, b.out - dt); b.dark = b.out > 0 ? 1 : 0.65; return false; }
  const over = b.g - START;
  b.dark = Math.max(0, b.dark + (over > 0 ? 0.075 * over ** 1.3 : -0.45 * Math.min(1, 0.4 - over)) * dt);
  if (b.dark < 1) return false;
  b.dark = 1; b.out = OUT_S; return true;
}

/** how it looks, each 0 to 1: grey (colours gone), edge (the dark ring), black (nothing left) */
export function sight(dark: number): { grey: number; edge: number; black: number } {
  const k = (a: number, z: number) => { const t = Math.min(1, Math.max(0, (dark - a) / (z - a))); return t * t * (3 - 2 * t); };
  return { grey: k(0.12, 0.55), edge: k(0.25, 0.95), black: k(0.8, 1) };
}

/** the g in a spaceship: turn = how hard you steer (rad/s), speed = part of its top speed (0 to 1) */
export const shipG = (turn: number, speed: number, warp: boolean): number => Math.min(9, 1 + turn * Math.min(1, speed) * (warp ? 7 : 4.6));
