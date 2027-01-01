// @ts-nocheck — plain game code like its neighbours
// The world map (key V): one picture of the ground (map-ground.ts), and over it, every frame, what moves: turfs, signs, names,
// the waypoint and you. Zoom with the wheel, two fingers, + and −; drag to move; tap a place for its card or bare land for a waypoint.
import { L as LG, $, MAP_DRAWERS, AREAS, clamp, game, keys, raw, store } from '@core';
import { WORLD, pastEdge } from '../world-size';
import { layoutMap } from './map-labels';
import { groundKit } from './map-ground';
import { iconKit, svgIcon } from './map-icons';

const FONT = 'Teko, "Arial Narrow", sans-serif', KMAX = 1.7;
const FILTERS = [['fun', 'Races & fun', 'flag', '#ff4fa3'], ['shop', 'Shops & fuel', 'wrench', '#ffc21a'], ['air', 'Air & trains', 'plane', '#5ef2ff'], ['crew', 'Crews', 'crown', '#c08bff'], ['job', 'Jobs', 'job', '#9dff3a'], ['secret', 'Secrets', 'anchor', '#ffd166']];
const now = () => performance.now(), hexOf = c => '#' + new THREE.Color(c).getHexString(), far = m => m < 950 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toFixed(m < 9950 ? 1 : 0) + ' km';

export function worldMap({ ISLANDS, BRIDGES, AIRPORTS, skyCones, planes, GIVERS, HILL_C, focus, isTouch, banner, blip, setWaypoint }){
  const WM = { x0: -3000, x1: WORLD.cx + WORLD.hx, z0: -WORLD.hz, z1: WORLD.hz };   // the world the map knows, in metres (rally makes it wider)
  const box = $('worldmap'), stage = $('wmStage'), cv = $('wmCanvas'), g = cv.getContext('2d'), tip = $('wmTip'), IC = iconKit(), GND = groundKit({ ISLANDS, BRIDGES, AIRPORTS, skyCones });
  let W = 1194, H = 1000, Q = 1, open = false, openT = 0, V = { cx: 2000, cz: 0, k: 0.1 }, home = { ...V }, start = { ...V }, anim = null, lastT = 0, freeT = 0;
  const X = x => (x - V.cx) * V.k + W / 2, Z = z => (z - V.cz) * V.k + H / 2, wx = px => V.cx + (px - W / 2) / V.k, wz = py => V.cz + (py - H / 2) / V.k;
  const off = new Set((store.get('roadRiot.mapOff') || '').split(',').filter(Boolean)), on = k => !off.has(k);

  /* ---------- the picture of the ground: one for the whole world, one sharper for the part you zoomed into ---------- */
  const pics = { all: null, near: null }, pic = () => ({ c: document.createElement('canvas'), x0: 0, z0: 0, k: 1, w: 0, h: 0 });
  function paintPic(P, x0, z0, k, w, h, q){
    const c = P.c, cw = Math.ceil(w * q), ch = Math.ceil(h * q); if (c.width !== cw || c.height !== ch){ c.width = cw; c.height = ch; }
    const G = c.getContext('2d'); G.setTransform(q, 0, 0, q, 0, 0); Object.assign(P, { x0, z0, k, w, h }); GND.paint(G, P); P.n = (P.n || 0) + 1; return P;
  }
  const covers = P => P && P.w && P.x0 <= wx(0) + 1 && P.z0 <= wz(0) + 1 && P.x0 + P.w / P.k >= wx(W) - 1 && P.z0 + P.h / P.k >= wz(H) - 1;
  let paintT = 0;
  function ground(moving){
    if (!pics.all) pics.all = paintPic(pic(), home.cx - W / 2 / home.k, home.cz - H / 2 / home.k, home.k, W, H, Q);
    const A = pics.all, N = pics.near, t = now(), z = V.k / A.k, fits = covers(N), sharp = N && N.w && V.k / N.k < 1.2 && V.k / N.k > 0.55;
    if (z > 1.12 && (!fits || !sharp) && (!moving && t - paintT > 60 || !fits && t - paintT > 260)){
      const m = 1.36, w = Math.round(W * m), h = Math.round(H * m); paintPic(pics.near || (pics.near = pic()), V.cx - w / 2 / V.k, V.cz - h / 2 / V.k, V.k, w, h, Math.min(Q, Math.sqrt(5.5e6 / (w * h)))); paintT = now();
    }
    g.imageSmoothingEnabled = true; const put = P => g.drawImage(P.c, X(P.x0), Z(P.z0), P.w / P.k * V.k, P.h / P.k * V.k); const top = z > 1.02 && pics.near && pics.near.w ? pics.near : null; if (!top || !covers(top)) put(A); if (top) put(top);
  }

  /* ---------- the view ---------- */
  // home: the whole world, as far out as you can zoom. start: what you see first, without the far islands, or the city would be a dot
  function bounds(near){ let x1 = 0, z0 = 0, z1 = 0; for (const I of ISLANDS){ if (near && I.far) continue; x1 = Math.max(x1, I.x + I.r); z0 = Math.min(z0, I.z - I.r); z1 = Math.max(z1, I.z + I.r); } const m = near ? 0 : 500; return { x0: Math.min(WM.x0, -4680), x1: Math.min(WM.x1, x1 + 260 + m), z0: Math.max(WM.z0, z0 - 230 - m), z1: Math.min(WM.z1, z1 + 380 + m) }; }
  function size(w, h, q){
    if (w === W && h === H && q === Q && cv.width === Math.round(w * q) && home.ok) return;
    const was = Math.abs(V.k / start.k - 1) < 0.01 || !home.ok; W = w; H = h; Q = q; cv.width = Math.round(w * q); cv.height = Math.round(h * q);
    const see = B => ({ cx: (B.x0 + B.x1) / 2, cz: (B.z0 + B.z1) / 2, k: Math.min(w / (B.x1 - B.x0), h / (B.z1 - B.z0)) }); home = { ...see(bounds()), ok: true }; start = see(bounds(true)); pics.all = null; if (pics.near) pics.near.w = 0; if (was) V = { ...start }; hold(V);
  }
  const fit = () => size(Math.max(80, stage.clientWidth), Math.max(80, stage.clientHeight), Math.min(2, window.devicePixelRatio || 1));
  // never further out than the whole world, never past its edge
  function hold(v){ v.k = clamp(v.k, home.k, KMAX); const rx = Math.max(0, W / 2 / home.k - W / 2 / v.k), rz = Math.max(0, H / 2 / home.k - H / 2 / v.k); v.cx = clamp(v.cx, home.cx - rx, home.cx + rx); v.cz = clamp(v.cz, home.cz - rz, home.cz + rz); return v; }
  // zoom by f and keep the spot under (px, py) where it is
  function zoom(f, px = W / 2, py = H / 2){ const A = anim && anim.px !== undefined ? anim : null; anim = { k: clamp((A ? A.k : V.k) * f, home.k, KMAX), px, py, x: wx(px), z: wz(py) }; hideTip(true); }
  const fly = (x, z, k) => { anim = { to: hold({ cx: x, cz: z, k }) }; hideTip(true); };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  function glide(dt){
    if (!anim) return false; const t = calm.matches ? 1 : 1 - Math.exp(-13 * dt), goal = anim.to ? anim.to.k : anim.k, k = V.k * Math.pow(goal / V.k, t);
    if (anim.to){ V.cx += (anim.to.cx - V.cx) * t; V.cz += (anim.to.cz - V.cz) * t; V.k = k; } else { V.k = k; V.cx = anim.x - (anim.px - W / 2) / k; V.cz = anim.z - (anim.py - H / 2) / k; }
    if (Math.abs(goal / V.k - 1) < 0.002 && (!anim.to || Math.hypot(anim.to.cx - V.cx, anim.to.cz - V.cz) * V.k < 0.4)){ if (anim.to) Object.assign(V, anim.to); else V.k = goal; anim = null; } hold(V); return true;
  }

  /* ---------- places: the base game's own, then everyone else's ---------- */
  let places = [], placeT = -1e9;
  function gather(){
    placeT = now(); const L_ = [], add = p => { L_.push(p); };
    ISLANDS.forEach((I, i) => add({ id: 'i' + i, name: I.name.toUpperCase(), x: I.x, z: I.z, r: I.r + 30, imp: 100 - i * 0.1, size: 18, col: '#ffffff' }));
    add({ id: 'chennai', name: 'CHENNAI', x: 0, z: 0, imp: 99.5, size: 22, col: '#ffd7e8', k1: 0.6, r: 300, mid: true });
    for (const [id, n, x, z, imp, c] of [['myl', 'Mylapore', -320, 150, 69, '#ffd0b8'], ['tn', 'T. Nagar', 120, 250, 68, '#ffe3a0'], ['mar', 'Marina Beach', 537, 130, 67, '#a8f0ff'], ['stp', 'Stunt Park', 0, -640, 55, '#ffd0b8']]) add({ id, name: n, x, z, imp, size: 15, col: c, k0: 0.12, r: id === 'mar' ? 6 : 0 });
    AIRPORTS.forEach((A, i) => add({ id: 'ap' + i, kind: 'air', ic: 'plane', col: '#5ef2ff', x: A.rx, z: (A.rz0 + A.rz1) / 2, name: i ? A.name + ' Airport' : 'Chennai Intl Airport', lab: i ? '' : 'Chennai Intl', what: planes.some(p => p.home === A) ? 'Planes wait here · walk up and get in' : 'A runway to land on · the ticket desk flies you home', imp: i ? 78 : 86, lk: 0.05, way: A }));
    const R = LG.rocket; if (R) add({ id: 'space', kind: 'air', ic: 'rocket', col: '#ffb84a', x: R.padX, z: R.padZ, name: 'Space Center', what: 'Fly a rocket to space', imp: 84, lk: 0.055, way: { x: R.padX - 30, z: R.padZ, name: 'Space Center' } });
    if (game.mode === 'free'){
      if (!game.mission) GIVERS.forEach((G, i) => add({ id: 'gv' + i, kind: 'fun', ic: G.act ? 'star' : 'bang', col: hexOf(G.color), x: G.x, z: G.z, name: G.name, what: G.desc || 'Mission', imp: G.act ? 56 : 53 - i * 0.1, k0: G.act ? 0 : 0.06, lk: G.act ? 0.09 : 0.2 }));
      const S = LG.garageSpot; if (S) add({ id: 'garage', kind: 'shop', ic: 'garage', col: '#a78bff', x: S.x, z: S.z, name: 'Garage', what: 'Buy and upgrade cars', imp: 62, lk: 0.2 });
      (LG.PAINT_SHOPS || []).forEach((p, i) => add({ id: 'paint' + i, kind: 'shop', ic: 'paint', col: '#9dff3a', x: p.x, z: p.z, name: 'Paint Shop ' + (i + 1), lab: 'Paint Shop', what: 'New colours for your car', imp: 35, k0: 0.075, lk: 0.4 }));
      (LG.HIDE_SPOTS || []).forEach((p, i) => add({ id: 'wash' + i, kind: 'shop', ic: 'drop', col: '#5cc8ff', x: p.x, z: p.z, name: 'Car Wash ' + (i + 1), lab: 'Car Wash', what: 'Hides you from the police', imp: 34.5, k0: 0.075, lk: 0.4 }));
      const T = LG.HILL_TOP; if (T) add({ id: 'hill', kind: 'secret', ic: 'eye', col: '#ffb08a', x: T.x, z: T.z, name: 'Sea View Hill', what: 'The best view in Chennai', imp: 41, k0: 0.075, lk: 0.2 });
    }
    for (const d of MAP_DRAWERS) if (d.places) d.places(add);
    places = L_;
  }

  /* ---------- names and signs ---------- */
  const widths = new Map(), slots = new Map(), born = new Map(); let shown = [], byId = new Map(), queued = [];
  const wide = (t, s) => { const key = s + t; let w = widths.get(key); if (w === undefined){ g.font = `700 ${s}px ${FONT}`; widths.set(key, w = g.measureText(t).width); } return w; };
  const small = () => W < 620 || H < 330;
  // the old drawers' label(text, x, y, size, colour): it only waits in line here, the layout below finds the place
  const label = (t, x, y, s = 16, col = '#fff') => queued.push({ id: 'q' + queued.length + t, name: String(t), px: x, py: y, size: Math.min(20, s * 0.8), col, imp: 30 + s });
  const iconR = () => clamp(8.5 + Math.log2(V.k / 0.05) * 1.1, 8.5, 13) - (small() ? 1 : 0);
  let pick = null, over = null, me = null;
  function lay(){
    const asks = [], r = iconR(), k = V.k, z = !small() ? 1 : k < 0.04 ? 0.74 : 0.84, grow = clamp(1 + Math.log2(k / start.k) * 0.05, 1, 1.2); byId = new Map();
    for (const p of places){
      if (p.kind && off.has(p.kind)) continue; const hot = p.id === pick || p.id === over; if (!hot && (k < (p.k0 || 0) || p.k1 && k > p.k1)) continue;
      const x = X(p.x), y = Z(p.z); if (x < -260 || y < -260 || x > W + 260 || y > H + 260) continue; byId.set(p.id, p); p.px = x; p.py = y;
      if (p.ic) asks.push({ id: p.id, x, y, r: hot ? r + 2 : r, imp: hot ? 120 : p.imp || 20 });
      const t = p.lab === undefined ? p.name : p.lab; if (!t || !hot && p.ic && k < (p.lk || 0)) continue;
      const s = p.s = Math.round((p.ic ? 14 : p.size || 14) * z * grow), up = s > 16.5 * z ? 1.5 : 0.4; p.t = t; p.ls = up;
      asks.push({ id: p.id + '#', x, y, imp: hot ? 119 : p.ic ? (p.imp || 20) - 8 : p.imp || 40, r: p.ic ? r : (p.r || 0) * k, w: wide(t, s) + up * t.length + 8, h: s * 0.92 + 3, mid: !p.ic && (!p.r || p.mid), needs: p.ic ? p.id : undefined });
    }
    for (const q of queued){ byId.set(q.id, q); q.t = q.name; q.s = q.size; q.ls = 0.4; asks.push({ id: q.id + '#', x: q.px, y: q.py, imp: q.imp, r: 0, w: wide(q.t, q.s) + 12, h: q.s, mid: true }); }
    const taken = [{ x0: W - ($('wmZoom').offsetWidth || 40) - 18, y0: H - ($('wmZoom').offsetHeight || 190) - 18, x1: W, y1: H }]; if (me && me.x > 0 && me.y > 0 && me.x < W && me.y < H) taken.push({ x0: me.x - 13, y0: me.y - 14, x1: me.x + 13, y1: me.y + 14 }); if (me && me.tag) taken.push(me.tag);
    if (wayBox) taken.push(...wayBox); taken.push({ x0: 0, y0: H - 30, x1: 112, y1: H });
    shown = layoutMap(asks, { w: W, h: H, pad: 6 }, taken, slots); slots.clear(); for (const P of shown) if (P.text) slots.set(P.id, P.slot);
    return asks;
  }
  let tick = 0; function drawSigns(asks, dt, real){   // a name that is new fades in (at once on a slow computer)
    tick++; const fresh = now() - openT < 400, slow = real > 0.07, step = slow ? 1 : dt * 6.5;
    const r = iconR(), up = new Set(shown.map(P => P.id));
    g.lineWidth = 1.2; for (const a of asks) if (a.w === undefined && !up.has(a.id)){ g.fillStyle = byId.get(a.id).col; g.strokeStyle = 'rgba(15,10,20,.8)'; g.beginPath(); g.arc(a.x, a.y, 2.6, 0, 7); g.fill(); g.stroke(); }   // no room for its sign yet: a dot says "zoom in"
    for (let i = shown.length; i--;){ const P = shown[i]; if (P.text) continue; const p = byId.get(P.id), hot = p.id === pick || p.id === over; IC.draw(g, p.ic, p.col, P.x, P.y, r, Q, hot ? 1.22 : 1); if (hot){ g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(P.x, P.y, r * 1.22 + 2, 0, 7); g.stroke(); } }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const P of shown){ if (!P.text) continue; const p = byId.get(P.id.slice(0, -1)); let b = born.get(P.id); if (b === undefined || b.n < tick - 1) born.set(P.id, b = { a: fresh || slow ? 1 : 0.1, n: 0 }); b.n = tick; b.a = Math.min(1, b.a + step);
      g.globalAlpha = b.a; g.font = `700 ${p.s}px ${FONT}`; if ('letterSpacing' in g) g.letterSpacing = p.ls + 'px'; g.lineWidth = p.s > 16 ? 4.5 : 3.6; g.strokeStyle = 'rgba(16,10,22,.88)'; g.strokeText(p.t, P.x + p.ls / 2, P.y + p.s * 0.06); g.fillStyle = p.ic ? '#ffffff' : p.col; g.fillText(p.t, P.x + p.ls / 2, P.y + p.s * 0.06); }
    g.globalAlpha = 1; if ('letterSpacing' in g) g.letterSpacing = '0px';
  }

  /* ---------- you and your waypoint ---------- */
  let wayBox = null;
  const where = () => { const f = game.player && focus(); if (!f || game.inSpace) return null; return pastEdge(f.x, f.z, -1500) ? null : f; };   // up in space there is no "here" on this map
  const pill = (t, x, y, col, ink) => { const w = wide(t, 14) + 16, x0 = clamp(x - w / 2, 6, W - w - 6), y0 = clamp(y - 10, 6, H - 26); return { x0, y0, x1: x0 + w, y1: y0 + 20, t, col, ink }; };
  const drawPill = P => { g.fillStyle = P.col; g.beginPath(); g.moveTo(P.x0 + 2, P.y0 + 1); g.lineTo(P.x1, P.y0); g.lineTo(P.x1 - 3, P.y1); g.lineTo(P.x0, P.y1 - 1); g.closePath(); g.fill(); g.font = `700 14px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = P.ink; g.fillText(P.t, (P.x0 + P.x1) / 2, (P.y0 + P.y1) / 2 + 1); };
  function plan(f){
    me = null; wayBox = null; const w = game.waypoint;
    if (f){ const x = X(f.x), y = Z(f.z), cx = clamp(x, 16, W - 16), cy = clamp(y, 16, H - 16); me = { x: cx, y: cy, out: x !== cx || y !== cy, a: x !== cx || y !== cy ? Math.atan2(x - cx, cy - y) : -(f.mapH === undefined ? f.h : f.mapH) + Math.PI }; if (!me.out) me.tag = pill('YOU', x, y + (y > H - 50 ? -26 : 27), '#ffc414', '#1a1206'); }
    if (w){ const x = X(w.x), y = Z(w.z); if (x > 4 && y > 4 && x < W - 4 && y < H - 4){ wayBox = [{ x0: x - 11, y0: y - 30, x1: x + 11, y1: y + 6 }]; if (f){ const P = pill(far(Math.hypot(w.x - f.x, w.z - f.z)), x, y - 42 < 8 ? y + 20 : y - 42, '#0f2f3c', '#8ff6ff'); wayBox.push(P); } } }
  }
  function drawWay(f, t){
    const w = game.waypoint; if (!w || !f) return; const x = X(w.x), y = Z(w.z), ax = X(f.x), ay = Z(f.z);
    g.lineCap = 'round'; g.setLineDash([]); g.strokeStyle = 'rgba(10,20,32,.7)'; g.lineWidth = 6; g.beginPath(); g.moveTo(ax, ay); g.lineTo(x, y); g.stroke(); g.strokeStyle = '#5ef2ff'; g.lineWidth = 3; g.setLineDash([9, 8]); g.lineDashOffset = -(t / 40) % 17; g.stroke(); g.setLineDash([]); g.lineDashOffset = 0;
  }
  function drawPin(t){
    const w = game.waypoint; if (!w || !wayBox) return; const x = X(w.x), y = Z(w.z), q = 0.5 + 0.5 * Math.sin(t / 260); g.strokeStyle = `rgba(94,242,255,${0.9 - q * 0.6})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, 7 + q * 8, 4 + q * 4, 0, 0, 7); g.stroke();
    g.fillStyle = '#5ef2ff'; g.strokeStyle = '#0b1c28'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x - 3, y - 9, x - 10, y - 12, x - 10, y - 19); g.arc(x, y - 19, 10, Math.PI, 0); g.bezierCurveTo(x + 10, y - 12, x + 3, y - 9, x, y); g.fill(); g.stroke(); g.fillStyle = '#0b1c28'; g.beginPath(); g.arc(x, y - 19, 4, 0, 7); g.fill(); if (wayBox[1]) drawPill(wayBox[1]);
  }
  function drawMe(t){
    if (!me) return; const q = (t / 1300) % 1; if (!me.out) for (const p of [q, (q + 0.5) % 1]){ g.strokeStyle = `rgba(255,196,20,${(1 - p) * 0.9})`; g.lineWidth = 2.5; g.beginPath(); g.arc(me.x, me.y, 9 + p * 26, 0, 7); g.stroke(); }
    const s = me.out ? 0.75 : 1 + 0.07 * Math.sin(t / 200); g.save(); g.translate(me.x, me.y); g.rotate(me.a); g.scale(s, s); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 6 * Q; g.fillStyle = '#ffc414'; g.strokeStyle = '#17110a'; g.lineWidth = 3; g.lineJoin = 'round'; g.beginPath(); g.moveTo(0, -15); g.lineTo(11, 12); g.lineTo(0, 6); g.lineTo(-11, 12); g.closePath(); g.stroke(); g.shadowColor = 'transparent'; g.fill(); g.restore(); if (me.tag) drawPill(me.tag);
  }
  // how long a kilometre is, bottom left
  function drawScale(){ let m = 5000; for (const s of [2000, 1000, 500, 200, 100, 50]) if (m * V.k > 90) m = s; const w = m * V.k, y = H - 11; g.strokeStyle = 'rgba(15,10,20,.8)'; g.lineWidth = 5; const l = () => { g.beginPath(); g.moveTo(12, y - 5); g.lineTo(12, y); g.lineTo(12 + w, y); g.lineTo(12 + w, y - 5); g.stroke(); }; g.lineCap = 'butt'; l(); g.strokeStyle = '#fff'; g.lineWidth = 2; l(); g.font = `700 12px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.lineWidth = 3; g.strokeStyle = 'rgba(15,10,20,.8)'; const t = m < 1000 ? m + ' m' : m / 1000 + ' km'; g.strokeText(t, 17, y - 5); g.fillStyle = '#fff'; g.fillText(t, 17, y - 5); }

  /* ---------- one frame ---------- */
  function draw(){
    const t = now(), real = (t - lastT) / 1000, dt = clamp(real, 0.008, 0.05); lastT = t; if (open) fit(); else size(1194, 1000, 1);   // closed: somebody else wants the picture (never needs the screen)
    const was = open; hand(dt); if (was && !open) return;   // the gamepad's B just closed it
    const moving = glide(dt) || drag && drag.moved || held.size > 0; if (t - placeT > 400) gather();
    g.setTransform(Q, 0, 0, Q, 0, 0); ground(moving); queued = []; const f = where();
    for (const d of MAP_DRAWERS) if (d.world){ g.save(); try { d.world(g, X, Z, V.k, label, on); } catch (e){ console.error('[map]', e); } g.restore(); }
    if (game.mode === 'race' && game.ROUTE && game.ROUTE.length > 1){ g.save(); g.lineJoin = 'round'; for (const [c, w] of [['rgba(15,10,20,.7)', 6], ['#ff4fa3', 3]]){ g.strokeStyle = c; g.lineWidth = w; g.beginPath(); for (const p of game.ROUTE) g.lineTo(X(p[0]), Z(p[1])); g.stroke(); } g.restore(); }
    if (V.k > 0.11) for (const p of planes) if (p !== game.inPlane && p.mesh.visible){ g.save(); g.translate(X(p.x), Z(p.z)); g.rotate(Math.PI - p.h); const s = clamp(V.k * 1.2, 0.42, 1.1); g.scale(s, s); g.translate(-12, -12); g.fillStyle = '#fff'; g.strokeStyle = '#17121c'; g.lineWidth = 2; g.stroke(IC.path('plane')); g.fill(IC.path('plane')); g.restore(); }
    plan(f); drawWay(f, t); drawSigns(lay(), dt, real); drawScale(); drawPin(t); drawMe(t); if (aim){ g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]){ g.moveTo(W / 2 + a * 6, H / 2 + b * 6); g.lineTo(W / 2 + a * 15, H / 2 + b * 15); } g.stroke(); }
    if (!tip.hidden) placeTip(); const has = !!game.waypoint; if ($('wmClear').disabled === has) $('wmClear').disabled = !has;
  }

  /* ---------- the card of a place ---------- */
  let tipP = null, tipPin = false, tipHtml = '', leaveT = 0;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const wayOf = p => p.way || { x: p.x, z: p.z, name: p.name }, isWay = p => { const w = game.waypoint, A = wayOf(p); return !!w && Math.abs(w.x - (A.rx !== undefined ? A.rx : A.x)) < 1 && Math.abs(w.z - (A.rx !== undefined ? A.rz0 + 60 : A.z)) < 1; };
  function showTip(p, pin){ tipP = p; tipPin = pin; pick = pin ? p.id : null; tip.hidden = false; tip.classList.toggle('pin', pin); placeTip(); }
  function hideTip(soft){ if (soft && tipPin) return; tip.hidden = true; tipP = null; tipPin = false; pick = null; }
  function placeTip(){
    const p = tipP, f = where(), d = f ? far(Math.hypot(p.x - f.x, p.z - f.z)) + ' away' : '', set = p.pin || isWay(p);
    const h = `<b>${esc(p.name)}</b><span>${esc(p.what || '')}</span><i>${d}</i><button class="btn${set ? '' : ' primary'}" type="button">${set ? 'Clear waypoint' : 'Set waypoint'}</button>`; if (h !== tipHtml){ tip.innerHTML = tipHtml = h; }
    const w = tip.offsetWidth, hh = tip.offsetHeight, x = X(p.x), y = Z(p.z), r = p.pin ? 14 : 18; let l = x + r, u = y - hh / 2; if (l + w > W - 6) l = x - r - w; if (l < 6){ l = clamp(x - w / 2, 6, Math.max(6, W - w - 6)); u = y + r + 8 + hh > H ? y - r - hh - 22 : y + r + 8; }
    tip.style.transform = `translate(${Math.round(l)}px,${Math.round(clamp(u, 6, Math.max(6, H - hh - 6)))}px)`;
  }
  function setWay(A, say){ setWaypoint(A); if (A){ banner('WAYPOINT SET', A.name, 'var(--cyan)'); blip(880, .1, 'triangle'); } else blip(440, .08, 'triangle'); if (say) showTip({ id: '~pin', pin: true, x: game.waypoint.x, z: game.waypoint.z, name: A.name, what: 'Your waypoint' }, true); }
  tip.addEventListener('click', e => { if (!e.target.closest('button') || !tipP) return; e.stopPropagation(); if (tipP.pin || isWay(tipP)){ setWay(null); hideTip(); } else { setWay(wayOf(tipP)); showTip(tipP, true); } });
  tip.addEventListener('pointerenter', () => { leaveT = 0; }); tip.addEventListener('pointerleave', () => { if (!tipPin) leaveT = now(); });

  /* ---------- tapping ---------- */
  function at(px, py, r){ let b = null, bd = 1e9; for (const P of shown){ const p = byId.get(P.text ? P.id.slice(0, -1) : P.id); if (!p || !p.ic) continue; const d = P.text ? (px > P.x0 && px < P.x1 && py > P.y0 && py < P.y1 ? r - 0.1 : 1e9) : Math.hypot(P.x - px, P.y - py); if (d < r && d < bd){ bd = d; b = p; } } return b; }
  function isLand(x, z){ if (LG.onLand(x, z)) return true; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); const r = g.isPointInPath(GND.land(), x, z); g.restore(); return r; }
  function nameOf(x, z){ let b = null, bd = 1e9; for (const A of AREAS){ const d = Math.hypot(A.x - x, A.z - z); if (d < A.r && A.r < bd){ bd = A.r; b = A.name; } } if (b) return b; for (const I of ISLANDS) if (Math.hypot(I.x - x, I.z - z) < I.r + 40) return I.name; return Math.abs(x) < 600 && Math.abs(z) < 520 ? 'Chennai' : Math.hypot(x - HILL_C.x, z - HILL_C.z) < HILL_C.r + 40 ? 'Sea View Hill' : 'open country'; }
  function tapAt(px, py, r){
    const p = at(px, py, r); if (p){ blip(660, .05, 'triangle'); showTip(p, true); return; }
    const w = game.waypoint; if (w && Math.abs(X(w.x) - px) < 14 && Z(w.z) - py > -10 && Z(w.z) - py < 34){ showTip({ id: '~pin', pin: true, x: w.x, z: w.z, name: w.name, what: 'Your waypoint' }, true); return; }
    if (tipPin && tipP && !tipP.pin){ hideTip(); return; }   // a card was open: this tap only puts it away
    const x = wx(px), z = wz(py); let A = null; for (const d of MAP_DRAWERS) if (d.tap && (A = d.tap(x, z, V.k))) break;
    if (!A) for (const I of ISLANDS) if (Math.hypot(x - I.x, z - I.z) < I.r + 40 + 6 / V.k && I.r * V.k < 110) A = AIRPORTS.find(a => a.name === I.name) || A;   // a small island: its airport, as always
    if (!A && isLand(x, z)) A = { x: Math.round(x), z: Math.round(z), name: 'Map pin · ' + nameOf(x, z) };
    if (A) setWay(A, true); else { hideTip(); note('That is open sea · pick an island or land'); }
  }

  /* ---------- mouse, fingers, wheel ---------- */
  const P_ = new Map(); let drag = null, pinch = null, hoverXY = null;
  const xy = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; };
  cv.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); aim = false; if (document.activeElement && box.contains(document.activeElement)) document.activeElement.blur(); try { cv.setPointerCapture(e.pointerId); } catch (_){} const p = xy(e); P_.set(e.pointerId, p); anim = null;
    if (P_.size === 1) drag = { x: p[0], y: p[1], moved: false }; else if (P_.size === 2){ const [a, b] = [...P_.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, k: V.k, x: wx((a[0] + b[0]) / 2), z: wz((a[1] + b[1]) / 2) }; if (drag) drag.moved = true; hideTip(true); } });
  cv.addEventListener('pointermove', e => { const p = xy(e);
    if (!P_.has(e.pointerId)){ if (e.pointerType === 'mouse'){ hoverXY = p; hover(); } return; }
    const o = P_.get(e.pointerId); P_.set(e.pointerId, p);
    if (pinch && P_.size >= 2){ const [a, b] = [...P_.values()], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; V.k = clamp(pinch.k * Math.hypot(a[0] - b[0], a[1] - b[1]) / pinch.d, home.k, KMAX); V.cx = pinch.x - (mx - W / 2) / V.k; V.cz = pinch.z - (my - H / 2) / V.k; hold(V); return; }
    if (!drag) return; if (!drag.moved && Math.hypot(p[0] - drag.x, p[1] - drag.y) < (e.pointerType === 'mouse' ? 4 : 9)) return; if (!drag.moved){ drag.moved = true; hideTip(true); cv.classList.add('grab'); } V.cx -= (p[0] - o[0]) / V.k; V.cz -= (p[1] - o[1]) / V.k; hold(V); });
  const up = e => { if (!P_.has(e.pointerId)) return; const p = P_.get(e.pointerId), tap = e.type === 'pointerup' && drag && !drag.moved && P_.size === 1; P_.delete(e.pointerId); if (P_.size < 2) pinch = null; if (!P_.size){ drag = null; cv.classList.remove('grab'); } if (tap) tapAt(p[0], p[1], e.pointerType === 'mouse' ? 16 : 24); };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, up);
  cv.addEventListener('pointerleave', () => { hoverXY = null; if (over){ over = null; cv.classList.remove('hot'); } if (!tipPin && !tip.hidden) leaveT = now(); });
  function hover(){ if (!hoverXY || drag) return; const p = at(hoverXY[0], hoverXY[1], 15); over = p ? p.id : null; cv.classList.toggle('hot', !!p); if (tipPin) return; if (p){ leaveT = 0; if (tipP !== p) showTip(p, false); } else if (!tip.hidden && !leaveT) leaveT = now(); }
  cv.addEventListener('wheel', e => { e.preventDefault(); const p = xy(e), d = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 200 : 1); zoom(Math.exp(-clamp(d, -240, 240) * (e.ctrlKey ? 0.012 : 0.0028)), p[0], p[1]); }, { passive: false });
  box.addEventListener('wheel', e => e.preventDefault(), { passive: false });

  /* ---------- buttons ---------- */
  function goMe(){ const f = where(); if (f) fly(f.x, f.z, Math.max(V.k, 0.42)); else { banner('', 'You are not on this map right now'); note('You are in space right now'); } }
  const goAll = () => fly(home.cx, home.cz, home.k);
  for (const [id, ic, f] of [['wmIn', 'plus', () => zoom(1.7)], ['wmOut', 'minus', () => zoom(1 / 1.7)], ['wmMe', 'me', goMe], ['wmAll', 'whole', goAll]]){ const b = $(id); b.insertAdjacentHTML('afterbegin', svgIcon(ic)); b.onclick = () => { aim = false; f(); }; }
  const fb = $('wmKeys'); fb.innerHTML = FILTERS.map(([k, n, ic, c]) => `<button type="button" class="wmF" data-k="${k}" style="--c:${c}"><i>${svgIcon(ic)}</i><span>${n.replace('&', '&amp;')}</span></button>`).join('');
  const marks = () => fb.querySelectorAll('.wmF').forEach(b => { const o = on(b.dataset.k); b.setAttribute('aria-pressed', o); b.title = (o ? 'Hide: ' : 'Show: ') + b.textContent; }); marks();
  fb.addEventListener('click', e => { const b = e.target.closest('.wmF'); if (!b) return; const k = b.dataset.k; off.has(k) ? off.delete(k) : off.add(k); store.set('roadRiot.mapOff', [...off].join(',')); if (tipP && tipP.kind === k) hideTip(); marks(); blip(off.has(k) ? 440 : 660, .05, 'triangle'); });
  let noteT = 0; const note = t => { $('wmHelp').textContent = t; noteT = now() + 2500; };
  function help(){ const T = document.body.classList.contains('touch'), P = LG.PAD && LG.PAD.on, k = s => `<kbd>${esc(s)}</kbd>`; $('wmHelp').innerHTML = P ? 'Stick moves · triggers zoom · A picks · Y finds you · B closes' : T ? 'Drag to move · pinch to zoom · tap a place or any land' : `Drag to move · scroll to zoom · click a place or any land · ${k(LG.keyName ? LG.keyName('map') : 'V')} closes`; }
  $('wmClose').onclick = () => toggle(false); $('wmClear').onclick = () => { setWay(null); hideTip(); }; $('minimap').addEventListener('click', () => toggle(true));

  /* ---------- keys and gamepad: while the map is open they move the map and never reach the car ---------- */
  const held = new Set(), DIR = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }, ZK = { Equal: 1, NumpadAdd: 1, Minus: -1, NumpadSubtract: -1 }; let aim = false;
  addEventListener('keydown', e => {
    if (!open || game.state !== 'map' || game.rebinding || e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
    const c = e.code, own = LG.keyCode(c); if (own === 'KeyV' || own === 'Escape' || c === 'Backquote' || c === 'Tab' || /^F\d/.test(c)) return;   // these still close the map, open the console, walk through the buttons
    e.stopImmediatePropagation(); const onBtn = t && t.tagName === 'BUTTON' && box.contains(t);
    if (DIR[c]){ e.preventDefault(); held.add(c); anim = anim && anim.to ? null : anim; aim = true; hideTip(); } else if (ZK[c]){ e.preventDefault(); if (!e.repeat || !anim) zoom(ZK[c] > 0 ? 1.5 : 1 / 1.5); } else if (e.repeat) e.preventDefault();
    else if (c === 'KeyC' || c === 'Home'){ e.preventDefault(); goMe(); } else if (c === 'Digit0' || c === 'Numpad0' || c === 'End'){ e.preventDefault(); goAll(); } else if ((c === 'Enter' || c === 'Space') && !onBtn){ e.preventDefault(); if (aim) tapAt(W / 2, H / 2, 20); }
  }, true);
  addEventListener('keyup', e => held.delete(e.code)); addEventListener('blur', () => held.clear());
  let pad = null;
  function hand(dt){
    if (!open) return; const t = now(); if (leaveT && t - leaveT > 260){ leaveT = 0; if (!tipPin) hideTip(); } if (noteT && t > noteT){ noteT = 0; help(); }
    let dx = 0, dz = 0; for (const c of held){ dx += DIR[c][0]; dz += DIR[c][1]; }
    if (LG.PAD && LG.PAD.on && navigator.getGamepads){ const q = [...navigator.getGamepads()].find(p => p && p.connected); if (q){ const v = i => { const a = q.axes[i] || 0; return Math.abs(a) < 0.18 ? 0 : a; }, b = i => q.buttons[i] ? q.buttons[i].value || +q.buttons[i].pressed : 0, was = pad; pad = { a: b(0) > 0.4, y: b(3) > 0.4, x: b(2) > 0.4, b: b(1) > 0.4 };
      const ax = v(0), ay = v(1), zz = b(7) - b(6) - v(3) * 0.8; if (ax || ay || zz){ aim = true; if (!tip.hidden) hideTip(); } dx += ax; dz += ay; if (Math.abs(zz) > 0.1){ anim = null; V.k = clamp(V.k * Math.exp(zz * dt * 2.2), home.k, KMAX); hold(V); } if (was){ if (pad.a && !was.a){ if (tipP) tip.querySelector('button').click(); else tapAt(W / 2, H / 2, 24); } if (pad.y && !was.y) goMe(); if (pad.x && !was.x) goAll(); if (pad.b && !was.b) toggle(false); } } }
    if (dx || dz){ const s = 620 * dt / V.k; V.cx += dx * s; V.cz += dz * s; hold(V); }
  }

  /* ---------- open and close ---------- */
  function toggle(force){
    const to = force !== undefined ? force : box.hidden; if (to && game.state !== 'play') return;
    box.hidden = !to; game.state = to ? 'map' : 'play'; $('touch').hidden = to || !isTouch; for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false;
    held.clear(); P_.clear(); drag = pinch = anim = pad = null; aim = false; over = null; hoverXY = null; leaveT = 0; hideTip(); clearTimeout(freeT); open = to;
    if (to){ fit(); const f = where(), far = f && (Math.abs(f.x - start.cx) > W / 2 / start.k || Math.abs(f.z - start.cz) > H / 2 / start.k); V = hold({ ...start, ...(far ? { cx: f.x, cz: f.z } : {}) }); placeT = -1e9; lastT = openT = now(); born.clear(); help(); } else { const c = document.activeElement; if (c && box.contains(c)) c.blur(); if (pics.near){ pics.near.c.width = pics.near.c.height = 0; pics.near = null; } freeT = setTimeout(drop, 30000); }
  }
  // closed for a while: give the memory of the big pictures back (they are painted again in a moment)
  function drop(){ if (open) return; if (pics.all){ pics.all.c.width = pics.all.c.height = 0; pics.all = null; } cv.width = cv.height = 1; home.ok = false; IC.clear(); }
  return { WM, wmC: cv, wmX: x => X(x) * Q, wmZ: z => Z(z) * Q, drawWorldMap: draw, toggleWorldMap: toggle, paintMap: GND.paint,
    // for the tests: what is on the map now, and the view
    mapProbe: () => ({ shown: shown.map(P => ({ ...P })), view: { ...V }, home: { ...home }, start: { ...start }, w: W, h: H, places: places.length, me: me && { ...me }, tip: tip.hidden ? null : tipP && tipP.name, paints: [pics.all && pics.all.n, pics.near && pics.near.n], look: (x, z, k) => { anim = null; V = hold({ cx: x, cz: z, k }); }, px: (x, z) => [X(x), Z(z)], find: id => places.find(p => p.id === id) }) };
}
