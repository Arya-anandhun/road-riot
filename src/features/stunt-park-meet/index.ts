// @ts-nocheck — converted from src/legacy/440-S-stunt-park-night-meet.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, COLLIDE_FNS, EXTRA_SPOTS, GROUND_BOXES, GROUND_FNS, LAND_TESTS, MAP_DRAWERS, MARK_FINDERS, RESET_FNS, SET, ST, SURF_FNS, TP, clamp, fmtR, game, gameEvent, keys, lerp, onHook, raw, wrapA } from '@core';

/** boots exactly where src/legacy/440-S-stunt-park-night-meet.js used to run (src/modules/index.ts) */
export const slot = '440-S-stunt-park-night-meet';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    srRivalStep: any;
    readonly SR_CORK: any;
  }
}

export function init(): void {
  const { HDR, scene, camera, groundAt, rings, makeLabel, makeBeacon, lodCars, bakeDeep, makeCar, newCar, freeObj,
    makePerson, SURF, vFr, stepCar, collideBox, wallBounce, collideWorld, syncMesh, persist, statsFor, focus,
    objMarker, setObjective, endMission, IST, hash3, isTouch, blip, banner, addCash, setHeat, mapC, placePlayer,
    startMode, addStyle, emitSparks, addXP, perfIndex, classOf, carPI, clsBadge, FINISH, paintOf, inCar,
    randomCarSpec } = LG;
  provide({ srRivalStep, get SR_CORK(){ return SR_CORK; } });   // SR_CORK: read by src/systems/frame
  // ---
  /*@@JS_S@@*/
  // ===== group S: Pattaasu Stunt Park and the Alai Night Meet =====
  // Pattaasu ("firecracker") Stunt Park fills the empty land south of Fort Town and west of the expressway (drive south off
  // the Fort Town ring road). Ramps, the mega jump and the half-pipe's lower curve are ground heights (GROUND_FNS): the car
  // drives up them and leaves a kicker's lip with the ramp's angle. Loops, the corkscrew, the wall ride and half-pipe airs
  // lock the car onto a curve when it is fast enough (loopRun.run, see updatePlayerCar) and drop it off if it slows too much.
  // The Alai Night Meet is a car park on the beach north of the city: show your car on the stage, the crowd rates it, then
  // race or drift-battle the drivers there.
  const SRP = { x0: -1056, x1: -524, z0: 662, z1: 1196, cx: -790, cz: 929, name: 'Pattaasu Stunt Park' };
  const SRM = { x0: 540, x1: 598, z0: -724, z1: -646, cx: 566, cz: -685, name: 'Alai Night Meet' };
  const SR = { on: null, warnT: 0, pipeCD: 0, openT: 0, jump: null, inPark: false, inMeet: false, visT: 0, meetBusy: null, panel: null, dirtT: 0, hp: 0, wall: 0, done: new Set(), rival: null };
  const srSolidMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const srNeonMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const srPoolMat = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }); })();

  /* ---------- building blocks: everything static is welded into a few vertex-coloured meshes ---------- */
  const srBatch = () => ({ p: [], n: [], c: [], uv: [] });
  const _srM = new THREE.Matrix4(), _srQ = new THREE.Quaternion(), _srV = new THREE.Vector3(), _srS = new THREE.Vector3(), _srC = new THREE.Color(), _srE = new THREE.Euler(0, 0, 0, 'YXZ');
  const srUnitBox = new THREE.BoxGeometry(1, 1, 1).toNonIndexed();
  function srGeo(B, geo, col, m){
    const g = (geo.index ? geo.toNonIndexed() : geo.clone()); if (m) g.applyMatrix4(m);
    const P = g.attributes.position.array, N = g.attributes.normal.array; _srC.set(col);
    for (let i = 0; i < P.length; i++){ B.p.push(P[i]); B.n.push(N[i]); }
    for (let i = 0; i < P.length; i += 3) B.c.push(_srC.r, _srC.g, _srC.b);
    g.dispose();
  }
  function srBox(B, x, y, z, sx, sy, sz, col, ry, rx, rz){ _srE.set(rx || 0, ry || 0, rz || 0); _srQ.setFromEuler(_srE); _srM.compose(_srV.set(x, y, z), _srQ, _srS.set(sx, sy, sz)); srGeo(B, srUnitBox, col, _srM); }
  function srTri(B, a, b, c, col){
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    _srC.set(col); for (const p of [a, b, c]){ B.p.push(p[0], p[1], p[2]); B.n.push(nx, ny, nz); B.c.push(_srC.r, _srC.g, _srC.b); }
  }
  const srQuad = (B, a, b, c, d, col) => { srTri(B, a, b, c, col); srTri(B, a, c, d, col); };
  function srMesh(B, mat, cast){
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    if (B.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
    g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = !cast || mat === srSolidMat; m.matrixAutoUpdate = false; return m;
  }
  // a glowing pool of light on the ground (night only)
  function srPool(B, x, z, r, col){ _srC.set(col); const P = [[x - r, z - r, 0, 0], [x + r, z - r, 1, 0], [x + r, z + r, 1, 1], [x - r, z - r, 0, 0], [x + r, z + r, 1, 1], [x - r, z + r, 0, 1]];
    for (const [px, pz, u, v] of P){ B.p.push(px, 0.06, pz); B.n.push(0, 1, 0); B.c.push(_srC.r, _srC.g, _srC.b); B.uv.push(u, v); } }
  // a string of little triangle flags hanging between two points
  function srBunting(B, a, b, n, cols){
    for (let k = 0; k < n; k++){
      const t0 = k / n, t1 = (k + 0.7) / n, P = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(t * Math.PI) * 1.6, a[2] + (b[2] - a[2]) * t];
      const p0 = P(t0), p1 = P(t1), m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2 - 0.9, (p0[2] + p1[2]) / 2];
      srTri(B, p0, p1, m, cols[k % cols.length]);
    }
  }
  // a flag on a pole
  function srFlag(B, x, z, h, col, ry){ srBox(B, x, h / 2, z, 0.18, h, 0.18, 0xdedee6); const fx = Math.cos(ry || 0), fz = -Math.sin(ry || 0);
    srQuad(B, [x, h - 0.2, z], [x + fx * 3, h - 0.5, z + fz * 3], [x + fx * 3, h - 2.2, z + fz * 3], [x, h - 2, z], col); }

  /* ---------- ramps: ground heights with a lip you fly off ---------- */
  const SR_PIECES = [];
  const srSS = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const srProf = {
    kick: (H, e) => u => H * Math.pow(u, e || 1.6),
    land: H => u => H * (1 - u),
    flat: H => () => H,
  };
  // cx, cz: centre; a: the way you drive up it (0 = +z); L long, W wide
  function srRamp(o){
    o.kind = 'ramp'; o.fx = Math.sin(o.a); o.fz = Math.cos(o.a); o.prof = o.prof || srProf.kick(o.H, o.e);
    const dh = (o.prof(1) - o.prof(0.97)) / (0.03 * o.L); o.sin = dh / Math.hypot(1, dh);
    const hx = Math.abs(o.fx) * o.L / 2 + Math.abs(o.fz) * o.W / 2, hz = Math.abs(o.fz) * o.L / 2 + Math.abs(o.fx) * o.W / 2;
    o.bb = [o.cx - hx, o.cz - hz, o.cx + hx, o.cz + hz]; SR_PIECES.push(o); return o;
  }
  const srLocal = (o, x, z) => { const dx = x - o.cx, dz = z - o.cz; return [(dx * o.fx + dz * o.fz) / o.L + 0.5, dx * o.fz - dz * o.fx]; };
  // quarter pipe: the wall runs along x from x0 to x1; its foot is at z = zb and it rises toward z = zb + dir * R
  function srQP(o){ o.kind = 'qp'; const z1 = o.zb + o.dir * (o.R + o.deck); o.bb = [o.x0, Math.min(o.zb, z1), o.x1, Math.max(o.zb, z1)]; SR_PIECES.push(o); return o; }
  function srPieceH(o, x, z){
    if (x < o.bb[0] || x > o.bb[2] || z < o.bb[1] || z > o.bb[3]) return -1;
    if (o.kind === 'ramp'){ const [u, ac] = srLocal(o, x, z); if (u < 0 || u > 1 || Math.abs(ac) > o.W / 2) return -1; return o.prof(u); }
    const d = (z - o.zb) * o.dir; if (d < 0) return -1;
    if (d <= o.R * 0.7) return o.R - Math.sqrt(o.R * o.R - d * d);
    return o.R;   // the steep top of the curve and the deck: a wall from below, a platform from above
  }
  const SR_GC = 16, SR_GW = Math.ceil((SRP.x1 - SRP.x0) / SR_GC), SR_GH = Math.ceil((SRP.z1 - SRP.z0) / SR_GC), SR_GRID = [];
  function srGround(x, z){
    const i = Math.floor((x - SRP.x0) / SR_GC), j = Math.floor((z - SRP.z0) / SR_GC), L = SR_GRID[j * SR_GW + i];
    if (!L) return 0; let h = 0; for (const o of L){ const v = srPieceH(o, x, z); if (v > h) h = v; } return h;
  }

  /* ---------- curves the car locks onto: loops, corkscrew, wall ride ---------- */
  // a path is sampled every ~0.5 m: position, direction of travel (t) and the car's up (n, pointing off the track)
  function srPath(fn, n){
    const P = { n: n + 1, px: new Float32Array(n + 1), py: new Float32Array(n + 1), pz: new Float32Array(n + 1), tx: new Float32Array(n + 1), ty: new Float32Array(n + 1), tz: new Float32Array(n + 1),
      nx: new Float32Array(n + 1), ny: new Float32Array(n + 1), nz: new Float32Array(n + 1), s: new Float32Array(n + 1) };
    for (let i = 0; i <= n; i++){ const [p, up] = fn(i / n); P.px[i] = p[0]; P.py[i] = p[1]; P.pz[i] = p[2]; P.nx[i] = up[0]; P.ny[i] = up[1]; P.nz[i] = up[2]; }
    srFinish(P); return P;
  }
  function srFinish(P){
    const n = P.n - 1; let s = 0;
    for (let i = 0; i <= n; i++){
      if (i) s += Math.hypot(P.px[i] - P.px[i - 1], P.py[i] - P.py[i - 1], P.pz[i] - P.pz[i - 1]); P.s[i] = s;
      const a = Math.max(0, i - 1), b = Math.min(n, i + 1); let tx = P.px[b] - P.px[a], ty = P.py[b] - P.py[a], tz = P.pz[b] - P.pz[a]; const l = Math.hypot(tx, ty, tz) || 1; tx /= l; ty /= l; tz /= l;
      let nx = P.nx[i], ny = P.ny[i], nz = P.nz[i]; const d = nx * tx + ny * ty + nz * tz; nx -= tx * d; ny -= ty * d; nz -= tz * d; const m = Math.hypot(nx, ny, nz) || 1;
      P.tx[i] = tx; P.ty[i] = ty; P.tz[i] = tz; P.nx[i] = nx / m; P.ny[i] = ny / m; P.nz[i] = nz / m;
    }
    P.L = s;
  }
  function srReverse(P){
    const R = { n: P.n }; for (const k of ['px', 'py', 'pz', 'nx', 'ny', 'nz']) R[k] = P[k].slice().reverse();
    for (const k of ['tx', 'ty', 'tz', 's']) R[k] = new Float32Array(P.n); srFinish(R); return R;
  }
  function srAt(P, s, o){
    let lo = 0, hi = P.n - 1; s = clamp(s, 0, P.L); while (hi - lo > 1){ const m = (lo + hi) >> 1; if (P.s[m] <= s) lo = m; else hi = m; }
    const k = (s - P.s[lo]) / ((P.s[hi] - P.s[lo]) || 1);
    o.x = lerp(P.px[lo], P.px[hi], k); o.y = lerp(P.py[lo], P.py[hi], k); o.z = lerp(P.pz[lo], P.pz[hi], k);
    let tx = lerp(P.tx[lo], P.tx[hi], k), ty = lerp(P.ty[lo], P.ty[hi], k), tz = lerp(P.tz[lo], P.tz[hi], k), l = Math.hypot(tx, ty, tz) || 1; o.tx = tx / l; o.ty = ty / l; o.tz = tz / l;
    let nx = lerp(P.nx[lo], P.nx[hi], k), ny = lerp(P.ny[lo], P.ny[hi], k), nz = lerp(P.nz[lo], P.nz[hi], k); l = Math.hypot(nx, ny, nz) || 1; o.nx = nx / l; o.ny = ny / l; o.nz = nz / l;
    return o;
  }
  // the slowest you can enter and still make it round (the same sums the ride uses, without the gas)
  function srSim(P, v0){ const o = {}; let s = 0, v = v0; for (let k = 0; k < 6000 && s < P.L; k++){ srAt(P, s, o); v = Math.max(3, v + (-9.81 * 0.6 * o.ty - 0.4) / 60); if (P.minV(o, v)) return false; s += v / 60; } return true; }
  function srNeed(P){ let a = 4, b = 70; for (let k = 0; k < 14; k++){ const m = (a + b) / 2; if (srSim(P, m)) b = m; else a = m; } return b; }
  const SR_LOCKS = [];
  function srLockEl(P, o){
    for (const Q of o.both ? [P, srReverse(P)] : [P]){
      Q.minV = o.minV; Q.label = o.label; Q.pts = o.pts; Q.id = o.id; Q.keepH = o.keepH;
      const E = { P: Q, id: o.id, name: o.name, x: Q.px[0], z: Q.pz[0], tx: Q.tx[0], tz: Q.tz[0] };
      const l = Math.hypot(E.tx, E.tz) || 1; E.tx /= l; E.tz /= l; E.need = srNeed(Q); SR_LOCKS.push(E);
    }
  }
  const _srU = new THREE.Vector3(), _srT = new THREE.Vector3(), _srX = new THREE.Vector3(), _srMB = new THREE.Matrix4(), _srA = {};
  // point the car along t with its roof toward n
  function srPose(x, y, z, tx, ty, tz, nx, ny, nz){
    _srT.set(tx, ty, tz); _srU.set(nx, ny, nz); _srX.crossVectors(_srU, _srT).normalize(); _srU.crossVectors(_srT, _srX);
    _srMB.makeBasis(_srX, _srU, _srT); game.player.mesh.position.set(x, y, z); game.player.mesh.quaternion.setFromRotationMatrix(_srMB);
  }
  const srSpd = v => SET.mph ? Math.round(v * 2.237) + ' mph' : Math.round(v * 3.6) + ' km/h';
  function srStartLock(E, s0, v){
    const R = { E, P: E.P, s: Math.max(0, s0), v, maxY: 0 };
    game.loopRun = { run: dt => srRun(R, dt), sr: R }; game.player.onRamp = null; blip(300, .2, 'triangle');
  }
  function srRun(R, dt){
    const P = R.P, a = srAt(P, R.s, _srA);
    R.v = Math.max(3, R.v + (-game.GRAV * 0.6 * a.ty + (keys.gas ? 2 : 0) - 0.4) * dt); if (R.v > 75) R.v = 75;
    if (P.minV(a, R.v)){   // too slow: off you fall
      game.loopRun = null; Object.assign(game.player, { x: a.x, y: a.y, z: a.z, vx: a.tx * R.v, vz: a.tz * R.v, vy: a.ty * R.v, gy: 0, onRamp: null, roll: 0, slopeP: 0, yr: 0 });
      if (Math.hypot(a.tx, a.tz) > 0.3) game.player.h = Math.atan2(a.tx, a.tz);
      banner('TOO SLOW!', 'You fell off · go faster next time', 'var(--pink)'); blip(160, .3, 'sawtooth'); game.shake = 0.5; syncMesh(game.player, 0); return R.v;
    }
    R.s += R.v * dt; R.maxY = Math.max(R.maxY, a.y);
    if (R.s >= P.L){
      const e = srAt(P, P.L, _srA); game.loopRun = null;
      Object.assign(game.player, { x: e.x, z: e.z, y: groundAt(e.x, e.z), vx: e.tx * R.v, vz: e.tz * R.v, vy: 0, h: Math.atan2(e.tx, e.tz), roll: 0, slopeP: 0, yr: 0, onRamp: null }); game.player.gy = game.player.y;
      syncMesh(game.player, 0); addStyle(P.label, P.pts); srHit(P.id); blip(1100, .3, 'triangle'); setTimeout(() => blip(1480, .2, 'triangle'), 120);
      return R.v;
    }
    const b = srAt(P, R.s, _srA);
    Object.assign(game.player, { x: b.x, y: b.y, z: b.z, gy: b.y, vx: b.tx * R.v, vz: b.tz * R.v, vy: 0 });
    game.player.h = P.keepH != null ? P.keepH : Math.hypot(b.tx, b.tz) > 0.2 ? Math.atan2(b.tx, b.tz) : game.player.h;
    if (P.id === 'wall'){   // on the wall: aim the chase camera a little outward, so it sits inside the bowl instead of in the wall
      const ox = b.x - SR_WALL.cx, oz = b.z - SR_WALL.cz, sd = Math.sign(Math.cos(game.player.h) * ox - Math.sin(game.player.h) * oz); game.player.h += sd * 0.6 * (1 - b.ny); }
    syncMesh(game.player, 1); srPose(b.x, b.y, b.z, b.tx, b.ty, b.tz, b.nx, b.ny, b.nz);
    return R.v;
  }

  /* ---------- half-pipe airs: up the curve, straight up past the lip, spin round, back down ---------- */
  function srStartPipe(Q, v, va){
    const R = { Q, ph: 'up', a: 0, v, va, x: clamp(game.player.x, Q.x0 + 2, Q.x1 - 2), y: 0, vy: 0, t: 0, T: 1, spin: 0, extra: 0, top: 0 };
    game.loopRun = { run: dt => srPipe(R, dt), sr: R }; game.player.onRamp = null; blip(300, .2, 'triangle');
  }
  const _srQa = new THREE.Quaternion(), _srQb = new THREE.Quaternion(), _srQc = new THREE.Quaternion(), _srAx = new THREE.Vector3();
  function srPipe(R, dt){
    const Q = R.Q, w = Q.dir, Rq = Q.R, h0 = w > 0 ? 0 : Math.PI; R.x = clamp(R.x + R.va * dt, Q.x0 + 1, Q.x1 - 1); R.va *= Math.exp(-0.3 * dt);
    if (R.ph === 'up'){
      R.v -= game.GRAV * 0.75 * Math.sin(R.a) * dt; R.a += R.v / Rq * dt;
      if (R.v < 1.5){ R.ph = 'back'; R.v = 1.5; }
      else if (R.a >= Math.PI / 2){ R.ph = 'air'; R.a = Math.PI / 2; R.vy = Math.min(R.v, 8 + R.v * 0.3); R.y = Rq; R.t = 0; R.T = Math.max(0.2, 2 * R.vy / game.GRAV); }
    } else if (R.ph === 'air'){
      R.vy -= game.GRAV * dt; R.y += R.vy * dt; R.t += dt; R.top = Math.max(R.top, R.y - Rq);
      // hold left or right in the air to spin; let go and it finishes the turn it is on
      const st = (keys.left ? 1 : 0) - (keys.right ? 1 : 0) || (game.padSteer || 0), TAU = Math.PI * 2;
      if (st) R.extra += st * dt * 7; else { const tg = Math.round(R.extra / TAU) * TAU; R.extra += clamp(tg - R.extra, -7 * dt, 7 * dt); }
      if (R.y <= Rq && R.vy < 0){ R.ph = 'down'; R.v = -R.vy; R.a = Math.PI / 2; R.y = Rq; R.spins = Math.round(Math.abs(R.extra) / TAU); R.extra = 0; }
    } else { R.v += game.GRAV * 0.75 * Math.sin(R.a) * dt; R.a -= R.v / Rq * dt; }
    if (R.ph === 'air'){
      const px = R.x, py = R.y, pz = Q.zb + w * (Rq - 0.05);
      // nose up with the roof toward the pit, turning to nose down: a half turn about the line out of the wall
      _srU.set(0, 0, -w); _srT.set(0, 1, 0); _srX.crossVectors(_srU, _srT); _srMB.makeBasis(_srX, _srU, _srT); _srQa.setFromRotationMatrix(_srMB);
      _srT.set(0, -1, 0); _srX.crossVectors(_srU, _srT); _srMB.makeBasis(_srX, _srU, _srT); _srQb.setFromRotationMatrix(_srMB);
      const k = clamp(R.t / R.T, 0, 1); _srQc.copy(_srQa).slerp(_srQb, k * k * (3 - 2 * k));
      _srQa.setFromAxisAngle(_srAx.set(0, 1, 0), R.extra); _srQc.premultiply(_srQa);
      Object.assign(game.player, { x: px, y: py, z: pz, gy: py, vx: R.va, vz: 0, vy: 0 }); game.player.h = k < 0.5 ? h0 : h0 + Math.PI;
      syncMesh(game.player, 1); game.player.mesh.position.set(px, py, pz); game.player.mesh.quaternion.copy(_srQc);
      return Math.abs(R.vy);
    }
    if (R.a <= 0 && R.ph !== 'up'){
      game.loopRun = null; const back = R.ph === 'back';
      Object.assign(game.player, { x: R.x, z: Q.zb - w * 0.3, y: 0, gy: 0, vy: 0, vx: R.va, vz: -w * R.v, roll: 0, slopeP: 0, yr: 0, onRamp: null }); game.player.h = back ? h0 : h0 + Math.PI;
      syncMesh(game.player, 0);
      if (!back){ const pts = Math.round(300 + R.top * 70 + (R.spins || 0) * 500); addStyle(R.spins ? `HALF-PIPE ${R.spins * 360}°` : `HALF-PIPE AIR ${R.top.toFixed(0)} m`, pts); srHit('pipe'); blip(1100, .25, 'triangle'); }
      return R.v;
    }
    R.a = clamp(R.a, 0, Math.PI / 2);
    const sa = Math.sin(R.a), ca = Math.cos(R.a), px = R.x, py = Rq * (1 - ca), pz = Q.zb + w * Rq * sa, dn = R.ph === 'down';
    const fY = dn ? -sa : sa, fZ = dn ? -w * ca : w * ca, sg = R.ph === 'back' ? -1 : 1;   // rolling back: still facing the wall
    Object.assign(game.player, { x: px, y: py, z: pz, gy: py, vx: R.va, vz: fZ * R.v * sg, vy: 0 }); game.player.h = dn ? h0 + Math.PI : h0;
    syncMesh(game.player, 1); srPose(px, py, pz, 0, fY, fZ, 0, ca, -w * sa);
    return R.v;
  }

  /* ---------- the park's pieces ---------- */
  const SR_R = {
    mega: srRamp({ id: 'mega', cx: -1010, cz: 862, a: 0, L: 36, W: 16, H: 10, launch: 1.12, c1: 0xff4fa3, c2: 0xfff3f8 }),
    megaLand: srRamp({ id: 'megaLand', cx: -1010, cz: 990, a: 0, L: 100, W: 20, H: 9, prof: srProf.land(9), c1: 0x8a6cff, c2: 0xd8d0f0 }),
    small: srRamp({ id: 'small', cx: -950, cz: 744, a: 0, L: 8, W: 12, H: 1.6, launch: 1.05, c1: 0x5ef2ff, c2: 0x1a6a8a }),
    medium: srRamp({ id: 'medium', cx: -950, cz: 846, a: 0, L: 12, W: 12, H: 3, launch: 1.05, c1: 0xffd166, c2: 0x8a5a10 }),
    large: srRamp({ id: 'large', cx: -950, cz: 968, a: 0, L: 16, W: 12, H: 5, launch: 1.08, c1: 0xff7a1a, c2: 0x6a2a10 }),
    target: srRamp({ id: 'target', cx: -875, cz: 768, a: 0, L: 16, W: 10, H: 4.5, launch: 1.0, c1: 0x9dff3a, c2: 0x2a5a10 }),
    k1: srRamp({ id: 'k1', cx: -720, cz: 960, a: Math.PI / 2, L: 7, W: 8, H: 1.4, launch: 1.05, c1: 0xff4fa3, c2: 0x3a1030 }),
    k2: srRamp({ id: 'k2', cx: -660, cz: 1130, a: -Math.PI / 2, L: 8, W: 8, H: 1.8, launch: 1.05, c1: 0x5ef2ff, c2: 0x103a4a }),
    k3: srRamp({ id: 'k3', cx: -760, cz: 880, a: Math.PI, L: 8, W: 8, H: 2, launch: 1.05, c1: 0xffd166, c2: 0x4a3a10 }),
    k4: srRamp({ id: 'k4', cx: -740, cz: 1090, a: Math.PI / 2, L: 8, W: 8, H: 1.6, launch: 1.05, c1: 0x9dff3a, c2: 0x2a4a10 }),
    k5: srRamp({ id: 'k5', cx: -700, cz: 1160, a: -Math.PI / 2, L: 9, W: 8, H: 2.4, launch: 1.06, c1: 0xff7a1a, c2: 0x4a2010 }),
    k6: srRamp({ id: 'k6', cx: -640, cz: 860, a: 0, L: 10, W: 8, H: 2.8, launch: 1.06, c1: 0x8a6cff, c2: 0x2a1a4a }),
  };
  const SR_PAD = { x: -875, z: 830, r: [4.5, 9, 14] };
  const SR_QP = [srQP({ x0: -935, x1: -855, zb: 1140, dir: -1, R: 7, deck: 4 }), srQP({ x0: -935, x1: -855, zb: 1172, dir: 1, R: 7, deck: 4 })];
  const SR_WALL = { cx: -800, cz: 1000, Rb: 36 };
  { // the wall ride's cross-section: a curved foot, then a straight wall leaning in at 70°
    const pr = []; let r = SR_WALL.Rb - 2.2, y = 0; for (let q = 0; q <= 14 && y < 8.2; q += 0.05){ const b = 1.22 * Math.min(1, q / 3); pr.push([q, r, y, b]); r += Math.cos(b) * 0.05; y += Math.sin(b) * 0.05; }
    SR_WALL.prof = pr; SR_WALL.qc = pr.find(p => p[2] >= 4.6)[0];
    SR_WALL.at = q => pr[clamp(Math.round(q / 0.05), 0, pr.length - 1)];
  }
  for (let j = 0; j < SR_GH; j++) for (let i = 0; i < SR_GW; i++){
    const x0 = SRP.x0 + i * SR_GC, z0 = SRP.z0 + j * SR_GC, L = SR_PIECES.filter(o => o.bb[0] < x0 + SR_GC && o.bb[2] > x0 && o.bb[1] < z0 + SR_GC && o.bb[3] > z0);
    SR_GRID[j * SR_GW + i] = L.length ? L : null;
  }
  const srLoopPath = (bx, bz, a, R, w) => { const fx = Math.sin(a), fz = Math.cos(a), rx = Math.cos(a), rz = -Math.sin(a);
    return srPath(u => { const th = u * Math.PI * 2, s = R * Math.sin(th), lat = w * (th - Math.sin(th)) / (Math.PI * 2);
      return [[bx + fx * s + rx * lat, R * (1 - Math.cos(th)), bz + fz * s + rz * lat], [-fx * Math.sin(th), Math.cos(th), -fz * Math.sin(th)]]; }, Math.ceil(R * 2 * Math.PI * 2)); };
  const SR_LOOP_A = { bx: -600, bz: 1060, a: Math.PI, R: 13, w: 8 }, SR_LOOP_B = { bx: -690, bz: 800, a: 0, R: 18, w: 10 }, SR_CORK = { bx: -560, bz: 760, a: 0, L: 70, R: 6 };
  const loopMin = R => (o, v) => o.ny < -0.15 && v * v < 9.81 * R * -o.ny * 0.75;
  const SR_PA = srLoopPath(SR_LOOP_A.bx, SR_LOOP_A.bz, SR_LOOP_A.a, SR_LOOP_A.R, SR_LOOP_A.w);
  const SR_PB = srLoopPath(SR_LOOP_B.bx, SR_LOOP_B.bz, SR_LOOP_B.a, SR_LOOP_B.R, SR_LOOP_B.w);
  const SR_PC = (() => { const C = SR_CORK, fx = Math.sin(C.a), fz = Math.cos(C.a), rx = Math.cos(C.a), rz = -Math.sin(C.a);
    return srPath(u => { const e = u * u * (3 - 2 * u), ph = e * Math.PI * 2, s = u * C.L, c = Math.cos(ph), sn = Math.sin(ph);
      return [[C.bx + fx * s + rx * C.R * sn, C.R * (1 - c), C.bz + fz * s + rz * C.R * sn], [-rx * sn, c, -rz * sn]]; }, 200); })();
  const SR_PW = (() => { const W = SR_WALL; return srPath(u => { const ph = Math.PI + u * Math.PI, e = srSS(0, 0.55, Math.min(ph - Math.PI, Math.PI * 2 - ph)), [, r, y, b] = W.at(W.qc * e), c = Math.cos(ph), s = Math.sin(ph);
    return [[W.cx + r * c, y, W.cz + r * s], [-Math.sin(b) * c, Math.cos(b), -Math.sin(b) * s]]; }, 260); })();
  srLockEl(SR_PA, { id: 'loopA', name: 'Pattaasu Loop', label: 'LOOP THE LOOP', pts: 1200, minV: loopMin(SR_LOOP_A.R), both: true, keepH: SR_LOOP_A.a });
  srLockEl(SR_PB, { id: 'loopB', name: 'the Giant Loop', label: 'GIANT LOOP!', pts: 2000, minV: loopMin(SR_LOOP_B.R), both: true, keepH: SR_LOOP_B.a });
  srLockEl(SR_PC, { id: 'cork', name: 'the Corkscrew', label: 'CORKSCREW', pts: 1500, minV: loopMin(SR_CORK.R), both: true });
  srLockEl(SR_PW, { id: 'wall', name: 'the Wall of Fire', label: 'WALL RIDE', pts: 1300, minV: (o, v) => o.ny < 0.8 && v < 9, both: true });
  // keepH: loops keep the camera behind you (heading fixed); set the reversed loops to face the other way
  for (const E of SR_LOCKS) if (E.P.keepH !== undefined && E.P.keepH !== null){ const h = Math.atan2(E.tx, E.tz); E.P.keepH = h; }

  /* ---------- the park's look ---------- */
  const srPark = new THREE.Group(); srPark.name = 'srPark'; scene.add(srPark);
  const srSignMat = (() => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 1024; const g = c.getContext('2d');
    const sign = (k, text, bg, fg, sub) => { const x = (k % 2) * 512, y = Math.floor(k / 2) * 128;
      const gr = g.createLinearGradient(x, y, x, y + 128); gr.addColorStop(0, bg[0]); gr.addColorStop(1, bg[1]); g.fillStyle = gr; g.fillRect(x, y, 512, 128);
      g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(x + 6, y + 6, 500, 116);
      g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${sub ? 70 : 84}px Teko, "Arial Narrow", sans-serif`; g.fillText(text, x + 256, y + (sub ? 52 : 68), 480);
      if (sub){ g.font = '600 26px "Chakra Petch", sans-serif'; g.fillStyle = '#fff3f8'; g.fillText(sub, x + 256, y + 100, 470); } };
    sign(0, 'PATTAASU', ['#ff4fa3', '#8a1a5a'], '#ffe14a', 'STUNT PARK · பட்டாசு'); sign(1, 'MEGA JUMP', ['#1a0f2e', '#3a1a5a'], '#ff4fa3');
    sign(2, 'LOOP THE LOOP', ['#0a2a3a', '#1a5a7a'], '#5ef2ff'); sign(3, 'GIANT LOOP', ['#2a0a3a', '#5a1a7a'], '#ff9af0');
    sign(4, 'CORKSCREW', ['#3a2a0a', '#7a5a1a'], '#ffd166'); sign(5, 'WALL OF FIRE', ['#3a0a0a', '#8a1a0a'], '#ffb03a');
    sign(6, 'HALF-PIPE', ['#0a1a3a', '#1a3a8a'], '#9fe8ff'); sign(7, 'BULLSEYE', ['#0a3a1a', '#1a7a3a'], '#9dff3a');
    sign(8, 'ALAI NIGHT MEET', ['#2a0a3a', '#ff4fa3'], '#fff3f8', 'CARS · MUSIC · SUNDAL'); sign(9, 'RAMP ALLEY', ['#3a1a0a', '#7a3a1a'], '#ffb08a');
    sign(10, 'STUNT CHALLENGES', ['#1a0f2e', '#5a2a8a'], '#ffd166', 'STOP HERE · PRESS F');
    const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t });
  })();
  // a sign board: atlas slot k, centred at (x, y, z), facing angle ry (0 = faces +z), readable from both sides
  function srSign(B, k, x, y, z, w, ry){
    const h = w / 4, u0 = (k % 2) * 0.5, v1 = 1 - Math.floor(k / 2) * 0.125, v0 = v1 - 0.125, fx = Math.sin(ry), fz = Math.cos(ry), rx = Math.cos(ry), rz = -Math.sin(ry);
    for (const sd of [1, -1]){
      const ox = fx * 0.06 * sd, oz = fz * 0.06 * sd, L = [x - rx * w / 2 * sd + ox, z - rz * w / 2 * sd + oz], Rr = [x + rx * w / 2 * sd + ox, z + rz * w / 2 * sd + oz];
      const P = [[L[0], y - h / 2, L[1], u0, v0], [Rr[0], y - h / 2, Rr[1], u0 + 0.5, v0], [Rr[0], y + h / 2, Rr[1], u0 + 0.5, v1], [L[0], y - h / 2, L[1], u0, v0], [Rr[0], y + h / 2, Rr[1], u0 + 0.5, v1], [L[0], y + h / 2, L[1], u0, v1]];
      for (const [px, py, pz, u, v] of P){ B.p.push(px, py, pz); B.n.push(fx * sd, 0, fz * sd); B.c.push(1, 1, 1); B.uv.push(u, v); }
    }
  }
  function srRampMesh(S, N, o){
    const m = Math.max(4, Math.ceil(o.L / 1.6)), P = (u, s, h) => [o.cx + o.fx * (u - 0.5) * o.L + o.fz * s * o.W / 2, h, o.cz + o.fz * (u - 0.5) * o.L - o.fx * s * o.W / 2];
    for (let k = 0; k < m; k++){
      const u0 = k / m, u1 = (k + 1) / m, h0 = o.prof(u0), h1 = o.prof(u1), col = k % 2 ? o.c1 : o.c2;
      srQuad(S, P(u0, -1, h0 + 0.02), P(u0, 1, h0 + 0.02), P(u1, 1, h1 + 0.02), P(u1, -1, h1 + 0.02), (k === m - 1 && o.launch) ? 0xffe14a : col);
      for (const s of [-1, 1]){ srQuad(S, P(u0, s, 0), P(u1, s, 0), P(u1, s, h1), P(u0, s, h0), 0x2a2238);
        const a = P(u0, s * 0.97, h0 + 0.05), b = P(u1, s * 0.97, h1 + 0.05), c = P(u1, s * 1.0, h1 + 0.35), d = P(u0, s * 1.0, h0 + 0.35); srQuad(N, a, b, c, d, o.c1); }
    }
    for (const u of [0, 1]){ const h = o.prof(u); if (h > 0.05) srQuad(S, P(u, -1, 0), P(u, 1, 0), P(u, 1, h), P(u, -1, h), 0x3a2a50); }
    if (o.launch) srQuad(N, P(0.995, -1, o.prof(0.995) + 0.06), P(0.995, 1, o.prof(0.995) + 0.06), P(1, 1, o.prof(1) + 0.3), P(1, -1, o.prof(1) + 0.3), 0xffe14a);
  }
  // a track ribbon along a path (loops, corkscrew), with glowing rails
  function srRibbon(S, N, P, w, c1, c2){
    const o = {}, step = 1.2, n = Math.ceil(P.L / step); let prev = null;
    for (let k = 0; k <= n; k++){
      const a = srAt(P, k / n * P.L, o), rx = a.ny * a.tz - a.nz * a.ty, ry = a.nz * a.tx - a.nx * a.tz, rz = a.nx * a.ty - a.ny * a.tx;
      const E = sd => [a.x + rx * w / 2 * sd - a.nx * 0.04, a.y + ry * w / 2 * sd - a.ny * 0.04, a.z + rz * w / 2 * sd - a.nz * 0.04];
      const cur = { L: E(-1), R: E(1), Lb: [E(-1)[0] - a.nx * 0.4, E(-1)[1] - a.ny * 0.4, E(-1)[2] - a.nz * 0.4], Rb: [E(1)[0] - a.nx * 0.4, E(1)[1] - a.ny * 0.4, E(1)[2] - a.nz * 0.4],
        Lt: [E(-1)[0] + a.nx * 0.55, E(-1)[1] + a.ny * 0.55, E(-1)[2] + a.nz * 0.55], Rt: [E(1)[0] + a.nx * 0.55, E(1)[1] + a.ny * 0.55, E(1)[2] + a.nz * 0.55] };
      if (prev){ srQuad(S, prev.L, prev.R, cur.R, cur.L, k % 4 < 2 ? c1 : c2); srQuad(S, prev.Lb, prev.Rb, cur.Rb, cur.Lb, 0x6a5a8a);
        srQuad(S, prev.L, cur.L, cur.Lb, prev.Lb, 0x3a3050); srQuad(S, prev.R, cur.R, cur.Rb, prev.Rb, 0x3a3050);
        srQuad(N, prev.L, cur.L, cur.Lt, prev.Lt, c1); srQuad(N, prev.R, cur.R, cur.Rt, prev.Rt, c1); }
      prev = cur;
    }
  }
  const SR_COLS = [];   // posts and stands that cars bump into
  function srPost(S, x, z, h, w, col){ srBox(S, x, h / 2, z, w, h, w, col || 0x2a2238); SR_COLS.push({ x0: x - w / 2, x1: x + w / 2, z0: z - w / 2, z1: z + w / 2, h }); }
  function srBuildPark(){
    const S = srBatch(), N = srBatch(), G = srBatch(), PL = srBatch();
    for (const k in SR_R) srRampMesh(S, N, SR_R[k]);
    // mega jump: a gantry over the run-up, flags on the lip, tyre walls round the gap, a grandstand full of fans
    srPost(S, -1021, 760, 12, 0.8); srPost(S, -999, 760, 12, 0.8); srSign(G, 1, -1010, 12.5, 760, 20, 0);
    for (const x of [-1018, -1002]) srFlag(S, x, 880, 15, x < -1010 ? 0xff4fa3 : 0x5ef2ff, Math.PI / 2);
    for (let z = 884; z < 938; z += 3) for (const x of [-1021, -999]) for (let k = 0; k < 3; k++) srBox(S, x, 0.35 + k * 0.7, z, 1.6, 0.6, 1.6, k % 2 ? 0x1a1820 : 0x2a2830);
    for (let r = 0; r < 6; r++){ srBox(S, -1034 - r * 2.4, 0.5 + r * 0.9, 990, 2.4, 1 + r * 1.8, 90, r % 2 ? 0x8a6cff : 0x5a4a8a);
      for (let z = 948; z < 1034; z += 1.3) if (hash3(r, Math.round(z * 10), 7) < 0.7){ const c = [0xff4fa3, 0xffd166, 0x5ef2ff, 0x9dff3a, 0xfff3f8, 0xff7a1a][Math.floor(hash3(r, Math.round(z * 10), 9) * 6)]; srBox(S, -1034.4 - r * 2.4, 1.6 + r * 1.8, z, 0.5, 1.1, 0.55, c); } }
    SR_COLS.push({ x0: -1048, x1: -1032.8, z0: 945, z1: 1035, h: 11 });
    // ramp alley gantry and the bullseye pad's rings
    srPost(S, -957, 700, 10, 0.6); srPost(S, -943, 700, 10, 0.6); srSign(G, 9, -950, 10.5, 700, 14, 0);
    srPost(S, -883, 745, 10, 0.6); srPost(S, -867, 745, 10, 0.6); srSign(G, 7, -875, 10.5, 745, 15, 0);
    for (let k = 0; k < 48; k++){ const a = k / 48 * Math.PI * 2, b = (k + 1) / 48 * Math.PI * 2; for (const [r, col] of [[SR_PAD.r[0], 0xffe14a], [SR_PAD.r[1], 0xfff3f8], [SR_PAD.r[2], 0x5ef2ff]]){
      srQuad(N, [SR_PAD.x + Math.cos(a) * r, 0.07, SR_PAD.z + Math.sin(a) * r], [SR_PAD.x + Math.cos(b) * r, 0.07, SR_PAD.z + Math.sin(b) * r], [SR_PAD.x + Math.cos(b) * (r - 0.4), 0.07, SR_PAD.z + Math.sin(b) * (r - 0.4)], [SR_PAD.x + Math.cos(a) * (r - 0.4), 0.07, SR_PAD.z + Math.sin(a) * (r - 0.4)], col); } }
    // half-pipe: two quarter pipes facing each other, with decks and glowing coping
    for (const Q of SR_QP){
      const prof = []; for (let k = 0; k <= 12; k++){ const a = k / 12 * Math.PI / 2; prof.push([Q.R * Math.sin(a), Q.R * (1 - Math.cos(a))]); }
      prof.push([Q.R + Q.deck, Q.R]); const Z = d => Q.zb + Q.dir * d;
      for (let k = 0; k < prof.length - 1; k++) for (let x = Q.x0; x < Q.x1; x += 8){ const [d0, y0] = prof[k], [d1, y1] = prof[k + 1], x1 = Math.min(Q.x1, x + 8);
        srQuad(S, [x, y0, Z(d0)], [x1, y0, Z(d0)], [x1, y1, Z(d1)], [x, y1, Z(d1)], k >= 12 ? 0x9a96a6 : ((x - Q.x0) / 8 + k) % 2 ? 0x3fa8ff : 0xdff4ff); }
      srQuad(S, [Q.x0, 0, Z(Q.R + Q.deck)], [Q.x1, 0, Z(Q.R + Q.deck)], [Q.x1, Q.R, Z(Q.R + Q.deck)], [Q.x0, Q.R, Z(Q.R + Q.deck)], 0x2a2238);
      for (const x of [Q.x0, Q.x1]) for (let k = 0; k < prof.length - 1; k++) srTri(S, [x, 0, Z(Q.R + Q.deck)], [x, prof[k][1], Z(prof[k][0])], [x, prof[k + 1][1], Z(prof[k + 1][0])], 0x2a2238);
      srBox(N, (Q.x0 + Q.x1) / 2, Q.R + 0.12, Z(Q.R), Q.x1 - Q.x0, 0.25, 0.25, 0x9fe8ff);
      for (const x of [Q.x0 + 4, Q.x1 - 4]) srFlag(S, x, Z(Q.R + Q.deck - 1), Q.R + 6, Q.dir > 0 ? 0x3fa8ff : 0xff4fa3, 0);
    }
    srPost(S, -905, 1125, 15.5, 0.6); srPost(S, -885, 1125, 15.5, 0.6); srSign(G, 6, -895, 13.5, 1125, 16, Math.PI);
    // wall of fire: a leaning wall round a half circle, striped like flames, with glowing top edge
    { const W = SR_WALL, pr = W.prof, rows = []; for (let i = 0; i < pr.length; i += 8) rows.push(pr[i]); rows.push(pr[pr.length - 1]);
      const seg = 60, a0 = Math.PI - 0.06, a1 = Math.PI * 2 + 0.06, Pt = (a, r, y) => [W.cx + Math.cos(a) * r, y, W.cz + Math.sin(a) * r];
      for (let k = 0; k < seg; k++){ const a = a0 + (a1 - a0) * k / seg, b = a0 + (a1 - a0) * (k + 1) / seg;
        for (let i = 0; i < rows.length - 1; i++){ const [, r0, y0] = rows[i], [, r1, y1] = rows[i + 1], band = y1 < 2 ? 0x3a2a30 : y1 < 4 ? 0xd8202a : y1 < 6 ? 0xff7a1a : 0xffd166;
          srQuad(S, Pt(a, r0, y0), Pt(b, r0, y0), Pt(b, r1, y1), Pt(a, r1, y1), k % 2 && y1 >= 2 ? 0xfff3f8 : band); }
        const [, rt, yt] = rows[rows.length - 1];
        srQuad(S, Pt(a, rt, yt), Pt(b, rt, yt), Pt(b, rt + 1.2, yt), Pt(a, rt + 1.2, yt), 0x2a2238); srQuad(S, Pt(a, rt + 1.2, yt), Pt(b, rt + 1.2, yt), Pt(b, rt + 1.2, 0), Pt(a, rt + 1.2, 0), 0x3a2a50);
        srQuad(N, Pt(a, rt - 0.1, yt + 0.02), Pt(b, rt - 0.1, yt + 0.02), Pt(b, rt + 0.5, yt + 0.3), Pt(a, rt + 0.5, yt + 0.3), 0xff7a1a);
      }
      srPost(S, W.cx - 12, W.cz - W.Rb - 5, 16, 0.6); srPost(S, W.cx + 12, W.cz - W.Rb - 5, 16, 0.6); srSign(G, 5, W.cx, 16.5, W.cz - W.Rb - 5, 24, 0);
      for (const a of [Math.PI * 1.25, Math.PI * 1.5, Math.PI * 1.75]){ const [, rt, yt] = pr[pr.length - 1]; srFlag(S, W.cx + Math.cos(a) * (rt + 0.6), W.cz + Math.sin(a) * (rt + 0.6), yt + 5, 0xffd166, -a); }
    }
    // loops and the corkscrew: tracks, towers and signs
    srRibbon(S, N, SR_PA, 7, 0x5ef2ff, 0xfff3f8); srRibbon(S, N, SR_PB, 8, 0xff4fa3, 0xfff3f8); srRibbon(S, N, SR_PC, 7, 0xffd166, 0x3fa8ff);
    for (const [L, k] of [[SR_LOOP_A, 2], [SR_LOOP_B, 3]]){ const fx = Math.sin(L.a), fz = Math.cos(L.a), rx = Math.cos(L.a), rz = -Math.sin(L.a), H = L.R * 2 + 2;
      for (const lat of [-6, L.w + 6]) srPost(S, L.bx + rx * lat, L.bz + rz * lat, H, 1);
      srBox(S, L.bx + rx * L.w / 2, H, L.bz + rz * L.w / 2, Math.abs(rx) * (L.w + 13) + 1, 1, Math.abs(rz) * (L.w + 13) + 1, 0x8a6cff);
      srSign(G, k, L.bx - fx * (L.R + 30), 9, L.bz - fz * (L.R + 30), 16, L.a + Math.PI); srPost(S, L.bx - fx * (L.R + 30) - rx * 7, L.bz - fz * (L.R + 30) - rz * 7, 9, 0.5); srPost(S, L.bx - fx * (L.R + 30) + rx * 7, L.bz - fz * (L.R + 30) + rz * 7, 9, 0.5);
      srFlag(S, L.bx + rx * (L.w / 2), L.bz + rz * (L.w / 2), H + 6, 0xffe14a, L.a); }
    { const C = SR_CORK; for (const u of [0.15, 0.85]){ const z = C.bz + u * C.L; for (const lat of [-C.R - 3, C.R + 3]) srPost(S, C.bx + lat, z, C.R * 2 + 2, 0.8); srBox(S, C.bx, C.R * 2 + 2.2, z, C.R * 2 + 7, 0.8, 0.8, 0x8a6cff); }
      srBox(N, C.bx, C.R, C.bz + C.L / 2, 0.35, 0.35, C.L * 0.72, 0xffd166); srSign(G, 4, C.bx, 9, C.bz - 40, 14, 0); srPost(S, C.bx - 6, C.bz - 40, 9, 0.5); srPost(S, C.bx + 6, C.bz - 40, 9, 0.5); }
    // the entrance arch, the challenges board and the fence
    for (const x of [-818, -772]){ srPost(S, x, 676, 14, 2.4, 0xff4fa3); srBox(N, x, 14.3, 676, 2.6, 0.6, 2.6, 0xffe14a); }
    srBox(S, -795, 13.2, 676, 46, 1.2, 1.6, 0x2a2238); srSign(G, 0, -795, 9.2, 676, 30, Math.PI);
    srPost(S, -808, 706, 6, 0.4); srPost(S, -782, 706, 6, 0.4); srSign(G, 10, -795, 5.6, 706, 24, Math.PI);
    const barrier = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.round(L / 3), a = Math.atan2(x1 - x0, z1 - z0);
      for (let k = 0; k < n; k++){ const t = (k + 0.5) / n; srBox(S, x0 + (x1 - x0) * t, 0.5, z0 + (z1 - z0) * t, 0.7, 1, L / n - 0.1, k % 2 ? 0xd8202a : 0xf4f4f0, a); } };
    barrier(SRP.x0 + 2, SRP.z0 + 8, SRP.x0 + 2, SRP.z1 - 2); barrier(SRP.x0 + 2, SRP.z1 - 2, SRP.x1 - 2, SRP.z1 - 2); barrier(SRP.x1 - 2, SRP.z1 - 2, SRP.x1 - 2, SRP.z0 + 8);
    // flood lights (they glow at night) and bunting
    const towers = [[-1046, 680], [-1046, 930], [-1046, 1186], [-795, 1186], [-534, 1186], [-534, 930], [-534, 680], [-930, 680], [-650, 680], [-795, 900]];
    for (const [x, z] of towers){ srPost(S, x, z, 22, 0.7, 0x5a5468); srBox(N, x, 22.4, z, 3.4, 1.4, 3.4, 0xfff4d8); srPool(PL, x, z, 30, 0xffe8c0); }
    for (const [x, z, c] of [[-1010, 990, 0xff4fa3], [-690, 800, 0xff4fa3], [-600, 1060, 0x5ef2ff], [-800, 985, 0xff7a1a], [-895, 1156, 0x3fa8ff], [-560, 795, 0xffd166], [-875, 830, 0x9dff3a]]) srPool(PL, x, z, 24, c);
    const bc = [0xff4fa3, 0xffd166, 0x5ef2ff, 0x9dff3a, 0xff7a1a, 0x8a6cff];
    srBunting(S, [-818, 14, 676], [-930, 21, 680], 30, bc); srBunting(S, [-772, 14, 676], [-650, 21, 680], 30, bc); srBunting(S, [-930, 21, 680], [-1046, 21, 680], 30, bc); srBunting(S, [-650, 21, 680], [-534, 21, 680], 30, bc);
    for (let x = -1040; x <= -540; x += 50) if (Math.abs(x + 795) > 40) srFlag(S, x, 668, 9, bc[Math.abs(x / 10) % 6], 0);
    // a giant firecracker rocket (pattaasu!) in the middle of the park, with a glowing fuse
    { const x = -700, z = 1040; srGeo(S, new THREE.CylinderGeometry(4, 4.6, 1.6, 24), 0x2a2238, _srM.makeTranslation(x, 0.8, z)); SR_COLS.push({ x0: x - 4.4, x1: x + 4.4, z0: z - 4.4, z1: z + 4.4, h: 30 });
      for (let k = 0; k < 8; k++) srGeo(S, new THREE.CylinderGeometry(2.6, 2.6, 2, 20), k % 2 ? 0xffd166 : 0xd8202a, _srM.makeTranslation(x, 2.6 + k * 2, z));
      srGeo(S, new THREE.ConeGeometry(3.2, 5, 20), 0xff4fa3, _srM.makeTranslation(x, 19.1, z)); srBox(S, x, 23, z, 0.25, 3, 0.25, 0x6a5a4a);
      srGeo(N, new THREE.SphereGeometry(0.7, 10, 8), 0xffe14a, _srM.makeTranslation(x, 24.6, z)); srPool(PL, x, z, 20, 0xffb040);
      for (let k = 0; k < 4; k++){ const a = k * Math.PI / 2; srBox(S, x + Math.cos(a) * 3.6, 3, z + Math.sin(a) * 3.6, 0.4, 6, 2.2, 0x8a6cff, -a); } }
    // a wall of colourful shipping containers behind the west fence
    for (let z = 690, k = 0; z < 1180; z += 13, k++){ const c = [0xd8202a, 0x2a7ad8, 0xffd166, 0x2a9a5a, 0xff7a1a, 0x8a6cff][(k * 7) % 6], h = 2.6;
      srBox(S, -1061, h / 2, z, 2.5, h, 12.2, c); if (k % 3 !== 1) srBox(S, -1061, h * 1.5, z + (k % 2 ? 3 : -3), 2.5, h, 12.2, [0xfff3f8, 0x1a6a8a, 0xff4fa3][k % 3]); }
    // the ground: one painted slab
    const gc = document.createElement('canvas'); gc.width = gc.height = 1024; const g = gc.getContext('2d'), W = SRP.x1 - SRP.x0, H = SRP.z1 - SRP.z0, X = x => (x - SRP.x0) / W * 1024, Zc = z => (z - SRP.z0) / H * 1024, K = 1024 / W;
    g.fillStyle = '#56515f'; g.fillRect(0, 0, 1024, 1024);
    for (let n = 0; n < 9000; n++){ g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.06})`; g.fillRect(Math.random() * 1024, Math.random() * 1024, 1 + Math.random() * 3, 1 + Math.random() * 3); }
    const lane = (x, z0, z1, w, col) => { g.fillStyle = col; g.fillRect(X(x - w / 2), Zc(z0), w * K, (z1 - z0) * K); };
    lane(-1010, 690, 1190, 18, 'rgba(255,79,163,.22)'); lane(-950, 690, 1060, 14, 'rgba(94,242,255,.18)'); lane(-875, 690, 760, 12, 'rgba(157,255,58,.18)'); lane(-690, 690, 790, 10, 'rgba(255,79,163,.18)'); lane(-685, 810, 1000, 10, 'rgba(255,79,163,.12)'); lane(-560, 690, 760, 9, 'rgba(255,209,102,.2)'); lane(-604, 1072, 1190, 12, 'rgba(94,242,255,.18)');
    g.fillStyle = 'rgba(255,255,255,.55)'; for (let z = 700; z < 840; z += 12){ g.beginPath(); g.moveTo(X(-1016), Zc(z)); g.lineTo(X(-1010), Zc(z + 6)); g.lineTo(X(-1004), Zc(z)); g.lineTo(X(-1004), Zc(z + 2)); g.lineTo(X(-1010), Zc(z + 8)); g.lineTo(X(-1016), Zc(z + 2)); g.fill(); }
    for (let k = 0; k < 10; k++){ g.fillStyle = k % 2 ? '#111' : '#fff'; g.fillRect(X(-1019 + k * 1.8), Zc(698), 1.8 * K, 2 * K); g.fillStyle = k % 2 ? '#fff' : '#111'; g.fillRect(X(-1019 + k * 1.8), Zc(700), 1.8 * K, 2 * K); }
    g.fillStyle = '#20406a'; g.fillRect(X(-935), Zc(1140), 80 * K, 32 * K);
    for (const [r, c] of [[14, '#3fa8ff'], [9, '#fff3f8'], [4.5, '#ffd166']]){ g.fillStyle = c; g.beginPath(); g.arc(X(SR_PAD.x), Zc(SR_PAD.z), r * K, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#d8202a'; g.beginPath(); g.arc(X(SR_PAD.x), Zc(SR_PAD.z), 1.8 * K, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(255,122,26,.45)'; g.lineWidth = 3 * K; g.beginPath(); g.arc(X(SR_WALL.cx), Zc(SR_WALL.cz), (SR_WALL.Rb - 4) * K, Math.PI, Math.PI * 2); g.stroke();
    g.strokeStyle = 'rgba(10,8,14,.5)'; for (let n = 0; n < 70; n++){ const cx = SRP.x0 + 60 + Math.random() * (W - 120), cz = SRP.z0 + 60 + Math.random() * (H - 120), r = 6 + Math.random() * 18, a = Math.random() * 6; g.lineWidth = 0.35 * K; g.beginPath(); g.arc(X(cx), Zc(cz), r * K, a, a + 2 + Math.random() * 3); g.stroke(); g.beginPath(); g.arc(X(cx), Zc(cz), (r + 1.6) * K, a, a + 2 + Math.random() * 3); g.stroke(); }
    g.save(); g.translate(X(-700), Zc(910)); g.rotate(-0.35); g.font = '700 60px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillStyle = 'rgba(255,79,163,.55)'; g.fillText('PATTAASU', 0, 0); g.fillStyle = 'rgba(255,225,74,.5)'; g.font = '700 26px Teko, sans-serif'; g.fillText('STUNT PARK', 0, 26);
    for (let k = 0; k < 8; k++){ const a = k / 8 * Math.PI * 2; g.fillStyle = 'rgba(255,225,74,.55)'; g.beginPath(); g.moveTo(Math.cos(a) * 80, Math.sin(a) * 50 - 18); g.lineTo(Math.cos(a) * 92, Math.sin(a) * 58 - 18); g.lineTo(Math.cos(a + 0.08) * 80, Math.sin(a + 0.08) * 50 - 18); g.fill(); } g.restore();
    g.fillStyle = 'rgba(255,255,255,.7)'; for (let x = 0; x < 1024; x += 14){ g.fillRect(x, 0, 7, 4); g.fillRect(x, 1020, 7, 4); g.fillRect(0, x, 4, 7); g.fillRect(1020, x, 4, 7); }
    const gt = new THREE.CanvasTexture(gc); gt.anisotropy = 8;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: gt })); ground.rotation.x = -Math.PI / 2; ground.position.set((SRP.x0 + SRP.x1) / 2, 0.02, (SRP.z0 + SRP.z1) / 2); ground.receiveShadow = true;
    ground.updateMatrix(); ground.matrixAutoUpdate = false;
    srPark.add(ground, srMesh(S, srSolidMat, true), srMesh(N, srNeonMat), srMesh(G, srSignMat), srMesh(PL, srPoolMat));
    // fire rings over the mega jump's gap (the game's air-ring check scores them)
    const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff7a1a).multiplyScalar(1.6) }), ringGeo = new THREE.TorusGeometry(4.5, 0.4, 8, 32);
    for (const [z, y] of [[902, 16.5], [926, 17]]){ const m = new THREE.Mesh(ringGeo, ringMat); m.position.set(-1010, y, z); srPark.add(m); rings.push({ x: -1010, y, z, cd: 0, mesh: m }); }
    SR.beacon = makeBeacon(0xffd166, 'STUNT CHALLENGES'); SR.beacon.position.set(-795, 0, 716); srPark.add(SR.beacon);
  }
  srBuildPark();

  /* ---------- Alai Night Meet: the car park on the beach ---------- */
  const srMeet = new THREE.Group(); srMeet.name = 'srMeet'; scene.add(srMeet);
  const SR_STAGE = { x: 562, z: -685, r: 5.5 }, SR_MY = 0.6, SR_MR = 5;   // stage; the deck's height and the width of its slope
  const SR_BAYS = [[590, -714, -Math.PI / 2], [590, -702, -Math.PI / 2], [590, -690, -Math.PI / 2], [590, -678, -Math.PI / 2], [590, -666, -Math.PI / 2], [566, -652, Math.PI]];
  const SR_MCOLS = [{ x0: 547, x1: 555, z0: -722, z1: -714, h: 3.6 }];
  const SR_DRIVERS = [['Turbo Tharun', 'race'], ['Drift Divya', 'drift'], ['Neon Nandhu', 'race'], ['Speedy Shalini', 'race'], ['Kaththi Karthik', 'drift'], ['Rocket Revathi', 'race'],
    ['Gear Gopi', 'drift'], ['Vroom Vani', 'race'], ['Burnout Bala', 'drift'], ['Sparky Sindhu', 'drift'], ['Nitro Naveen', 'race'], ['Zoom Zarina', 'race'], ['Piston Priya', 'drift'], ['Clutch Kumar', 'race']];
  const SR_PAINT = [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a, 0x8a6cff, 0xff7a1a, 0xfff3f8, 0xd0102a, 0x1a1a22, 0x2a7ad8];
  function srBuildMeet(){
    const S = srBatch(), N = srBatch(), G = srBatch(), PL = srBatch();
    // stage: a round podium with a glowing ring
    srGeo(S, new THREE.CylinderGeometry(SR_STAGE.r, SR_STAGE.r + 0.3, 0.16, 40), 0x2a2238, _srM.makeTranslation(SR_STAGE.x, 0.08, SR_STAGE.z));
    srGeo(N, new THREE.TorusGeometry(SR_STAGE.r - 0.3, 0.12, 6, 48).rotateX(Math.PI / 2), 0xff4fa3, _srM.makeTranslation(SR_STAGE.x, 0.18, SR_STAGE.z));
    srGeo(N, new THREE.TorusGeometry(SR_STAGE.r - 1.4, 0.08, 6, 40).rotateX(Math.PI / 2), 0x5ef2ff, _srM.makeTranslation(SR_STAGE.x, 0.18, SR_STAGE.z));
    // the sign over the way in, light poles with strings of bulbs, a snack kiosk and a DJ table
    srPost(S, 546, -716, 11, 0.5); srPost(S, 546, -676, 11, 0.5); srBox(S, 546, 10.6, -696, 0.4, 0.4, 40, 0x2a2238); srSign(G, 8, 546, 8.2, -696, 20, -Math.PI / 2);
    const poles = [[546.5, -722], [596, -722], [596, -684], [596, -648], [546.5, -648], [570, -722], [570, -648]];
    for (const [x, z] of poles){ srPost(S, x, z, 7, 0.3, 0x3a3448); srPool(PL, x, z, 12, 0xffd8a0); }
    const bulbs = [0xff4fa3, 0xffd166, 0x5ef2ff, 0x9dff3a, 0xfff3f8], str = (a, b) => { let q = null; for (let k = 0; k <= 16; k++){ const t = k / 16, p = [a[0] + (b[0] - a[0]) * t, 6.9 - Math.sin(t * Math.PI) * 1.3, a[1] + (b[1] - a[1]) * t];
      srBox(N, p[0], p[1] - 0.1, p[2], 0.13, 0.17, 0.13, bulbs[k % 5]);
      if (q){ const dx = p[0] - q[0], dy = p[1] - q[1], dz = p[2] - q[2], h = Math.hypot(dx, dz); srBox(S, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, 0.04, 0.04, Math.hypot(h, dy), 0x1a1820, Math.atan2(dx, dz), -Math.atan2(dy, h)); }
      q = p; } };
    for (let i = 0; i < poles.length; i++) str(poles[i], poles[(i + 1) % poles.length]);
    str(poles[0], [SR_STAGE.x, SR_STAGE.z - 1]); str(poles[3], [SR_STAGE.x, SR_STAGE.z + 1]);
    srBox(S, 551, 1.2, -718, 8, 2.4, 8, 0xffb08a); srBox(S, 551, 2.7, -718, 9, 0.3, 9, 0xd8202a); srBox(N, 551, 2.2, -713.9, 7, 0.5, 0.1, 0xffd166);
    srBox(S, 583, 0.5, -721, 3, 1, 1.4, 0x1a1820); srBox(S, 580.6, 1, -721, 1.2, 2, 1.2, 0x1a1820); srBox(S, 585.4, 1, -721, 1.2, 2, 1.2, 0x1a1820); srBox(N, 583, 1.05, -721, 2.6, 0.1, 1, 0x8a6cff);
    for (const [x, z, c] of [[SR_STAGE.x, SR_STAGE.z, 0xff4fa3], [585, -700, 0x5ef2ff], [585, -670, 0x8a6cff], [552, -700, 0xffd166]]) srPool(PL, x, z, 14, c);
    // the car park surface
    const gc = document.createElement('canvas'); gc.width = 256; gc.height = 352; const g = gc.getContext('2d'), W = SRM.x1 - SRM.x0, H = SRM.z1 - SRM.z0, X = x => (x - SRM.x0) / W * 256, Zc = z => (z - SRM.z0) / H * 352, K = 256 / W;
    g.fillStyle = '#34303a'; g.fillRect(0, 0, 256, 352); for (let n = 0; n < 2500; n++){ g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * 0.07})`; g.fillRect(Math.random() * 256, Math.random() * 352, 1 + Math.random() * 2, 1 + Math.random() * 2); }
    g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 0.25 * K; for (let k = 0; k < 6; k++){ const z = -720 + k * 12; g.beginPath(); g.moveTo(X(584), Zc(z)); g.lineTo(X(597), Zc(z)); g.stroke(); }
    g.beginPath(); g.moveTo(X(561), Zc(-647)); g.lineTo(X(561), Zc(-658)); g.moveTo(X(571), Zc(-647)); g.lineTo(X(571), Zc(-658)); g.stroke();
    g.fillStyle = 'rgba(255,79,163,.35)'; g.beginPath(); g.arc(X(SR_STAGE.x), Zc(SR_STAGE.z), (SR_STAGE.r + 2.5) * K, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,209,102,.5)'; g.font = '700 30px Teko, sans-serif'; g.textAlign = 'center'; g.save(); g.translate(X(552), Zc(-685)); g.rotate(-Math.PI / 2); g.fillText('SHOW STAGE →', 0, 0); g.restore();
    // the car park is a low deck (0.6 m) above the sand, with a slope up from the promenade along its west side
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(gc) })); ground.rotation.x = -Math.PI / 2; ground.position.set((SRM.x0 + SRM.x1) / 2, 0.025, (SRM.z0 + SRM.z1) / 2); ground.receiveShadow = true;
    const E = srBatch(), Y = SR_MY, x0 = SRM.x0, x1 = SRM.x1, z0 = SRM.z0, z1 = SRM.z1;
    for (let z = z0, k = 0; z < z1; z += 3, k++) srQuad(E, [x0, -Y + 0.02, z], [x0, -Y + 0.02, Math.min(z1, z + 3)], [x0 + SR_MR, 0.01, Math.min(z1, z + 3)], [x0 + SR_MR, 0.01, z], k % 2 ? 0x4a4652 : 0x5a5664);
    srQuad(E, [x0, -Y, z0], [x1, -Y, z0], [x1, 0, z0], [x0 + SR_MR, 0, z0], 0x3a3448); srQuad(E, [x0, -Y, z1], [x1, -Y, z1], [x1, 0, z1], [x0 + SR_MR, 0, z1], 0x3a3448); srQuad(E, [x1, -Y, z0], [x1, -Y, z1], [x1, 0, z1], [x1, 0, z0], 0x3a3448);
    srBox(N, x1, 0.05, (z0 + z1) / 2, 0.2, 0.12, H, 0xff4fa3); srBox(N, (x0 + x1) / 2 + SR_MR / 2, 0.05, z0, W - SR_MR, 0.12, 0.2, 0xff4fa3); srBox(N, (x0 + x1) / 2 + SR_MR / 2, 0.05, z1, W - SR_MR, 0.12, 0.2, 0xff4fa3);
    const deck = new THREE.Group(); deck.position.y = Y; srMeet.add(deck);
    deck.add(ground, srMesh(S, srSolidMat, true), srMesh(N, srNeonMat), srMesh(G, srSignMat), srMesh(PL, srPoolMat), srMesh(E, srSolidMat, true));
    SR.meetBeacon = makeBeacon(0xff4fa3, 'CAR MEET'); SR.meetBeacon.position.set(SR_STAGE.x, 0, SR_STAGE.z); deck.add(SR.meetBeacon); SR.deck = deck;
    // fishing boats that were pulled up on this bit of sand move out of the way
    const _m = new THREE.Matrix4(); let moved = 0;
    scene.traverse(o => { if (!o.isInstancedMesh) return; let ch = false; for (let i = 0; i < o.count; i++){ o.getMatrixAt(i, _m); const e = _m.elements;
      if (e[12] > x0 - 3 && e[12] < x1 + 3 && e[14] > z0 - 3 && e[14] < z1 + 3 && e[13] < 2){ _m.makeScale(1e-4, 1e-4, 1e-4); _m.setPosition(e[12], -40, e[14]); o.setMatrixAt(i, _m); ch = true; moved++; } }
      if (ch) o.instanceMatrix.needsUpdate = true; });
    SR.boatsMoved = moved;
    // the meet on the city map picture (the minimap draws that picture over the beach)
    const mg = mapC.getContext('2d'); mg.save(); mg.translate(500, 760); mg.fillStyle = '#5a5464'; mg.fillRect(SRM.x0, SRM.z0, W, H); mg.fillStyle = '#ff4fa3'; mg.beginPath(); mg.arc(SR_STAGE.x, SR_STAGE.z, 9, 0, Math.PI * 2); mg.fill();
    mg.fillStyle = '#fff3f8'; mg.font = '700 22px Teko, sans-serif'; mg.textAlign = 'center'; mg.fillText('MEET', SR_STAGE.x, SR_STAGE.z + 8); mg.restore();
  }
  srBuildMeet();
  // today's drivers: the same list all day, a new one tomorrow (Chennai time)
  const srDayKey = () => { const t = IST(); return t.y * 400 + t.mo * 32 + t.d; };
  const srRng = n => { let a = (Math.imul(n | 0, 2654435761) ^ 0x2f1e9d3) | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
  function srLineup(){
    const day = srDayKey(); if (SR.lineDay === day) return; SR.lineDay = day;
    for (const D of SR.line || []){ const i = lodCars.indexOf(D.car); if (i >= 0) lodCars.splice(i, 1); freeObj(D.car, D.man, D.lab); }
    const rng = srRng(day), pool = SR_DRIVERS.slice(); SR.line = [];
    for (let i = 0; i < SR_BAYS.length; i++){
      const [name, style] = pool.splice(Math.floor(rng() * pool.length), 1)[0], lvl = 1 + Math.floor(rng() * 3), [bx, bz, bh] = SR_BAYS[i];
      const spec = randomCarSpec(rng, { types: style === 'drift' ? ['coupe', 'retro', 'sedan', 'hatch'] : ['coupe', 'sedan', 'ev', 'retro', 'suv'], p: [0.25 + lvl * 0.15, 0.55 + lvl * 0.15] });
      spec.id = 'srmeet_' + i; const col = SR_PAINT[Math.floor(rng() * SR_PAINT.length)];
      const car = makeCar(spec, col, 'traffic', srMeet); car.position.set(bx, SR_MY, bz); car.rotation.y = bh;
      const side = bh === Math.PI ? [5, 2] : [-3.2, 2.6], man = makePerson(SR_PAINT[(i * 3 + 2) % SR_PAINT.length]); srMeet.add(man);
      man.position.set(bx + side[0], SR_MY, bz + (bh === Math.PI ? -side[1] : side[1])); bakeDeep(man);
      const lab = makeLabel(name, '#ffd166', 4.4); lab.position.set(man.position.x, 2.7 + SR_MY, man.position.z); srMeet.add(lab);
      SR.line.push({ i, name, style, lvl, spec, col, car, man, lab, x: bx, z: bz, h: bh, pi: perfIndex(statsFor({ spec, owned: false })) });
    }
    SR.meetBusy = null;
  }
  const srBusy = () => game.darkness > 0.35;
  function srMeetShow(){
    const busy = srBusy(); if (busy === SR.meetBusy) return; SR.meetBusy = busy;
    SR.line.forEach((D, k) => { const on = busy || k < 2; D.car.visible = D.man.visible = on; D.lab.visible = false; D.on = on; });
  }
  COLLIDE_FNS.push((c, r) => {
    let hit = 0;
    if (c.x > SRP.x0 && c.x < SRP.x1 && c.z > SRP.z0 && c.z < SRP.z1){
      // the fence round the park is soft foam: you bounce off it without wrecking the car
      if (c.x < SRP.x0 + 3 + r) { c.x = SRP.x0 + 3 + r; hit = wallBounce(c, 1, 0) * 0.4; }
      if (c.x > SRP.x1 - 3 - r) { c.x = SRP.x1 - 3 - r; hit = Math.max(hit, wallBounce(c, -1, 0) * 0.4); }
      if (c.z > SRP.z1 - 3 - r) { c.z = SRP.z1 - 3 - r; hit = Math.max(hit, wallBounce(c, 0, -1) * 0.4); }
      for (const B of SR_COLS) if (Math.abs(c.x - B.x0) < 30 && Math.abs(c.z - B.z0) < 30) hit = Math.max(hit, collideBox(c, B, r));
      // the wall of fire: a solid curved wall round the north half of its circle
      const W = SR_WALL, dx = c.x - W.cx, dz = c.z - W.cz;
      if (dz < 0 && c.y < 8 && !game.loopRun){ const d = Math.hypot(dx, dz), a = W.Rb - 1.6, b = W.Rb + 4.2;
        if (d > a - r && d < b + r){ const nx = dx / d, nz = dz / d; if (d - (a - r) < (b + r) - d){ c.x = W.cx + nx * (a - r); c.z = W.cz + nz * (a - r); hit = Math.max(hit, wallBounce(c, -nx, -nz)); } else { c.x = W.cx + nx * (b + r); c.z = W.cz + nz * (b + r); hit = Math.max(hit, wallBounce(c, nx, nz)); } } }
    } else if (c.x > SRM.x0 - 10 && c.x < SRM.x1 + 10 && c.z > SRM.z0 - 10 && c.z < SRM.z1 + 10){
      for (const B of SR_MCOLS) hit = Math.max(hit, collideBox(c, B, r));
      if (SR.line) for (const D of SR.line) if (D.on){ const along = Math.abs(Math.sin(D.h)) > 0.5; hit = Math.max(hit, collideBox(c, { x0: D.x - (along ? 2.3 : 1.05), x1: D.x + (along ? 2.3 : 1.05), z0: D.z - (along ? 1.05 : 2.3), z1: D.z + (along ? 1.05 : 2.3), h: 1.5 }, r)); }
    }
    return hit;
  });

  /* ---------- the land, ground, grip, map, names ---------- */
  LAND_TESTS.push((x, z) => x > SRP.x0 && x < SRP.x1 && z > SRP.z0 && z < SRP.z1);
  GROUND_FNS.push((x, z) => x > SRP.x0 && x < SRP.x1 && z > SRP.z0 && z < SRP.z1 ? srGround(x, z) : x >= SRM.x0 && x <= SRM.x1 && z >= SRM.z0 && z <= SRM.z1 ? SR_MY * Math.min(1, (x - SRM.x0) / SR_MR) : undefined);
  GROUND_BOXES.push([SRP.x0, SRP.z0, SRP.x1, SRP.z1], [SRM.x0 - 0.5, SRM.z0 - 0.5, SRM.x1 + 0.5, SRM.z1 + 0.5]);
  SURF_FNS.push((x, z) => (x > SRP.x0 && x < SRP.x1 && z > SRP.z0 + 4 && z < SRP.z1) || (x > SRM.x0 && x < SRM.x1 && z > SRM.z0 && z < SRM.z1) ? SURF.road : undefined);
  AREAS.push({ name: SRP.name, x: SRP.cx, z: SRP.cz, r: 260 }, { name: SRM.name, x: SRM.cx, z: SRM.cz, r: 45 });
  for (const [x, z, h] of [[-795, 740, 0], [-700, 900, Math.PI / 2], [-880, 1000, -Math.PI / 2], [-640, 700, 0]]) EXTRA_SPOTS.push({ x, z, h, area: SRP.name });
  Object.assign(TP, { stuntpark: [-795, 700, 0], pattaasu: [-795, 700, 0], carmeet: [522, -690, Math.PI / 2], meet: [522, -690, Math.PI / 2] });
  RESET_FNS.push(() => {
    if (!(game.player.x > SRP.x0 && game.player.x < SRP.x1 && game.player.z > SRP.z0 && game.player.z < SRP.z1)) return false;
    const busy = srGround(game.player.x, game.player.z) > 0.05 || Math.hypot(game.player.x - SR_WALL.cx, game.player.z - SR_WALL.cz) < SR_WALL.Rb + 6 || game.player.y > 1;
    if (busy) placePlayer(-795, 730, 0); else placePlayer(game.player.x, game.player.z, game.player.h); return true;
  });
  const srMapC = (() => {
    const c = document.createElement('canvas'), W = SRP.x1 - SRP.x0, H = SRP.z1 - SRP.z0; c.width = Math.round(W / 2); c.height = Math.round(H / 2); const g = c.getContext('2d');
    g.scale(0.5, 0.5); g.translate(-SRP.x0, -SRP.z0); g.fillStyle = '#4a4652'; g.fillRect(SRP.x0, SRP.z0, W, H);
    for (const k in SR_R){ const o = SR_R[k]; g.fillStyle = k === 'megaLand' ? '#8a6cff' : '#ff4fa3'; g.fillRect(o.bb[0], o.bb[1], o.bb[2] - o.bb[0], o.bb[3] - o.bb[1]); }
    g.fillStyle = '#3fa8ff'; for (const Q of SR_QP) g.fillRect(Q.bb[0], Q.bb[1], Q.bb[2] - Q.bb[0], Q.bb[3] - Q.bb[1]);
    g.strokeStyle = '#ff7a1a'; g.lineWidth = 8; g.beginPath(); g.arc(SR_WALL.cx, SR_WALL.cz, SR_WALL.Rb + 2, Math.PI, Math.PI * 2); g.stroke();
    g.lineWidth = 6; for (const [L, col] of [[SR_LOOP_A, '#5ef2ff'], [SR_LOOP_B, '#ff9af0']]){ g.strokeStyle = col; g.beginPath(); g.arc(L.bx + Math.cos(L.a) * L.w / 2, L.bz, L.R, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = '#ffd166'; g.beginPath(); for (let i = 0; i < SR_PC.n; i += 3) g.lineTo(SR_PC.px[i], SR_PC.pz[i]); g.stroke();
    g.fillStyle = '#9dff3a'; g.beginPath(); g.arc(SR_PAD.x, SR_PAD.z, SR_PAD.r[2], 0, Math.PI * 2); g.fill();
    return c; })();
  MAP_DRAWERS.push({
    mini(mm, s, f){ if (Math.abs(f.x - SRP.cx) < 900 && Math.abs(f.z - SRP.cz) < 900) mm.drawImage(srMapC, SRP.x0, SRP.z0, SRP.x1 - SRP.x0, SRP.z1 - SRP.z0); },
    land(g, X, Z, k, T){ g.drawImage(srMapC, X(SRP.x0), Z(SRP.z0), (SRP.x1 - SRP.x0) * k, (SRP.z1 - SRP.z0) * k); },
    places(add){
      add({ id: 'patta', kind: 'fun', ic: 'jump', col: '#ff9ad0', x: SRP.cx, z: SRP.cz, name: 'Pattaasu Stunt Park', lab: 'Pattaasu Park', what: 'Giant ramps, loops and a half pipe', imp: 59, lk: 0.09 });
      add({ id: 'meet', kind: 'fun', ic: 'car', col: '#ff4fa3', x: SR_STAGE.x, z: SR_STAGE.z, name: 'Alai Night Meet', lab: 'Car Meet', what: 'Show off your car to the crowd', imp: 57, lk: 0.14 });
    }
  });

  /* ---------- driving in the park: launches off lips, lock-ons, landings ---------- */
  const srInPark = (x, z) => x > SRP.x0 && x < SRP.x1 && z > SRP.z0 && z < SRP.z1;
  const srInMeet = (x, z, pad) => x > SRM.x0 - (pad || 0) && x < SRM.x1 + (pad || 0) && z > SRM.z0 - (pad || 0) && z < SRM.z1 + (pad || 0);
  function srHit(id){ const m = game.mission; if (m && m.sr){ if (m.sr.id === 'loops' && (id === 'loopA' || id === 'loopB' || id === 'cork')) m.set.add(id); if (m.sr.id === 'pipe'){ if (id === 'pipe') m.count++; if (id === 'wall') m.wall = true; } } ST.srTricks = (ST.srTricks || 0) + 1; }
  function srNote(kind, v){ const m = game.mission; if (!m || !m.sr || kind !== m.sr.id) return; m.best = Math.max(m.best, v); m.tries = (m.tries || 0) + 1; }
  function srPlay(dt, speed){
    const c = game.player, inside = srInPark(c.x, c.z);
    SR.warnT -= dt; SR.pipeCD -= dt;
    if (!inside || game.loopRun || game.mode !== 'free' || !inCar()){ if (!game.loopRun) SR.on = null; return; }
    const g = srGround(c.x, c.z), hy = c.y - g, grounded = hy < 0.08 && c.vy <= 0.5;
    // just left a kicker's lip: fly off at the ramp's angle
    const R0 = SR.on && SR.on.R;
    if (R0 && !grounded && c.vy <= 0.5 && c.vy > -4){ const [u] = srLocal(R0, c.x, c.z); if (u > 1 && SR.on.u > 0.75){ c.vy = SR.on.v * R0.sin * R0.launch; SR.jump = { R: R0, x: c.x, z: c.z, t: 0 }; blip(200, .3, 'triangle'); } }
    SR.on = null;
    if (SR.jump){ SR.jump.t += dt; if (grounded && SR.jump.t > 0.25) srLanded(SR.jump); }
    if (!grounded) return;
    for (const k in SR_R){ const o = SR_R[k]; if (!o.launch) continue; const [u, ac] = srLocal(o, c.x, c.z); if (u > 0.3 && u <= 1 && Math.abs(ac) < o.W / 2){ const v = c.vx * o.fx + c.vz * o.fz; if (v > 3) SR.on = { R: o, u, v }; } }
    if (hy > 0.4) return;
    // loops, corkscrew, wall ride: lock on at the start if you are fast enough
    for (const E of SR_LOCKS){
      const dx = c.x - E.x, dz = c.z - E.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
      const along = dx * E.tx + dz * E.tz, across = Math.abs(dx * E.tz - dz * E.tx); if (along < -2.5 || along > 1.2 || across > 2.8) continue;
      const v = c.vx * E.tx + c.vz * E.tz; if (Math.cos(wrapA(c.h - Math.atan2(E.tx, E.tz))) < 0.8 || v < 4) continue;
      if (v >= E.need * 0.62){ srStartLock(E, Math.max(0, along), v); return; }
      if (SR.warnT <= 0){ SR.warnT = 2.5; banner('FASTER!', `${E.name} needs ${srSpd(E.need)}`, 'var(--gold)'); }
    }
    // half-pipe: hit the curve fast and you go up, over the lip and spin back down
    if (SR.pipeCD <= 0) for (const Q of SR_QP){
      if (c.x < Q.x0 + 1 || c.x > Q.x1 - 1) continue; const d = (c.z - Q.zb) * Q.dir, vp = c.vz * Q.dir;
      if (d > -2.5 && d < 0.8 && vp > 9){ SR.pipeCD = 0.6; srStartPipe(Q, vp, c.vx); return; }
    }
  }
  function srLanded(J){
    SR.jump = null; const c = game.player, R = J.R;
    if (R.id === 'mega'){
      const d = Math.round(c.z - (R.cz + R.L / 2)), ok = c.z >= 940 && Math.abs(c.x - R.cx) < 11;
      if (ok){ addStyle(`MEGA JUMP ${d} m`, 1500 + d * 15); srNote('mega', d); ST.srMega = Math.max(ST.srMega || 0, d); if (d > 100) blip(1500, .3, 'triangle'); }
      else { banner('SO CLOSE!', `Hold the gas · hit the ramp at ${srSpd(31)} or more`, 'var(--gold)'); srNote('mega', 0); }
    } else if (R.id === 'target'){
      const d = Math.hypot(c.x - SR_PAD.x, c.z - SR_PAD.z), ring = d <= SR_PAD.r[0] ? 3 : d <= SR_PAD.r[1] ? 2 : d <= SR_PAD.r[2] ? 1 : 0;
      if (ring){ addStyle(['', 'ON TARGET', 'NEAR BULLSEYE', 'BULLSEYE!'][ring], [0, 400, 800, 1600][ring]); srNote('bull', ring); emitSparks(c.x, 1, c.z, 6 + ring * 6); }
      else { banner('', d < 40 ? (c.z < SR_PAD.z ? 'Too short · go faster' : 'Too far · go slower') : 'Missed the target', 'var(--gold)'); srNote('bull', 0); }
    }
  }

  /* ---------- stunt challenges ---------- */
  const SR_G = { name: 'Stunt challenge', cd: 0 };
  const SR_MEDAL = ['', 'Bronze', 'Silver', 'Gold'], SR_MIC = ['', '🥉', '🥈', '🥇'], SR_PAY = [0, 2000, 3500, 6000], SR_XP = [0, 150, 250, 400];
  const SR_CH = [
    { id: 'mega', ic: '🚀', name: 'Mega Jump', desc: 'Fly over the big gap and land on the purple ramp', goal: 'Bronze 60 m · Silver 85 m · Gold 110 m', limit: 60, at: [-1010, 700, 0],
      medal: m => m.best >= 110 ? 3 : m.best >= 85 ? 2 : m.best >= 60 ? 1 : 0, obj: m => `Best jump ${m.best ? m.best + ' m' : '—'} · need 60 m · jump ${Math.min(3, (m.tries || 0) + 1)} of 3 · floor it down the pink lane`, early: m => m.best >= 110 || m.tries >= 3 },
    { id: 'loops', ic: '🎢', name: 'Loop the Loop', desc: 'Ride both loops and the corkscrew', goal: 'All three: Gold under 50 s · Silver under 80 s', limit: 120, at: [-690, 690, 0],
      medal: m => m.set.size < 3 ? 0 : m.t <= 50 ? 3 : m.t <= 80 ? 2 : 1, obj: m => `Done ${m.set.size} / 3 · ${['loopB', 'cork', 'loopA'].filter(k => !m.set.has(k)).map(k => ({ loopA: 'Pattaasu Loop', loopB: 'Giant Loop', cork: 'Corkscrew' })[k]).join(', ') || 'all done!'}`, early: m => m.set.size >= 3 },
    { id: 'frenzy', ic: '🎆', name: 'Trick Frenzy', desc: 'Score 5,000 trick points in 60 seconds', goal: 'Bronze 5,000 · Silver 9,000 · Gold 14,000', limit: 60, at: [-795, 730, 0],
      medal: m => m.count >= 14000 ? 3 : m.count >= 9000 ? 2 : m.count >= 5000 ? 1 : 0, obj: m => `Trick points ${Math.round(m.count).toLocaleString('en-IN')} / 5,000`, early: m => m.count >= 14000 },
    { id: 'bull', ic: '🎯', name: 'Bullseye', desc: 'Jump off the green ramp and land on the target', goal: 'Outer ring Bronze · white Silver · gold centre Gold', limit: 60, at: [-875, 676, 0],
      medal: m => m.best, obj: m => `Best: ${['nothing yet', 'outer ring', 'white ring', 'BULLSEYE'][m.best]} · go ${Math.min(3, (m.tries || 0) + 1)} of 3 · hit the ramp at about ${srSpd(25)}`, early: m => m.best >= 3 || m.tries >= 3 },
    { id: 'pipe', ic: '🔥', name: 'Pipe & Wall', desc: '3 half-pipe airs and a ride round the Wall of Fire', goal: 'Gold under 40 s · Silver under 60 s', limit: 90, at: [-833, 1150, Math.PI],
      medal: m => m.count < 3 || !m.wall ? 0 : m.t <= 40 ? 3 : m.t <= 60 ? 2 : 1, obj: m => `Half-pipe airs ${Math.min(3, m.count)} / 3 · wall ride ${m.wall ? '✓' : '✗'}`, early: m => m.count >= 3 && m.wall },
  ];
  const srStuntSave = () => game.save.srStunt || (game.save.srStunt = { m: {} });
  function srStartCh(C){
    if (game.mission) return; srPanelClose(); if (game.heat > 0) setHeat(0);
    placePlayer(C.at[0], C.at[1], C.at[2]);
    game.mission = { g: SR_G, type: 'sr', sr: C, t: 0, count: 0, best: 0, set: new Set(), wall: false, limit: C.limit, reward: 0, title: C.ic + ' ' + C.name, upd: srChUpd };
    objMarker.visible = false; banner(C.name.toUpperCase(), C.desc, 'var(--gold)'); blip(660, .15, 'triangle');
    $('missionBox').hidden = false; $('mTitle').textContent = game.mission.title;
  }
  function srChUpd(m){
    const C = m.sr, f = focus();
    if (!srInPark(f.x, f.z) && !game.loopRun) return { fail: 'You left the stunt park' };
    if (C.early(m) || m.t >= m.limit - 0.1){
      const md = C.medal(m); if (!md) return { fail: C.id === 'loops' ? 'Out of time · faster round the loops!' : 'No medal this time · try again!' };
      const S = srStuntSave(), prev = S.m[C.id] || 0, pay = md > prev ? SR_PAY[md] : Math.round(SR_PAY[md] * 0.4 / 50) * 50;
      if (md > prev){ S.m[C.id] = md; persist(); }
      m.reward = pay; addXP(SR_XP[md], C.name + ' ' + SR_MEDAL[md]); ST.srMedals = (ST.srMedals || 0) + 1;
      endMission(true, `${SR_MIC[md]} ${SR_MEDAL[md]} medal!${md > prev && prev ? ' New best' : ''}`);
      gameEvent('srMedal', { id: C.id, medal: md });
      return '';
    }
    return C.obj(m);
  }
  onHook('event', (type, d) => { if (type === 'trick' && game.mission && game.mission.sr && game.mission.sr.id === 'frenzy') game.mission.count += d.pts || 0; });

  /* ---------- the car meet: rating your car ---------- */
  const srMeetSave = () => { const s = game.save.srMeet || (game.save.srMeet = { rep: 0, day: 0, rated: {}, beat: {} }); const d = srDayKey(); if (s.day !== d){ s.day = d; s.rated = {}; s.beat = {}; } return s; };
  const SR_REP = [[0, 'New face'], [60, 'Known'], [180, 'Respected'], [400, 'Famous'], [800, 'Meet Legend']];
  const srRepName = r => { let n = SR_REP[0][1]; for (const [v, t] of SR_REP) if (r >= v) n = t; return n; };
  const srDirt = () => { const id = game.player && game.player.spec && game.player.spec.id; return (game.save.srDirt && game.save.srDirt[id]) || 0; };
  function srRate(){
    const c = game.player, sp = c.spec, owned = c.owned && game.save.owned.includes(sp.id), pi = owned ? carPI(sp.id) : perfIndex(statsFor(c)), cls = classOf(pi)[0];
    const P = owned ? paintOf(sp.id) : null, fin = P && P.fin && FINISH[P.fin], stk = P && P.st ? P.st.length : 0, tuned = owned && game.save.tune && game.save.tune[sp.id] && Object.keys(game.save.tune[sp.id]).length;
    const glow = owned && game.save.glow && game.save.glow !== 'off', dmg = c.dmg || 0, dirt = srDirt(), price = sp.price || 0, secret = !!(sp.secret || sp.prize);
    const F = [];   // [points, comment]
    F.push([{ D: 0, C: 0.4, B: 0.9, A: 1.4, S: 2 }[cls] || 0, { D: 'Cute little car 😄', C: 'Nice and zippy!', B: `Solid ${cls} class, nice!`, A: `A class? That thing flies! 🔥`, S: 'S CLASS?! What a monster! 😱' }[cls]]);
    if (secret) F.push([1.6, 'Never seen one of these in real life! 🤯']); else if (price >= 900000) F.push([1.3, 'That costs more than my house 💸']); else if (price >= 200000) F.push([0.8, 'Rare one. Respect.']); else if (price >= 60000) F.push([0.4, 'Ooh, fancy wheels.']);
    if (fin && fin.prize) F.push([0.9, `${fin.name} paint! So shiny ✨`]); else if (P && (P.col != null || P.fin)) F.push([0.4, 'Love that colour!']);
    if (stk >= 2) F.push([Math.min(0.7, stk * 0.2), 'Those stickers are on point 😎']); else if (stk === 1) F.push([0.15, 'Cool sticker!']);
    if (tuned) F.push([0.4, 'Tuned it yourself? Big respect 🔧']);
    { const kb = owned && typeof LG.wkRate === 'function' && LG.wkRate(sp.id); if (kb) F.push(kb); }   // body kit and wheels (group W)
    if (glow && game.darkness > 0.35) F.push([0.5, 'That underglow at night! 💡']);
    if (dmg > 0.3) F.push([-1.6, 'Bro, did you fight a lorry? 😂']); else if (dmg > 0.08) F.push([-0.5, 'A few dents. Still cool.']);
    if (dirt > 0.5) F.push([-1, 'So much mud! Wash it da 🤣']); else if (dirt > 0.2) F.push([-0.3, 'Bit dusty from the road.']);
    if (dmg < 0.03 && dirt < 0.08) F.push([0.3, 'Spotless! Like new 🧽']);
    const score = 1.3 + F.reduce((a, f) => a + f[0], 0), stars = clamp(Math.round(score), 1, 5);
    const said = F.slice().sort((a, b) => Math.abs(b[0]) - Math.abs(a[0])).slice(0, 3).map(f => f[1]);
    if (stars === 5) said.unshift('FIVE STARS! Car of the night! ⭐');
    return { stars, pi, cls, said: said.slice(0, 3), name: sp.name || 'Your car' };
  }
  function srMeetOpen(){
    srLineup(); srMeetShow(); const S = srMeetSave(), R = srRate(), id = game.player.spec.id;
    const first = !S.rated[id]; if (first){ S.rated[id] = R.stars; S.rep += R.stars * 4; persist(); addXP(R.stars * 30, 'Car meet'); }
    const here = SR.line.filter(D => D.on), rng = srRng(srDayKey() * 7 + (R.stars | 0)), who = () => here[Math.floor(rng() * here.length)].name;
    const n = R.stars >= 4 ? 3 : R.stars >= 2 ? 2 : 1, ch = here.slice().sort((a, b) => a.i * 7 % 5 - b.i * 7 % 5).slice(0, n);
    for (const D of here){ D.man.rotation.y = Math.atan2(game.player.x - D.man.position.x, game.player.z - D.man.position.z); D.cheer = 2.2; }
    blip(880, .1, 'triangle'); setTimeout(() => blip(1320, .15, 'triangle'), 120); gameEvent('carmeet', { stars: R.stars, car: id });
    SR.panel = { kind: 'meet', R, first, said: R.said.map(t => [who(), t]), ch };
    srPanelOpen();
  }
  // prize money for beating a driver: more for higher levels and better cars
  const srPrize = (D, kind) => Math.round(((kind === 'race' ? 2500 : 2000) + D.lvl * 1500 + (SR.panel && SR.panel.R ? SR.panel.R.stars * 300 : 0)) / 50) * 50;
  const srDriftNeed = D => 1800 + D.lvl * 1100;
  function srMeetChallenge(D, kind){
    if (game.mission) return; srPanelClose(); if (game.heat > 0) setHeat(0);
    const S = srMeetSave(), again = !!S.beat[D.name], pay = again ? Math.round(srPrize(D, kind) * 0.3 / 50) * 50 : srPrize(D, kind);
    const m = game.mission = { g: SR_G, type: 'srMeet', meet: D, kind, t: 0, count: 0, last: 0, limit: kind === 'race' ? 120 : 45, reward: pay, title: (kind === 'race' ? '🏁 Sprint vs ' : '💨 Drift battle vs ') + D.name, upd: srMeetUpd };
    $('missionBox').hidden = false; $('mTitle').textContent = m.title; objMarker.visible = false;
    if (kind === 'race'){
      m.route = [[506, -610], [490, -500], [482, -380], [482, -160], [482, 80]]; m.wp = 0; m.limit = 120;
      placePlayer(509, -700, 0); m.hold = 3.2;
      const r = newCar(makeCar(D.spec, D.col, 'rival'), D.spec); Object.assign(r, { name: D.name, x: 499, z: -700, h: 0, idx: 0, stuck: 0, done: false, rival: true, steerVis: 0 });
      r.vmax = Math.max(28, statsFor(game.player).max * (0.72 + D.lvl * 0.06)); r.label = makeLabel(D.name, '#ffd166', 5); scene.add(r.label); syncMesh(r); game.rivals.push(r); m.rv = r; SR.rival = r;
      setObjective({ x: m.route[0][0], z: m.route[0][1] }, 0x5ef2ff); banner('SPRINT!', `Race ${D.name} to Marina Beach`, 'var(--cyan)');
    } else { m.need = srDriftNeed(D); banner('DRIFT BATTLE!', `Beat ${D.name}: ${m.need.toLocaleString('en-IN')} drift points in 45 s`, 'var(--pink)'); }
    blip(660, .15, 'triangle');
  }
  function srRivalEnd(){ const r = SR.rival; if (!r) return; SR.rival = null; const i = game.rivals.indexOf(r); if (i >= 0) game.rivals.splice(i, 1); freeObj(r.mesh, r.label); }
  function srRivalStep(r, route, dt){
    const wp = route[Math.min(r.idx, route.length - 1)], dx = wp[0] - r.x, dz = wp[1] - r.z, dist = Math.hypot(dx, dz);
    if (dist < 12){ r.idx++; if (r.idx >= route.length){ r.done = true; return; } }
    const diff = wrapA(Math.atan2(dx, dz) - r.h), vF = vFr(r), nx = route[r.idx + 1]; let target = r.vmax;
    if (nx){ const ang = Math.abs(wrapA(Math.atan2(nx[0] - wp[0], nx[1] - wp[1]) - Math.atan2(dx, dz))); if (ang > 0.5 && dist < 45) target = Math.min(target, 22); }
    if (Math.abs(diff) > 0.6) target = Math.min(target, 15);
    r.steerVis = clamp(diff * 2.6, -1, 1); r.braking = vF > target + 4;
    stepCar(r, { gas: vF < target, brake: vF > target + 2, hand: false, steer: r.steerVis }, dt, { real: true, arcade: game.driveArcade, max: r.vmax * 1.05, accel: r.spec.accel, grip: r.spec.grip, turn: r.spec.turn, mu: 1 - game.roadWet * 0.3, gk: 1.12 + (r.spec.grip - 8) * 0.085, df: r.spec.size[1] <= 0.55 ? 0.00011 : 0.00003, wb: Math.max(1.4, r.spec.size[2] * 0.6), roll: 0.15 });
    collideWorld(r);
    for (const t of game.traffic) if (!t.hit && Math.abs(t.x - r.x) < 3.4 && Math.abs(t.z - r.z) < 3.4){ t.hit = 3; t.vx = r.vx * 0.8; t.vz = r.vz * 0.8; t.spin = (Math.random() - .5) * 6; r.vx *= 0.7; r.vz *= 0.7; }
    if (Math.abs(vF) < 3) r.stuck += dt; else r.stuck = 0;
    if (r.stuck > 3){ r.stuck = 0; const p = route[Math.min(r.idx, route.length - 1)]; r.x = lerp(r.x, p[0], 0.5); r.z = lerp(r.z, p[1], 0.5); r.vx = r.vz = 0; r.h = Math.atan2(p[0] - r.x, p[1] - r.z); emitSparks(r.x, 1.2, r.z, 10); }
    syncMesh(r); r.label.position.set(r.x, 3.6, r.z);
  }
  function srMeetWin(m){
    const D = m.meet, S = srMeetSave(), first = !S.beat[D.name]; S.beat[D.name] = 1; const rep = first ? 10 + D.lvl * 6 : 2; S.rep += rep; persist();
    addXP(first ? 200 + D.lvl * 100 : 60, 'Beat ' + D.name); ST.srMeetWins = (ST.srMeetWins || 0) + 1; srRivalEnd();
    endMission(true, `You beat ${D.name}! +${rep} rep`); gameEvent('srMeetWin', { name: D.name, kind: m.kind });
  }
  function srMeetUpd(m, dt){
    const D = m.meet;
    if (m.kind === 'drift'){
      if (game.drift.on && inCar() && game.drift.pts > m.last) m.count += game.drift.pts - m.last; m.last = game.drift.on ? game.drift.pts : 0;
      if (m.count >= m.need){ srMeetWin(m); return ''; }
      if (m.t >= m.limit - 0.1) return { fail: `${D.name} wins · ${m.need.toLocaleString('en-IN')} vs ${Math.round(m.count).toLocaleString('en-IN')}` };
      return `Your drift ${Math.round(m.count).toLocaleString('en-IN')} · ${D.name} ${m.need.toLocaleString('en-IN')} · hold Space and slide!`;
    }
    const r = m.rv; if (!r || !game.rivals.includes(r)) return { fail: 'The race was cancelled' };
    if (m.hold > 0){ if (LG.ahGate(m, dt)) m.hold -= dt; else m.cnt = Math.ceil(m.hold); const n = Math.ceil(m.hold); if (n !== m.cnt){ m.cnt = n; if (n > 0){ banner(String(n), 'Get ready…', 'var(--gold)'); blip(660, .15, 'triangle'); } else { banner('GO!', 'Race to Marina Beach', 'var(--cyan)'); blip(990, .3, 'triangle'); } }
      game.player.x = 509; game.player.z = -700; game.player.vx = game.player.vz = 0; game.player.h = 0; syncMesh(game.player, 0); r.vx = r.vz = 0; syncMesh(r); r.label.position.set(r.x, 3.6, r.z); m.t = 0; return 'Get ready…'; }
    srRivalStep(r, m.route, dt);
    const f = focus(), W = m.route[m.wp], dW = Math.hypot(f.x - W[0], f.z - W[1]);
    if (dW < (m.wp === m.route.length - 1 ? 12 : 26)){
      if (m.wp === m.route.length - 1){ srMeetWin(m); return ''; }
      m.wp++; blip(1000, .1, 'triangle'); setObjective({ x: m.route[m.wp][0], z: m.route[m.wp][1] }, m.wp === m.route.length - 1 ? 0xffd166 : 0x5ef2ff);
    }
    if (r.done){ srRivalEnd(); return { fail: `${D.name} got there first!` }; }
    const me = m.wp * 10000 - dW, them = Math.min(r.idx, m.route.length - 1) * 10000 - Math.hypot(r.x - m.route[Math.min(r.idx, m.route.length - 1)][0], r.z - m.route[Math.min(r.idx, m.route.length - 1)][1]);
    return `${me >= them ? '1st' : '2nd'} · Checkpoint ${m.wp + 1} / ${m.route.length} · ${Math.round(dW)} m`;
  }
  onHook('event', type => { if (type === 'mission' && SR.rival) srRivalEnd(); });

  /* ---------- the panel (stunt challenges, car meet) ---------- */
  function srPanelOpen(){
    if (game.state !== 'play') return;
    game.state = 'srpanel'; SR.openT = performance.now(); if (game.player){ game.player.vx = game.player.vz = 0; } for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; $('touch').hidden = true;
    srRender(); $('srPanel').hidden = false;
  }
  function srPanelClose(){ if ($('srPanel').hidden) return; $('srPanel').hidden = true; if (game.state === 'srpanel'){ game.state = 'play'; $('touch').hidden = !isTouch; } }
  const srEsc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
  function srRender(){
    const P = SR.panel, body = $('srBody');
    if (P.kind === 'stunt'){
      $('srKick').textContent = 'பட்டாசு · Pattaasu Stunt Park'; $('srTitle').textContent = 'Stunt Challenges';
      const S = srStuntSave();
      body.innerHTML = SR_CH.map((C, i) => { const md = S.m[C.id] || 0;
        return `<div class="srRow"><i>${C.ic}</i><div><b>${srEsc(C.name)}</b><span>${srEsc(C.desc)}</span><small>${srEsc(C.goal)} · ${C.limit} s</small></div>
        <div class="srMed${md ? ' got' : ''}" title="Best medal">${md ? SR_MIC[md] + ' ' + SR_MEDAL[md] : 'No medal yet'}</div><button class="btn primary" data-sr="ch:${i}">Go</button></div>`; }).join('')
        + `<p class="srTip">Gold pays ${fmtR(SR_PAY[3])}. Loops and the corkscrew need speed: the sign at the start tells you how much. In the half-pipe, hold ← or → in the air to spin.</p>`;
      return;
    }
    const R = P.R, S = srMeetSave(), here = SR.line.filter(D => D.on).length, night = srBusy();
    $('srKick').textContent = `Alai Night Meet · ${night ? 'busy tonight' : 'quiet in the day · come back at night'} · ${here} drivers here`;
    $('srTitle').textContent = R.name;
    const st = '★'.repeat(R.stars) + '☆'.repeat(5 - R.stars), dirt = srDirt();
    body.innerHTML = `<div class="srRate"><div class="srStars" aria-label="${R.stars} stars out of 5">${st}</div><div>${clsBadge(R.pi, true)}</div></div>
    <div class="srSaid">${P.said.map(([w, t]) => `<div><b>${srEsc(w)}</b> ${srEsc(t)}</div>`).join('')}</div>
    <div class="srRep">Reputation <b>${S.rep}</b> · ${srRepName(S.rep)}${P.first ? ` · <em>+${R.stars * 4} for showing this car today</em>` : ''}</div>
    <div class="srSec">Challengers</div>
    ${P.ch.map(D => { const kind = D.style === 'drift' ? 'drift' : 'race', beat = S.beat[D.name], pay = beat ? Math.round(srPrize(D, kind) * 0.3 / 50) * 50 : srPrize(D, kind);
      return `<div class="srRow"><i>${kind === 'race' ? '🏁' : '💨'}</i><div><b>${srEsc(D.name)} ${'★'.repeat(D.lvl)}</b><span>${srEsc(D.spec.name)} · ${clsBadge(D.pi)}</span>
        <small>${kind === 'race' ? 'Sprint down the coast road to Marina Beach' : `Drift battle: beat ${srDriftNeed(D).toLocaleString('en-IN')} points in 45 s`}${beat ? ' · beaten today' : ''}</small></div>
        <div class="srMed">${fmtR(pay)}</div><button class="btn primary" data-sr="${kind}:${D.i}">${kind === 'race' ? 'Race' : 'Drift'}</button></div>`; }).join('') || '<p class="srTip">Nobody wants to race right now. Come back at night!</p>'}
    ${dirt > 0.15 ? `<div class="srRow"><i>🧽</i><div><b>Quick wash</b><span>Mud costs you stars</span></div><div class="srMed">${fmtR(150)}</div><button class="btn" data-sr="wash">Wash</button></div>` : ''}`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#srPanel [data-sr], #srClose'); if (!b) return;
    if (b.id === 'srClose'){ srPanelClose(); return; }
    const [k, v] = b.dataset.sr.split(':');
    if (k === 'ch'){ srPanelClose(); srStartCh(SR_CH[+v]); }
    else if (k === 'race' || k === 'drift'){ const D = SR.line.find(d => d.i === +v); if (D){ srPanelClose(); srMeetChallenge(D, k); } }
    else if (k === 'wash'){ if (!game.infMoney && game.cash < 150){ banner('', 'A wash costs ' + fmtR(150)); return; } addCash(-150); (game.save.srDirt || (game.save.srDirt = {}))[game.player.spec.id] = 0; persist(); blip(990, .15, 'triangle'); SR.panel.R = srRate(); srRender(); }
  });
  addEventListener('keydown', e => { if ($('srPanel').hidden || e.repeat || performance.now() - (SR.openT || 0) < 250) return; if (e.code === 'Escape' || e.code === 'KeyF'){ e.preventDefault(); e.stopImmediatePropagation(); srPanelClose(); } }, true);

  /* ---------- press F spots, entry banners, dirt, night lights, what's shown ---------- */
  MARK_FINDERS.push((speed, f) => {
    if (game.onFoot || speed > 4) return null;
    if (SR.beacon.visible && Math.hypot(f.x - SR.beacon.position.x, f.z - SR.beacon.position.z) < 10) return { label: 'Stunt challenges', go: () => { SR.panel = { kind: 'stunt' }; srPanelOpen(); } };
    if (SR.meetBeacon.visible && Math.hypot(f.x - SR_STAGE.x, f.z - SR_STAGE.z) < SR_STAGE.r + 1) return { label: 'Show off your car', go: srMeetOpen };
    return null;
  });
  onHook('start', () => { SR.on = SR.jump = null; srRivalEnd(); srPanelClose(); SR.where = null; });
  onHook('play', (dt, speed) => {
    if (!game.player) return;
    srPlay(dt, speed);
    const f = focus(), where = srInPark(f.x, f.z) ? 'park' : srInMeet(f.x, f.z, 6) ? 'meet' : null;
    if (where !== SR.where && game.mode === 'free'){
      SR.where = where;
      if (where){ const nm = where === 'park' ? SRP.name : SRM.name; banner(where === 'park' ? 'PATTAASU STUNT PARK' : 'ALAI NIGHT MEET', where === 'park' ? 'பட்டாசு · loops · mega jump · half-pipe · wall ride' : (srBusy() ? 'Park on the pink stage and press F' : 'Quiet now · busy at night'), where === 'park' ? 'var(--pink)' : '#ff9ad0');
        const seen = game.save.areasSeen || (game.save.areasSeen = []); if (!seen.includes(nm)){ seen.push(nm); persist(); addXP(150, 'New place: ' + nm); ST.placesFound = (ST.placesFound || 0) + 1; } }
    }
    // driving off the road gets the car muddy; rain on the road slowly washes it
    if (inCar() && game.player.owned && game.player.surf){
      const D = game.save.srDirt || (game.save.srDirt = {}), id = game.player.spec.id, d0 = D[id] || 0; let d = d0;
      if (game.player.surf !== SURF.road && speed > 3) d += dt * speed * 0.00025; else if (game.rainI > 0.3 && speed > 3) d -= dt * 0.002 * game.rainI;
      d = clamp(d, 0, 1); if (d !== d0){ D[id] = d; if ((SR.dirtT -= dt) <= 0){ SR.dirtT = 25; persist(); } }   // (no rounding: tiny steps every frame would be rounded away)
    }
  });
  onHook('frame', realDt => {
    const cp = camera.position, k = game.darkness;
    srPark.visible = !SR.forceHide && Math.hypot(cp.x - SRP.cx, cp.z - SRP.cz) < 1050;
    srMeet.visible = !SR.forceHide && Math.abs(cp.x - SRM.cx) < 420 && Math.abs(cp.z - SRM.cz) < 420;
    if (!srPark.visible && !srMeet.visible) return;
    srNeonMat.color.setScalar(0.85 + k * (HDR * 1.5 - 0.85)); srPoolMat.opacity = k * 0.85; srSignMat.color.setScalar(0.9 + k * Math.max(0, HDR * 0.6 - 0.9));
    const show = game.mode === 'free' && !game.mission;
    SR.beacon.visible = show; SR.meetBeacon.visible = show; if (show){ SR.beacon.userData.ring.rotation.z += realDt; SR.meetBeacon.userData.ring.rotation.z += realDt; }
    if (srMeet.visible){
      srLineup(); if ((SR.visT -= realDt) <= 0){ SR.visT = 1; srMeetShow(); }
      for (const D of SR.line){ if (!D.on) continue; D.lab.visible = Math.hypot(cp.x - D.man.position.x, cp.z - D.man.position.z) < 28;
        if (D.cheer > 0){ D.cheer -= realDt; D.man.position.y = SR_MY + Math.abs(Math.sin(D.cheer * 9)) * 0.35; } else D.man.position.y = SR_MY; }
    }
  });
  $('srMenuPark').onclick = () => { startMode('free'); placePlayer(-795, 690, 0); banner('PATTAASU STUNT PARK', 'Stop at the yellow marker for challenges', 'var(--pink)'); };
  $('srMenuMeet').onclick = () => { startMode('free'); placePlayer(522, -690, Math.PI / 2); banner('ALAI NIGHT MEET', 'Park on the pink stage and press F', '#ff9ad0'); };
}
