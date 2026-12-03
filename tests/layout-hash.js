// City-layout fingerprint, run in the page (needs the test hooks: window.__ev).
// It hashes everything the seeded city build makes: buildings, parks, roads, extra boxes (walls, rails),
// ground boxes, road spots, named areas, plus the ground height on a grid over the whole world map. Any change in the
// order of rand() calls while the city is built moves a building, so the hash changes.
// (Not `statics`: some features scatter their obstacles with Math.random, so they differ on every load.)
// Used by tests/layout-hash.spec.ts and tools/record-layout-hash.mjs.
export async function layoutHash(){
  const ev = window.__ev;
  const r = v => typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v;
  const flat = o => {
    if (o == null || typeof o !== 'object') return r(o);
    if (Array.isArray(o)) return o.map(flat);
    const out = {};
    for (const k of Object.keys(o).sort()){ const v = o[k]; if (v == null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') out[k] = r(v); }
    return out;
  };
  const parts = {
    roads: flat(ev('ROADS')),
    buildings: flat(ev('buildings')),
    parks: flat(ev('parks')),
    extraBoxes: flat(ev('extraBoxes')),
    groundBoxes: flat(ev('GROUND_BOXES')),
    extraSpots: flat(ev('EXTRA_SPOTS')),
    areas: flat(ev('AREAS').map(a => ({ name: a.name, x: a.x, z: a.z, r: a.r }))),
  };
  const WM = { x0: -3000, x1: 7900, z0: -4250, z1: 4879 }, ground = [];
  const groundAt = ev('groundAt');
  for (let i = 0; i <= 60; i++) for (let j = 0; j <= 60; j++){
    const x = WM.x0 + (WM.x1 - WM.x0) * i / 60, z = WM.z0 + (WM.z1 - WM.z0) * j / 60;
    ground.push(r(groundAt(x, z)));
  }
  parts.ground = ground;
  const counts = {}; for (const k in parts) counts[k] = parts[k].length;
  const hex = async s => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map(b => b.toString(16).padStart(2, '0')).join('');
  const each = {}; for (const k in parts) each[k] = (await hex(JSON.stringify(parts[k]))).slice(0, 16);
  return { hash: await hex(JSON.stringify(parts)), each, counts };
}
