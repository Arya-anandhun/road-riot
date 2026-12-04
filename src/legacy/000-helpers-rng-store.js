// $ (document.getElementById) is in src/core/dom.ts
// the world extension points (LAND_TESTS, GROUND_FNS, … RESET_FNS) are in src/core/registry.ts (see 000-core.js)
const hasGround = (x, z) => { if (inHillBox(x, z)) return true; for (const b of GROUND_BOXES) if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return true; return false; };
const nearestRoad = v => ROADS.reduce((p, r) => Math.abs(r - v) < Math.abs(p - v) ? r : p);

