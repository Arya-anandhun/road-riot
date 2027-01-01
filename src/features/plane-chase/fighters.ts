// @ts-nocheck — the police's two fighter jets: how they look and how they fly. They only fly beside you, cross in front of
// you and drop bright flares and never touch you. After a taken fighter jet they get behind you and shoot (./fight.ts).
// Built once, when you first take off in a taken plane
import { L as LG, clamp, game, wrapA } from '@core';

const PI = Math.PI, R = Math.random;
/** the height a fighter must keep over the city, over anything else, and how near it may come to your plane */
const CITY_Y = 170, LOW_Y = 35, KEEP = 26;

export function fighterFleet(){
  const scene = LG.scene, camera = LG.camera, renderer = LG.renderer, glowTex = LG.glowTex, HDR = LG.HDR, acSurf = LG.acSurf, inBuilding = LG.inBuilding, skyCones = LG.skyCones;   // (called while you play, long after loading)
  const list = [], made = [];   // list: the ones in the air now; made: the models, kept for next time

  /* ---- the look: the game's own jet in white and blue, with a police sign on the wings, a light bar and a big white glove ---- */
  let kit = null;
  function parts(){
    if (kit) return kit;
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#1d49c8'; g.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 16; i++) for (const y of [0, 1]) if ((i + y) % 2){ g.fillStyle = '#ffffff'; g.fillRect(i * 16, 96 + y * 16, 16, 16); }
    g.fillStyle = '#ffffff'; g.font = '700 92px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLICE', 128, 54, 240);
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const lamp = c => new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    kit = { sign: new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }), barG: new THREE.BoxGeometry(0.62, 0.22, 0.5),
      blue: new THREE.MeshBasicMaterial({ color: 0x2f6bff }), white: new THREE.MeshBasicMaterial({ color: 0xffffff }), glowB: lamp(0x3f7bff), glowE: lamp(0xffa050), glove: new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555555 }), sleeve: new THREE.MeshLambertMaterial({ color: 0x1d49c8 }) };
    return kit;
  }
  // the sign lies on the wings: feel for the skin from above at a few points and bend a flat piece to it
  function signShape(jet){
    const ray = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(0, -1, 0), skins = [], P = [], U = [], I = [], X = [2.05, 2.7, 3.35, 4.0, 4.5], Z = [-0.75, -1.3, -1.9, -2.5]; ray.camera = camera;
    jet.updateMatrixWorld(true); jet.traverse(m => { if (m.isMesh && m.visible && m.material === jet.userData.mats.skin) skins.push(m); });
    for (const s of [1, -1]){ const at = P.length / 3; Z.forEach((z, j) => X.forEach((x, i) => { o.set(x * s, 3, z); ray.set(o, d); const h = ray.intersectObjects(skins, false).find(q => q.point.y < 0.6); P.push(x * s, (h ? h.point.y : 0.12) + 0.012, z); U.push(s > 0 ? 1 - i / 4 : i / 4, 1 - j / 3); }));
      for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++){ const a = at + j * 5 + i, q = [a, a + 1, a + 5, a + 1, a + 6, a + 5]; I.push(...(s > 0 ? q.reverse() : q)); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
  }
  // the jet has about 80 small pieces and none of them move here: join them into one per material. Both fighters share the result
  let body = null;
  function jetBody(K){
    if (body) return body; const jet = LG.makeJet('arctic', 0x1d49c8), ud = jet.userData, M = ud.mats, by = new Map();
    M.skin.color.setHex(0xe6ebf2); M.fin.color.setHex(0x1d49c8); M.acc.color.setHex(0xffffff); M.mark.color.setHex(0x1d49c8); M.markF.color.setHex(0xffffff); for (const q of [M.skin, M.fin]) q.metalness = 0.12;
    const G = ud.gearKit; G.on = false; G.gear.visible = false; G.shut.visible = true;   // wheels up for good
    for (const w of ud.missiles) w.visible = false;   // nothing under the wings
    ud.pilot.visible = ud.seat.visible = true; ud.strobe.visible = ud.beacon.visible = false; const sign = signShape(jet); jet.updateMatrixWorld(true);
    jet.traverseVisible(o => { if (!o.isMesh || Array.isArray(o.material)) return; const k = o.material.uuid + !!o.geometry.attributes.color; let e = by.get(k); if (!e) by.set(k, e = { mat: o.material, order: o.renderOrder, l: [] }); e.l.push(o); });
    body = [{ g: sign, mat: K.sign, order: 0 }];
    for (const e of by.values()){ const n = e.l.reduce((a, o) => a + o.geometry.attributes.position.count, 0), col = !!e.l[0].geometry.attributes.color, at = { position: 3, normal: 3, uv: 2 }, out = {}, I = []; if (col) at.color = 3; for (const k in at) out[k] = new Float32Array(n * at[k]); let v0 = 0; const v = new THREE.Vector3(), N = new THREE.Matrix3();
      for (const o of e.l){ const A = o.geometry.attributes, c = A.position.count, ix = o.geometry.index, flip = o.matrixWorld.determinant() < 0; N.getNormalMatrix(o.matrixWorld);
        for (let i = 0; i < c; i++){ v.fromBufferAttribute(A.position, i).applyMatrix4(o.matrixWorld).toArray(out.position, (v0 + i) * 3); if (A.normal) v.fromBufferAttribute(A.normal, i).applyMatrix3(N).normalize().toArray(out.normal, (v0 + i) * 3); if (A.uv){ out.uv[(v0 + i) * 2] = A.uv.getX(i); out.uv[(v0 + i) * 2 + 1] = A.uv.getY(i); } if (col){ out.color[(v0 + i) * 3] = A.color.getX(i); out.color[(v0 + i) * 3 + 1] = A.color.getY(i); out.color[(v0 + i) * 3 + 2] = A.color.getZ(i); } }
        for (let i = 0, m = ix ? ix.count : c; i < m; i += 3) for (const j of flip ? [0, 2, 1] : [0, 1, 2]) I.push(v0 + (ix ? ix.getX(i + j) : i + j)); v0 += c; }
      const g = new THREE.BufferGeometry(); for (const k in at) g.setAttribute(k, new THREE.BufferAttribute(out[k], at[k])); g.setIndex(I); body.push({ g, mat: e.mat, order: e.order }); }
    body.engX = ud.engX; return body;
  }
  function build(){
    const K = parts(), B = jetBody(K), m = new THREE.Group(), ud = { engX: B.engX }; m.rotation.order = 'YXZ';
    for (const e of B){ const q = new THREE.Mesh(e.g, e.mat); q.renderOrder = e.order; m.add(q); }
    const bar = [K.blue, K.white].map((q, i) => { const b = new THREE.Mesh(K.barG, q); b.position.set(i ? -0.34 : 0.34, 1.0, 0.6); m.add(b); return b; });
    const glow = new THREE.Sprite(K.glowB); glow.position.set(0, 1.25, 0.6); m.add(glow); const under = new THREE.Sprite(K.glowB); under.position.set(0, -0.9, -1); m.add(under);
    for (const x of [ud.engX, -ud.engX]){ const e = new THREE.Sprite(K.glowE); e.position.set(x, 0, -8.1); e.scale.setScalar(2.1); m.add(e); }
    // the pilot's big white glove, pointing down: "land, please"
    const arm = new THREE.Group(); { const box = (w, h, l, q, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, l), q); b.position.set(x, y, z); arm.add(b); return b; };
      box(1.5, 0.34, 0.34, K.sleeve, 0.85, 0.3, 0); box(0.2, 0.5, 0.5, K.glove, 1.6, 0.3, 0); box(0.62, 0.62, 0.74, K.glove, 1.95, 0.26, 0); box(0.26, 1.15, 0.26, K.glove, 2.12, -0.6, 0.24); for (const z of [-0.02, -0.26]) box(0.3, 0.3, 0.2, K.glove, 2.14, -0.14, z); box(0.22, 0.24, 0.6, K.glove, 1.8, 0.4, 0.5).rotation.x = -0.4; }
    arm.position.set(0, 0.62, 3.4); arm.visible = false; m.add(arm);
    m.visible = false; m.name = 'policeJet'; scene.add(m); try { renderer.compile(m, camera, scene); } catch (e){}
    const F = { m, glow: [glow, under], bar, arm, x: 0, y: 0, z: 0, h: 0, p: 0, r: 0, v: 0, vy: 0, st: 'off', t: 0, side: 1, n: made.length, sees: false, eyeT: 0, minY: LOW_Y, ground: 0, rock: 0, crossed: false, dist: 1e9 }; made.push(F); return F;
  }

  /* ---- flares: bright, harmless, falling slowly. One draw call, hidden when there are none ---- */
  const FN = 30; let fl = null, fi = 0;
  function flares(){
    if (fl) return fl; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FN * 3).fill(-999), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(FN * 3), 3));
    const m = new THREE.Points(g, new THREE.PointsMaterial({ map: glowTex, size: 4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.frustumCulled = false; m.visible = false; m.name = 'policeFlares'; scene.add(m);
    return (fl = { m, on: 0, q: Array.from({ length: FN }, () => ({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 })) });
  }
  function flare(F, keep = 0.86, wide = 26){ const q = flares().q[fi++ % FN], s = (R() - 0.5) * wide; q.t = 2.6; q.x = F.x - Math.sin(F.h) * 8; q.y = F.y - 0.5; q.z = F.z - Math.cos(F.h) * 8; q.vx = Math.sin(F.h) * F.v * keep + Math.cos(F.h) * s; q.vy = 4 + R() * 6; q.vz = Math.cos(F.h) * F.v * keep - Math.sin(F.h) * s; fl.on = 1; }
  function stepFlares(dt){
    if (!fl || !fl.on) return; let n = 0; const P = fl.m.geometry.attributes.position, C = fl.m.geometry.attributes.color;
    fl.q.forEach((q, i) => { if (q.t > 0){ q.t -= dt; const k = Math.exp(-0.5 * dt); q.vx *= k; q.vz *= k; q.vy -= 7 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; }
      const a = q.t > 0 ? Math.min(1, q.t) * (0.7 + R() * 0.3) * (HDR > 1 ? 1.25 : 1) : 0; if (a) n++; P.setXYZ(i, q.x, a ? q.y : -999, q.z); C.setXYZ(i, a, a * (i % 3 ? 0.62 : 0.4), a * (i % 3 ? 0.2 : 0.42)); });
    P.needsUpdate = C.needsUpdate = true; fl.on = n; fl.m.visible = n > 0;
  }

  /* ---- eyes: is the way from (x,y,z) to the plane free? At most 8 points, no allocation ---- */
  function clear(F, T){
    for (let i = 1; i < 9; i++){ const u = i / 9, x = F.x + (T.x - F.x) * u, y = F.y + (T.y + 2 - F.y) * u, z = F.z + (T.z - F.z) * u;
      if (y < 165 && inBuilding(x, z, y)) return false; for (const c of skyCones){ const d = Math.hypot(x - c.x, z - c.z); if (d < c.R && y < c.H * (1 - d / c.R) - 2) return false; } }
    return true;
  }
  // the lowest safe height here and on the way ahead
  function floorAt(F){
    let f = LOW_Y; const s = Math.sin(F.h) * F.v, c = Math.cos(F.h) * F.v;
    for (let i = 0; i < 4; i++){ const x = F.x + s * i * 1.5, z = F.z + c * i * 1.5, g = acSurf(x, z).g; if (!i) F.ground = g; f = Math.max(f, g > 3 ? g + 38 : LOW_Y, Math.abs(x) < 540 && Math.abs(z) < 540 ? CITY_Y : 0); }
    F.minY = f;
  }

  /** put one in the air behind the plane T */
  function send(T, n, back){
    const F = made.find(q => q.st === 'off') || (made.length < 8 ? build() : null); if (!F) return null;
    Object.assign(F, { x: T.x - Math.sin(T.h) * back, y: Math.max(T.y + 60, LOW_Y), z: T.z - Math.cos(T.h) * back, h: T.h, p: 0, r: 0, v: Math.max(90, T.v + 40), vy: 0, st: 'join', t: 0, side: n % 2 ? -1 : 1, sees: false, eyeT: 0, rock: 0, crossed: false, dist: 1e9 });
    floorAt(F); F.y = Math.max(F.y, F.minY); F.m.visible = true; pose(F, 0); list.push(F); return F;
  }
  function drop(F){ const i = list.indexOf(F); if (i >= 0) list.splice(i, 1); F.st = 'off'; F.m.visible = false; }
  function leave(){ for (const F of list) if (F.st !== 'leave'){ F.st = 'leave'; F.t = 4; F.sees = false; F.arm.visible = false; } }
  function hide(){ while (list.length) drop(list[0]); if (fl){ for (const q of fl.q) q.t = 0; fl.on = 0; fl.m.visible = false; } }

  // where each one wants to be, in the plane's own directions: a ahead, b to the left, c higher. T: the plane (or where they last saw it)
  const W = { a: 0, b: 0, c: 0 };
  // (beside you and well ahead, so that you see it; further ahead on a tall narrow phone screen)
  function want(F){
    const s = F.side, t = game.time + F.n * 3, q = clamp(1.5 - camera.aspect, 0, 1) * 1.2;
    if (F.st === 'escort') { W.a = 42 + q * 24 + Math.sin(t * 0.5) * 5; W.b = s * (34 - q * 14 + Math.sin(t * 0.37) * 4); W.c = 4 + Math.sin(t * 0.8) * 1.5; }
    else if (F.st === 'block'){ const u = clamp(1 - F.t / F.t0, 0, 1), e = u * u * (3 - 2 * u); W.a = 74; W.b = s * 46 * (1 - 2 * e); W.c = 5; }
    else if (F.st === 'flares'){ W.a = 24 + q * 45; W.b = s * (44 - q * 21); W.c = 9; }
    else if (F.st === 'hunt' && F.n % 2){ const k = F.n >> 1; W.a = 62 + q * 30 + k * 34 + Math.sin(t * 0.5) * 10; W.b = s * (54 - q * 24 + k * 22 + Math.sin(t * 0.4) * 8); W.c = 14 + k * 7 + Math.sin(t * 0.8) * 3; }   // half of them fly beside you, where you can see them
    else if (F.st === 'hunt'){ W.a = -210 - (F.n % 4) * 32; W.b = s * (30 + (F.n >> 1) * 26 + Math.sin(t * 0.6) * 14); W.c = 10 + (F.n % 3) * 9 + Math.sin(t * 0.9) * 6; }
    else if (F.st === 'attack'){ W.a = -115 - (F.n % 3) * 25; W.b = s * (7 + Math.sin(t * 1.1) * 9); W.c = 5 + Math.sin(t * 1.4) * 4; }
    else if (F.st === 'pass'){ W.a = 78 + q * 24; W.b = s * (36 - q * 16 + Math.sin(t) * 6); W.c = 12; }
    else if (F.st === 'gap'){ W.a = -F.back; W.b = s * 130; W.c = 45; }
    else { W.a = -10; W.b = s * 48; W.c = 10; }
  }
  /** fly one fighter for dt seconds. T { x, y, z, h, v, vy } is what it follows, pl is the real plane (never touched), turn: how fast it may turn */
  function fly(F, dt, T, pl, turn, orbit){
    F.t -= dt; let hd, v, ty, vyT = T.vy || 0; const fx = Math.sin(T.h), fz = Math.cos(T.h), dx0 = T.x - F.x, dz0 = T.z - F.z, far0 = Math.hypot(dx0, dz0), quick = far0 > 800 ? 1.9 : 1;
    if (F.st === 'leave'){ hd = F.h + F.side * 0.5; v = Math.max(110, F.v + 20 * dt); ty = F.y + 90; vyT = 25; }
    else if (orbit){   // round and round above the place
      const a = Math.atan2(-dx0, -dz0), q = F.n % 2 ? -1 : 1, k = clamp((far0 - orbit) / 160, -1, 1.45); hd = a + q * (PI / 2 + k); v = clamp(78 + Math.max(0, far0 - orbit) * 0.2, 78, 170); ty = Math.max(180 + F.n * 25, F.minY); vyT = 0; }
    else {
      want(F); const ex = T.x + fx * W.a + fz * W.b - F.x, ez = T.z + fz * W.a - fx * W.b - F.z, al = ex * fx + ez * fz, la = ex * fz - ez * fx, d = Math.hypot(ex, ez); F.off = d; ty = T.y + W.c;
      if (d > 260 && F.st !== 'gap'){ const L = Math.min(3, d / 160); hd = Math.atan2(ex + fx * T.v * L, ez + fz * T.v * L); v = T.v + (d > 800 ? 110 : clamp(d * 0.2, 30, 60)); }
      else { v = T.v + clamp(al * 0.5, F.st === 'gap' ? -T.v * 0.5 : -45, 60); hd = T.h + Math.asin(clamp(clamp(la * 0.7, -40, 40) / Math.max(v, 75), -0.7, 0.7)); }
      v = Math.max(F.st === 'gap' ? 58 : 75, v); }
    const dh = clamp(wrapA(hd - F.h) * 2.6, -turn * quick, turn * quick); F.h = wrapA(F.h + dh * dt); v = Math.min(v, F.top || 999); F.v += clamp(v - F.v, -32 * dt, (quick > 1 ? 70 : 38) * dt);
    if ((F.floorT = (F.floorT || 0) - dt) <= 0){ F.floorT = 0.25; floorAt(F); }
    const low = F.y < F.minY, vy = low ? clamp((F.minY - F.y) * 1.4, 18, 95) : clamp((Math.max(ty, F.minY) - F.y) * 0.9, -45, 60) + (F.y > F.minY + 4 ? vyT : Math.max(0, vyT)); F.vy += (vy - F.vy) * Math.min(1, dt * (low ? 5 : 2.6));
    F.x += Math.sin(F.h) * F.v * dt; F.z += Math.cos(F.h) * F.v * dt; F.y = Math.max(F.y + F.vy * dt, F.ground + 12);
    // never too near: they slide away from you, and from each other
    const px = F.x - pl.x, py = F.y - pl.y - 2, pz = F.z - pl.z, D = Math.hypot(px, py, pz); F.dist = D;
    if (D < 34){ const k = D < KEEP ? KEEP - D : 0, m = (k + (34 - D) * 1.6 * dt) / Math.max(D, 0.1); F.x += px * m; F.y = Math.max(F.y + py * m, F.ground + 8); F.z += pz * m; F.dist = Math.max(D, KEEP); }
    for (const o of list) if (o !== F){ const ax = F.x - o.x, ay = F.y - o.y, az = F.z - o.z, q = Math.hypot(ax, ay, az); if (q < 30){ const m = (30 - q) * 1.5 * dt / Math.max(q, 0.1); F.x += ax * m; F.y += Math.abs(ay) * m + dt * 2; F.z += az * m; } }
    const bank = F.st === 'leave' ? F.side * 1.1 : clamp(F.v * dh / 11, -1.15, 1.15); F.r += (bank - F.r) * Math.min(1, dt * 3.2); F.p += (Math.atan2(F.vy, F.v) + 0.04 - F.p) * Math.min(1, dt * 4);
    F.rock = Math.max(0, F.rock - dt); pose(F, dt);
    if (F.st === 'leave' && F.t <= 0) drop(F);
  }
  function pose(F, dt){
    const m = F.m, K = kit, k = (game.time * 2.2 + F.n * 0.5) % 1, a = k < 0.12 || k > 0.24 && k < 0.36, b = k > 0.5 && k < 0.62 || k > 0.74 && k < 0.86; m.position.set(F.x, F.y, F.z); m.rotation.set(-F.p, F.h, -(F.r + Math.sin(F.rock * 5.2) * 0.42 * Math.min(1, F.rock)));
    for (const g of F.glow){ g.visible = a || b; g.scale.setScalar(a ? 3.6 : 2.6); } F.bar[0].visible = !b; F.bar[1].visible = !a;
    const show = F.st === 'escort' && F.rock <= 0; F.arm.visible = show; if (show){ F.arm.rotation.set(0, F.side > 0 ? PI : 0, 0); F.arm.position.y = 0.62 + Math.max(0, Math.sin(game.time * 7)) * 0.45; }
  }
  return { list, build, prep: () => jetBody(parts()), made, send, drop, leave, hide, fly, clear, flare, stepFlares, get flying(){ return list.length > 0 || !!(fl && fl.on); } };
}
