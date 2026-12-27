// @ts-nocheck — same style as the game code around it
/* ================= the jet challenges: where they are and what a medal needs =================
   Only numbers here. Every ring is [x, height, z]. The places were picked from the real map (islands, mountain cones,
   bridges, airports) and checked with a script: no ring touches anything solid, and an autopilot that uses the same keys and
   the same flight physics as you can fly every course.
   R      how big the rings are (the hole is this far from the middle, in metres)
   v      the speed you start with (m/s; 100 m/s = 360 km/h)
   medal  what bronze, silver and gold need: race = seconds (less is better), land and low = points (more is better)
   pay    makes the rewards bigger for harder ones */
export const COURSES = [
  { id: 'race1', kind: 'race', name: 'First Rings', where: 'Sea next to Chennai Intl', level: 'Easy', R: 42, v: 128, medal: [85, 66, 56], pay: 1,
    text: 'One big, gentle circle over the sea. Best place to start.',
    rings: [[843, 95, 87], [1105, 105, 770], [1704, 120, 1189], [2435, 135, 1202], [3048, 150, 803], [3333, 155, 131], [3194, 145, -587], [2677, 130, -1104], [1959, 115, -1243], [1287, 100, -958]] },
  { id: 'race2', kind: 'race', name: 'Island Slalom', where: 'Frost, Jungle and Crystal Isle', level: 'Medium', R: 34, v: 130, medal: [135, 106, 92], pay: 1.5,
    text: 'Wind your way between five islands. Look at the next ring early.',
    rings: [[1750, 115, -350], [2500, 105, -260], [3250, 115, -500], [3880, 130, -1000], [4650, 140, -1250], [5450, 125, -1330], [6080, 125, -1790], [6250, 145, -2550], [5930, 180, -3270], [5210, 190, -3620], [4450, 165, -3480], [3960, 130, -2880], [3830, 110, -2110], [3620, 95, -1370], [3080, 90, -800]] },
  { id: 'race3', kind: 'race', name: 'Sky Twister', where: 'Ember Isle volcano', level: 'Hard', R: 32, v: 122, medal: [150, 122, 105], pay: 2,
    text: 'Skim the sea, cross a bridge, then a full loop round the volcano as you climb, and a long dive back to the waves.',
    rings: [[1560, 48, 250], [1216, 42, 860], [930, 34, 1500], [720, 40, 2230], [650, 80, 3040], [899, 110, 3641], [1500, 140, 3890], [2101, 170, 3641], [2350, 200, 3040], [2101, 230, 2439], [1500, 258, 2190], [899, 282, 2439], [650, 300, 3040], [899, 290, 3641], [1720, 215, 3950], [2500, 120, 4010], [3300, 45, 3980], [4000, 34, 3900]] },
  { id: 'land1', kind: 'land', name: 'Come In to Land', where: 'Chennai Intl', level: 'Easy', port: 0, dist: 3000, v: 112, medal: [45, 65, 85], pay: 1,
    text: 'You start 3 km from a long runway. Follow the rings down, put the wheels down, touch down softly and stop.' },
  { id: 'land2', kind: 'land', name: 'Short Runway', where: 'Frost Isle', level: 'Medium', port: 3, dist: 2600, v: 118, medal: [45, 65, 85], pay: 1.5,
    text: 'An island in the sea and a shorter runway. Get your speed right early.' },
  { id: 'low1', kind: 'low', name: 'Canyon Run', where: 'Canyon Mesa to Coral Atoll', level: 'Medium', R: 40, v: 125, medal: [3500, 7500, 12000], pay: 1.5,
    text: 'Points build up the lower and faster you fly. Rock arch, open sea, a lagoon and a bridge. Touch the water and you go back to the last checkpoint.',
    rings: [[2950, 26, 3614], [3650, 24, 3369], [4420, 11, 3100], [5080, 24, 2850], [5640, 24, 2430], [6090, 24, 1880], [6380, 24, 1280], [6500, 22, 760], [6668, 26, 46], [6790, 34, -400]] },
];
export const LOW_FULL = 14, LOW_ZERO = 85;   // full points at or below 14 m, none above 85 m
export const GLIDE = 0.055;                  // the way down to a runway: 5.5 m lower every 100 m, like a real approach (3 degrees)

/** the way a jet should fly through each ring: from the ring before to the ring after */
export function ringDirs(rings){
  return rings.map((r, i) => { const a = rings[Math.max(0, i - 1)], b = rings[Math.min(rings.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    // the first and last ring have only one neighbour: bend the way on by the same amount as the ring next to it
    if (rings.length > 2 && (i === 0 || i === rings.length - 1)){ const o = i ? -1 : 1, p = rings[i + o], q = rings[i + 2 * o], h1 = Math.atan2(b[0] - a[0], b[2] - a[2]), h2 = i ? Math.atan2(p[0] - q[0], p[2] - q[2]) : Math.atan2(q[0] - p[0], q[2] - p[2]);
      const turn = Math.atan2(Math.sin(h1 - h2), Math.cos(h1 - h2)) / 2, L = Math.hypot(d[0], d[2]), h = h1 + turn; d[0] = Math.sin(h) * L; d[2] = Math.cos(h) * L; }
    const L = Math.hypot(...d) || 1; return d.map(v => v / L); });
}
/** the runway a landing challenge uses, the spot to aim for, and three guide rings on the way down */
export function approach(C, A){
  const aim = A.rz0 + 170, z0 = A.rz0 - C.dist, y = z => Math.max(0, (aim - z) * GLIDE);
  return { A, aim, start: [A.rx, y(z0), z0], rings: [0.27, 0.53, 0.79].map(k => { const z = z0 + C.dist * k; return [A.rx, y(z), z]; }) };
}
/** 0 nothing, 1 bronze, 2 silver, 3 gold */
export function medalFor(C, val){ let m = 0; C.medal.forEach((t, i) => { if (C.kind === 'race' ? val <= t : val >= t) m = i + 1; }); return m; }
/** is a a better result than b? */
export const better = (C, a, b) => b == null || (C.kind === 'race' ? a < b : a > b);

/** marks for a landing, 0-100: how soft, how straight, where on the runway, and how short it stopped */
// belly: the wheels were not down. Nothing for a soft touch or a short stop, and half for the rest
export function landScore({ sink, off, along, len, roll, on, bounces, belly = false }){
  const cl = v => Math.max(0, Math.min(1, v));
  const soft = Math.round(30 * cl(1 - (sink - 1.2) / 8)), line = on ? Math.round(25 * cl(1 - (Math.abs(off) - 1.5) / 17)) : 0;
  // best place to touch down: 60 to 260 m after the start of the runway
  const spot = on ? Math.round(25 * (along < 60 ? cl(0.4 + along / 100) : along <= 260 ? 1 : cl(1 - (along - 260) / (len * 0.55)))) : 0;
  const stop = Math.round(20 * cl(1 - (roll - 300) / 500)), less = Math.min(10, bounces * 5);
  if (belly){ const l = Math.round(line / 2), p = Math.round(spot / 2); return { soft: 0, line: l, spot: p, stop: 0, less, total: Math.max(0, l + p - less) }; }
  return { soft, line, spot, stop, less, total: Math.max(0, soft + line + spot + stop - less) };
}

/** the saved results of two devices put together: the best of both (null when neither has any) */
export function mergeBest(p, q){
  if (!p && !q) return null; const o = {};
  for (const c of COURSES){ const s = p && p[c.id], t = q && q[c.id]; if (s && t) o[c.id] = { b: t.b != null && better(c, t.b, s.b) ? t.b : s.b, m: Math.max(s.m || 0, t.m || 0), n: Math.max(s.n || 0, t.n || 0) }; else if (s || t) o[c.id] = { ...(s || t) }; }
  return o;
}
