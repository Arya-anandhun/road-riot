// The sums behind the sliding arrows (no screen here, so they can be tested).

/** where the thumb is between two buttons: -1 on the middle of the first, 1 on the middle of the second, 0 halfway */
export function along(x: number, y: number, a: [number, number], b: [number, number]): number {
  const dx = (b[0] - a[0]) / 2, dy = (b[1] - a[1]) / 2, n = dx * dx + dy * dy || 1;
  return ((x - (a[0] + b[0]) / 2) * dx + (y - (a[1] + b[1]) / 2) * dy) / n;
}
/** which of the two is pressed. Near the middle the last one stays, so it doesn't flicker */
export const side = (t: number, was: number): number => Math.abs(t) < 0.1 && was ? was : t < 0 ? -1 : 1;
/** how far to turn: a little near the middle, all the way from the middle of the arrow outwards */
export const amount = (t: number): number => Math.min(1, Math.max(0.5, 0.35 + Math.abs(t) * 0.75));
/** the wheels follow your thumb quickly but not at once: a short tap is a small correction */
export function ease(now: number, want: number, dt: number): number {
  if (!now || now * want < 0) now = Math.sign(want) * 0.35;
  return now + Math.sign(want - now) * Math.min(Math.abs(want - now), dt * 3.6);
}
