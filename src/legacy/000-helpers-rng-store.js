const $ = id => document.getElementById(id);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
// huge amounts (from the admin money command) are shown in crore / lakh crore so they fit on screen
// Indian-style money: ₹5,350 · ₹1.25 lakh · ₹3.4 crore · ₹1,250 crore · ₹2.5 lakh crore, capped at ₹999+ lakh crore (group AG)
const fmtR = n => { n = +n || 0; if (n < 0) return '-' + fmtR(-n); if (!isFinite(n)) return '₹∞'; n = Math.round(n); if (n < 1e5) return '₹' + n.toLocaleString('en-IN');
  const u = (v, w) => { const d = v < 10 ? 2 : v < 100 ? 1 : 0, k = 10 ** d; return '₹' + (Math.floor(v * k + 1e-6) / k).toLocaleString('en-IN', { maximumFractionDigits: d }) + ' ' + w; };
  return n < 1e7 ? u(n / 1e5, 'lakh') : n < 1e12 ? u(n / 1e7, 'crore') : n < 1e15 ? u(n / 1e12, 'lakh crore') : '₹999+ lakh crore'; };
const fmt = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}`;
let seed = 20261024;
const rand = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/* world extension points: new areas plug their land, ground height, surfaces, buildings, collisions and map drawing in here */
const LAND_TESTS = [];     // (x, z) => true if this is land
const GROUND_FNS = [];     // (x, z, y) => ground height there, or undefined
const SURF_FNS = [];       // (x, z) => a SURF entry, or undefined
const BUILD_TESTS = [];    // (x, z, y) => true if inside a building
const COLLIDE_FNS = [];    // (car, r) => wall-hit strength (call collideBox(c, B, r) on your own nearby boxes)
const MAP_DRAWERS = [];    // { world(g, wmX, wmZ, k, label), mini(mm, s, f) }
const EXTRA_SPOTS = [];    // places on roads in new areas, for missions and events: { x, z, h, area }
const AREAS = [];          // named areas: { name, x, z, r }
const GROUND_BOXES = [];   // [x0, z0, x1, z1]: where GROUND_FNS give real heights, so cars, slopes and the camera follow the ground there
const RESET_FNS = [];      // () => true if it put the player back on a road itself (R key)
const hasGround = (x, z) => { if (inHillBox(x, z)) return true; for (const b of GROUND_BOXES) if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return true; return false; };
const store = { get(k){ try { return localStorage.getItem(k); } catch(e){ return null; } }, set(k, v){ try { localStorage.setItem(k, v); } catch(e){} } };
const nearestRoad = v => ROADS.reduce((p, r) => Math.abs(r - v) < Math.abs(p - v) ? r : p);

