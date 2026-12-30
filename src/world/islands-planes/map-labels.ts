// The world map's one shared label layout: icons and names are placed from the most to the least important, nothing ever
// covers anything already placed, and no name leaves the picture. Pure sums (no page, no game), so tests/unit can check it.

export interface Box { x0: number; y0: number; x1: number; y1: number }
/** one thing that wants a place on the map (screen pixels) */
export interface Ask {
  id: string;
  /** the spot it belongs to */
  x: number; y: number;
  imp: number;
  /** icon: its radius. A name: how far from the spot the text has to stay */
  r: number;
  /** a name's size; an icon has none */
  w?: number; h?: number;
  /** a name that sits on its spot (areas) before it tries the sides */
  mid?: boolean;
  /** only placed when this other thing was placed (a name needs its icon) */
  needs?: string;
}
export interface Placed extends Box { id: string; x: number; y: number; slot: number; text: boolean }

const hit = (a: Box, b: Box, gap = 0): boolean => a.x0 < b.x1 + gap && a.x1 > b.x0 - gap && a.y0 < b.y1 + gap && a.y1 > b.y0 - gap;
// where a name may stand around its spot: under, over, right, left, then the four corners
const SIDES: ReadonlyArray<readonly [number, number]> = [[0, 1], [0, -1], [1, 0], [-1, 0], [1, 1], [-1, 1], [1, -1], [-1, -1]];

/**
 * @param asks  what wants to be seen
 * @param view  the picture (w, h) and the free edge round it
 * @param taken places nothing may cover (you, the waypoint, buttons)
 * @param prev  the side each name had last time: it keeps it while it can, so names do not jump about while you zoom
 */
export function layoutMap(asks: Ask[], view: { w: number; h: number; pad?: number }, taken: Box[] = [], prev?: Map<string, number>): Placed[] {
  const P = place(asks, view, taken, prev), got = new Set(P.map(p => p.id)), isle = (a: Ask): boolean => a.w !== undefined && a.needs === undefined && a.r > 0 && !a.mid;
  const lost = new Set(asks.filter(a => isle(a) && !got.has(a.id) && a.x > 0 && a.y > 0 && a.x < view.w && a.y < view.h).map(a => a.id)); if (!lost.size) return P;
  // an island was left without a name: once more, and this time it chooses first (its neighbours often have another side free)
  const R = place(asks.map(a => lost.has(a.id) ? { ...a, imp: a.imp + 1000 } : a), view, taken, prev), n = (Q: Placed[]): number => { const s = new Set(Q.map(p => p.id)); return asks.filter(a => isle(a) && s.has(a.id)).length; };
  return n(R) > n(P) ? R : P;
}
function place(asks: Ask[], view: { w: number; h: number; pad?: number }, taken: Box[], prev?: Map<string, number>): Placed[] {
  const pad = view.pad ?? 4, out: Placed[] = [], solid: Placed[] = [], seen = new Set<string>();
  const order = asks.map((a, i) => ({ a, i })).sort((p, q) => q.a.imp - p.a.imp || p.i - q.i);
  const area = (a: Ask): boolean => a.w !== undefined && a.needs === undefined && a.r > 0, areas = asks.filter(area);
  const gap = (b: Box, a: Ask): number => Math.hypot(Math.max(b.x0 - a.x, 0, a.x - b.x1), Math.max(b.y0 - a.y, 0, a.y - b.y1));
  const far = (b: Box, a: Ask): number => Math.max(0, gap(b, a) - a.r);
  for (const { a } of order){
    if (seen.has(a.id) || a.needs !== undefined && !seen.has(a.needs)) continue;
    if (a.w === undefined || a.h === undefined){   // an icon: icons may touch a little, but never a name
      if (a.x < -a.r || a.y < -a.r || a.x > view.w + a.r || a.y > view.h + a.r) continue;
      const s = a.r * 0.82, b: Placed = { id: a.id, x: a.x, y: a.y, slot: 0, text: false, x0: a.x - s, y0: a.y - s, x1: a.x + s, y1: a.y + s };
      if (taken.some(t => hit(b, t)) || solid.some(o => o.text ? hit(b, o, 1) : (o.x - a.x) ** 2 + (o.y - a.y) ** 2 < (s + (o.x1 - o.x0) / 2) ** 2)) continue;
      seen.add(a.id); solid.push(b); out.push(b); continue;
    }
    if (a.x < 0 || a.y < 0 || a.x > view.w || a.y > view.h) continue;
    const w = a.w / 2, h = a.h / 2, n = SIDES.length + (a.mid ? 1 : 0), last = prev ? prev.get(a.id) : undefined;
    // an island's name first looks for a side where it covers no island, not even its own; only when there is none may it lie over one
    const loose = area(a) && !a.mid ? 1 : 0;
    for (let u = -1 - loose * (n + 1); u < n; u++){
      const strict = u < -1, t = strict ? u + n + 1 : u, slot = t < 0 ? last : t; if (slot === undefined || slot >= n || t >= 0 && t === last) continue;
      const S = a.mid ? (slot === 0 ? null : SIDES[slot - 1]) : SIDES[slot], dg = S && S[0] && S[1] ? 0.7 : 1;
      let cx = a.x + (S ? S[0] * (w + a.r * dg + 3) : 0), cy = a.y + (S ? S[1] * (h + a.r * dg + 1) : 0);
      cx = Math.min(Math.max(cx, pad + w), view.w - pad - w); cy = Math.min(Math.max(cy, pad + h), view.h - pad - h);   // near an edge it slides inside instead of being cut
      const b: Placed = { id: a.id, x: cx, y: cy, slot, text: true, x0: cx - w, y0: cy - h, x1: cx + w, y1: cy + h };
      if (b.x0 < pad - 0.01 || b.y0 < pad - 0.01) break;   // wider than the picture
      if (Math.abs(cx - a.x) > w + a.r + 24 || Math.abs(cy - a.y) > h + a.r + 24) continue;
      if (strict && areas.some(o => gap(b, o) < o.r * 0.7)) continue;
      const own = far(b, a); if (area(a) && areas.some(o => o !== a && far(b, o) < own)) continue;   // nearer another island: it would name the wrong one
      if (taken.some(q => hit(b, q)) || solid.some(o => hit(b, o, 1))) continue;
      seen.add(a.id); solid.push(b); out.push(b); break;
    }
  }
  return out;
}

/** every pair of names (or a name and an icon) that overlap: must be empty. For the tests */
export function overlaps(P: Placed[]): string[] {
  const bad: string[] = [];
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if ((P[i].text || P[j].text) && hit(P[i], P[j])) bad.push(P[i].id + ' / ' + P[j].id);
  return bad;
}
