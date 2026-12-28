// @ts-nocheck — same dense style as src/world/islands-planes
import { L as LG, clamp, game } from '@core';
import { fxKit } from '../jet-weapons/fx';

/* ================= what you see in a big crash =================
   The plane falls into ten loose pieces that tumble, bounce, burn a little (or float, in the sea). The pilot always comes
   out: up under a striped parachute, waving. A camera circles round it. Everything is made once, used again and hidden
   (no work at all) when nothing is going on. */
export function showKit({ wearPaint }){
  const { scene, camera, camPos, camLook, GFX_HIGH, isTouch, inBuilding, islandBoxes, onLand } = LG, HI = GFX_HIGH && !isTouch, R = Math.random, J = k => (R() - 0.5) * 2 * k, V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  let fx = null, live = [], fires = 0, fxOn = false; const root = new THREE.Group(); root.name = 'planeCrash'; root.userData.dynamic = true; scene.add(root);
  const FX = () => fx || (fx = fxKit()), PX = (...a) => { if (LG.PX) LG.PX.emit(...a); };
  const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _v = V(), _w = V(), _f = V(), _m = new THREE.Matrix4();
  const ground = (x, z, y) => LG.acSurf ? LG.acSurf(x, z, y) : { g: 0, water: !onLand(x, z) };

  /* ---- loose pieces ---- */
  function start(p, pl, life, k = 1){   // p leaves the plane where it sits now, with k of the plane's speed
    p.on = true; p.t = 0; p.life = life; p.rest = 0; p.wet = false; p.fire = 0; p.ft = 0; p.look = 0; p.gy = null; p.n = null; if (p.g.parent !== root) root.add(p.g); p.g.visible = true; p.g.scale.setScalar(1);
    _e.set(-pl.p, pl.h, -pl.r); p.g.quaternion.setFromEuler(_e); _v.copy(p.at).applyQuaternion(p.g.quaternion); p.x = pl.x + _v.x; p.y = pl.y + (pl.acKind ? 0 : 1.3) + _v.y; p.z = pl.z + _v.z;
    const v = Math.min(pl.v, 75) * k, cp = Math.cos(pl.p); p.vx = Math.sin(pl.h) * cp * v; p.vy = Math.sin(pl.p) * v; p.vz = Math.cos(pl.h) * cp * v; p.g.position.set(p.x, p.y, p.z); if (!live.includes(p)) live.push(p); return _v;
  }
  function stop(p){ p.on = false; p.g.visible = false; }
  function stepPieces(dt){
    for (const p of live){ if (!p.on) continue; p.t += dt; if (p.t > p.life){ stop(p); continue; }
      if (p.rest < 1 || p.wet){ p.vy -= 14 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        // the ground under it (or a roof). A wall that is suddenly there throws it back the way the crash came from
        if ((p.look -= dt) <= 0 || p.gy === null){ p.look = 0.05; const S = ground(p.x, p.z, p.y + 2); if (S.g > p.y + 4 && p.n){ const s = Math.max(4, Math.hypot(p.vx, p.vz) * 0.4); p.vx = p.n[0] * s; p.vz = p.n[2] * s; p.x += p.n[0] * 2; p.z += p.n[2] * 2; if (p.gy === null) p.gy = 0; } else { p.gy = S.g; p.wet = S.water; } }
        const low = p.gy + (p.wet ? -0.25 : p.low);
        if (p.y < low){
          if (p.wet){ if (p.vy < -6) splash(p.x, p.z, p.big * 0.35); p.vy = Math.max(p.vy, -2) + (low - p.y) * 16 * dt; p.vy *= Math.exp(-2.4 * dt); const k = Math.exp(-1.6 * dt); p.vx *= k; p.vz *= k; p.wx *= k; p.wz *= k; p.wy *= k; if (p.y < low - 3) p.y = low - 3; if (p.t > p.life - 3) p.y -= dt * 0.2; }
          else { p.y = low; const hit = -p.vy; if (hit > 5 && p.name !== 'wheel') LG.emitSparks(p.x, p.gy + 0.3, p.z, 4); if (hit > 3) for (let i = 0; i < (HI ? 5 : 2); i++) PX(p.x + J(1.5), p.gy + 0.4, p.z + J(1.5), J(4), 1 + R() * 2, J(4), 0.9 + R() * 0.6, 0.8, 3.4, 0.72, 0.67, 0.6, 0.35, 0.4, 1.2);
            p.vy = hit > 2.5 ? hit * 0.35 : 0; const k = p.name === 'wheel' ? 0.9 : 0.62; if (hit > 0.5){ p.vx *= k; p.vz *= k; p.wx *= 0.5; p.wy *= 0.6; p.wz *= 0.5; } const q = Math.exp(-(p.name === 'wheel' ? 0.5 : 2.4) * dt); p.vx *= q; p.vz *= q; p.wy *= q; }
        }
        const lying = p.y < low + 0.4;
        if (lying){   // it comes to rest on its flat side
          p.wx *= Math.exp(-5 * dt); p.wz *= Math.exp(-5 * dt); _f.set(0, 0, 1).applyQuaternion(p.g.quaternion); const up = _w.set(p.side ? 1 : 0, p.side ? 0 : 1, 0).applyQuaternion(p.g.quaternion).y; _e.set(0, Math.atan2(_f.x, _f.z), p.side ? (up > 0 ? Math.PI / 2 : -Math.PI / 2) : up > -0.3 ? 0 : Math.PI);
          _q.setFromEuler(_e); if (p.wet) _q.multiply(_dq.setFromAxisAngle(AXZ, Math.sin(game.time * 1.7 + p.low * 9) * 0.12)); p.g.quaternion.slerp(_q, 1 - Math.exp(-4.5 * dt)); if (!p.wet && Math.abs(p.vx) + Math.abs(p.vz) + Math.abs(p.vy) < 0.4 && p.t > 1.5) p.rest += dt * 2; } else p.rest = 0;
        _w.set(p.wx, p.wy, p.wz); const a = _w.length() * dt; if (a > 1e-5) p.g.quaternion.premultiply(_dq.setFromAxisAngle(_w.normalize(), a));
        p.g.position.set(p.x, p.y, p.z);
      }
      if (p.life - p.t < 0.6) p.g.scale.setScalar(Math.max(0.01, (p.life - p.t) / 0.6));
      if (p.fire > 0 && !p.wet){ p.fire -= dt; if ((p.ft -= dt) <= 0){ p.ft = HI ? 0.055 : 0.1; const k = Math.min(1, p.fire) * p.fk, s = p.big * 0.22; fx.puff(0, p.x + J(s), p.y + p.low * 0.5, p.z + J(s), J(0.8), 2.5 + R() * 2, J(0.8), 0.7 + R() * 0.5, 1.3 * k, 2.6 * k, 0.95, 0.5, 2); if (R() < 0.45) fx.puff(0, p.x + J(s), p.y + p.low + 1.5, p.z + J(s), J(1), 4, J(1), 2 + R(), 1.6 * k, 6 * k, 0.12, 0.4, 1.4); } }
    }
    live = live.some(p => !p.on) ? live.filter(p => p.on) : live;
  }
  const _dq = new THREE.Quaternion(), AXZ = new THREE.Vector3(0.7, 0, 0.71).normalize();
  // a big splash: a tall column in the middle, a ring of spray round it, foam on the water
  function splash(x, z, k){ const n = Math.round((HI ? 34 : 14) * Math.min(1.5, k)); for (let i = 0; i < n; i++){ const a = R() * 6.28, s = R() * 4 * k, q = 0.6 + R() * 0.7; PX(x + Math.cos(a) * s * 0.4, 0.2, z + Math.sin(a) * s * 0.4, Math.cos(a) * s * 1.6, (9 + R() * 9) * Math.sqrt(k), Math.sin(a) * s * 1.6, 1 + 0.15 * k, 0.45 * k * q, 1.7 * k * q, 0.95, 0.98, 1, 0.5, -16, 0.25); } const W = LG.wtWake; if (W) for (let i = 0; i < 5; i++){ const a = i * 1.26 + R(); W.emit(x + Math.cos(a) * 2 * k, -0.1, z + Math.sin(a) * 2 * k, Math.cos(a) * 3, Math.sin(a) * 3, 3 * k, 9 * k, 4, 0.5); } }

  /* ---- the pilot under a parachute ---- */
  const C = { g: null, man: null, top: null, on: false, t: 0, x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0 };
  function pilot(){
    if (C.g) return; const g = C.g = new THREE.Group(); g.userData.dynamic = true; g.visible = false; C.man = LG.makePerson(0, LG.cleanLook(game.save.look)); if (C.man.userData.blob) C.man.userData.blob.visible = false; C.man.traverse(o => { o.castShadow = false; }); g.add(C.man);
    // eight bright panels, a round hole at the top, and thin lines down to the shoulders
    const top = C.top = new THREE.Group(), q = new THREE.SphereGeometry(2.7, 32, 8, 0, Math.PI * 2, 0.12, 1.25).toNonIndexed(), P = q.attributes.position, col = new Float32Array(P.count * 3), c = new THREE.Color(); for (let i = 0; i < P.count; i += 3){ const a = Math.atan2(P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2), P.getX(i) + P.getX(i + 1) + P.getX(i + 2)); c.setHex([0xff5a3c, 0xfff4e0, 0xffc22e, 0xfff4e0][((Math.floor((a / 6.2832 + 1) * 16) >> 1) % 4)]); for (let j = 0; j < 3; j++) c.toArray(col, (i + j) * 3); }
    for (let i = 0; i < P.count; i++){ const a = Math.atan2(P.getZ(i), P.getX(i)), d = 1 + 0.05 * Math.abs(Math.sin(a * 8)) * (1 - P.getY(i) / 2.7); P.setXYZ(i, P.getX(i) * d, P.getY(i) * 0.78, P.getZ(i) * d); } q.computeVertexNormals(); q.setAttribute('color', new THREE.BufferAttribute(col, 3)); const cloth = new THREE.Mesh(q, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a2a20 })); cloth.position.y = 3.5; top.add(cloth);
    const l = []; for (let i = 0; i < 16; i++){ const a = i / 16 * 6.2832; l.push(Math.cos(a) * 2.6, 4.2, Math.sin(a) * 2.6, Math.cos(a) > 0 ? 0.17 : -0.17, 1.42, 0); } const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(l, 3)); top.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xf6f2ea, transparent: true, opacity: 0.8 }))); g.add(top); root.add(g);
  }
  function eject(x, y, z, side){ pilot(); Object.assign(C, { on: true, t: 0, x, y: y + 2, z, vx: side[0] * 3, vz: side[1] * 3, vy: 13, h: Math.atan2(side[0], side[1]) }); C.g.scale.setScalar(1.3); C.g.visible = true; }
  function stepPilot(dt){   // it runs on real time, so in slow motion you still see him float up and wave
    if (!C.on) return; C.t += dt; if (C.t > 9){ C.on = C.g.visible = false; return; }
    const o = clamp((C.t - 0.3) / 0.45, 0, 1), k = o < 1 ? o * o * (3 - 2 * o) : 1 + Math.sin((C.t - 0.75) * 9) * 0.06 * Math.exp(-(C.t - 0.75) * 2.5); C.vy += ((C.t < 4.5 ? 0.9 : -1) - C.vy) * Math.min(1, dt * (0.9 + o * 3.2)); C.y += C.vy * dt; C.x += C.vx * dt; C.z += C.vz * dt;
    C.top.scale.set(0.12 + 0.88 * k, 0.4 + 0.6 * k, 0.12 + 0.88 * k); C.g.position.set(C.x, C.y, C.z); C.g.rotation.set(Math.sin(C.t * 1.5) * 0.09, C.h, Math.sin(C.t * 1.9) * 0.16 * o); LG.animPerson(C.man, C.t * 5, 0.18, C.t > 0.55); const L = C.man.userData.legs; if (L){ L[0].rotation.x = -0.25 + Math.sin(C.t * 3) * 0.25; L[1].rotation.x = -0.25 - Math.sin(C.t * 3) * 0.25; }
    if (C.t > 8.4) C.g.scale.setScalar(1.3 * (9 - C.t) / 0.6);
  }

  /* ---- the crash itself ---- */
  const S = { pl: null, on: false, n: null, water: false, cam: false, a: 0, dir: 1, far: 18, x: 0, y: 0, z: 0, t: 0, set: false, dist: 0 };
  // list: the ten pieces; n: which way the wall faces, or null; plain: no camera and no pilot (a jet challenge goes on at once)
  function run(pl, list, why, n, plain){
    const liner = pl.acKind === 'liner', K = liner ? 1.65 : 1.25, water = why === 'water', cy = pl.y + (liner ? 3 : 1.3); wearPaint(list, pl); FX(); fxOn = true;
    list.forEach((p, i) => { const o = start(p, pl, 7 + R() * 0.8, 0.6), d = o.length() || 1, s = (liner ? 7 : 6) * (0.7 + R() * 0.6); if (n){ const dot = p.vx * n[0] + p.vy * n[1] + p.vz * n[2]; if (dot < 0){ p.vx -= n[0] * dot * 1.3; p.vy -= n[1] * dot * 1.3; p.vz -= n[2] * dot * 1.3; } } p.n = n;
      p.vx += o.x / d * s + J(2); p.vy = Math.max(p.vy, water ? 2 : 0) + 3 + R() * 5 + o.y / d * 3; p.vz += o.z / d * s + J(2); if (p.name === 'wheel') p.vy += 4; const w = p.name === 'wheel' || p.name.startsWith('fin') ? 6 : p.name === 'mid' ? 1.6 : 3; p.wx = J(w); p.wy = J(w * 0.6); p.wz = J(w); });
    fires = HI ? 3 : isTouch ? 1 : 2; if (!water) for (const p of list) if (fires > 0 && ['mid', 'tail', 'wingL'].includes(p.name)){ fires--; p.fire = 4 + R(); p.fk = liner ? 1.5 : 0.95; }
    if (water){ splash(pl.x, pl.z, liner ? 3.4 : 2.4); splash(pl.x + Math.sin(pl.h) * 6, pl.z + Math.cos(pl.h) * 6, liner ? 2.4 : 1.5); }
    else { const col = liner ? pl.mesh.userData.livery.main : pl.mesh.userData.mats.skin.color.getHex(); fx.explode(pl.x, cy, pl.z, K, col); if (liner) fx.explode(pl.x - Math.sin(pl.h) * 7, cy + 1, pl.z - Math.cos(pl.h) * 7, 1.3, col); for (let i = 0; i < (HI ? 7 : 3); i++) fx.puff(0, pl.x + J(3), cy + R() * 2, pl.z + J(3), J(3), 5 + R() * 4, J(3), 2.4 + R() * 1.6, 3 * K, 8 * K, 0.1, 0.8, 1.6); }
    Object.assign(S, { pl, on: !plain, n, water, t: 0, x: pl.x, y: cy, z: pl.z, far: (liner ? 36 : 22) * (camera.aspect < 1 ? 1.5 : 1), set: false, high: 0, mid: list.find(p => p.name === 'mid') }); if (plain) return;
    // the camera starts where it is, or on the open side of the wall, and circles slowly
    const cx = camera.position.x - pl.x, cz = camera.position.z - pl.z; S.a = Math.atan2(cx, cz); if (n && Math.abs(n[1]) < 0.7){ const w = Math.atan2(n[0], n[2]), d = Math.atan2(Math.sin(S.a - w), Math.cos(S.a - w)); S.dir = d > 0 ? -1 : 1; S.a = w + clamp(d, -1, 1); } else S.dir = R() < 0.5 ? 1 : -1;
    const sd = [Math.cos(S.a), -Math.sin(S.a)], q = n && Math.abs(n[1]) < 0.7 ? 4 : 0; eject(pl.x + (n ? n[0] * q : 0), cy, pl.z + (n ? n[2] * q : 0), n && Math.abs(n[1]) < 0.7 ? [sd[0] * S.dir * 0.7 + n[0] * 0.4, sd[1] * S.dir * 0.7 + n[2] * 0.4] : [-Math.sin(S.a) * 0.7 - sd[0] * S.dir * 0.5, -Math.cos(S.a) * 0.7 - sd[1] * S.dir * 0.5]); C.h = S.a;
  }
  const wall = (x, z, y) => { if (inBuilding(x, z, y)) return true; for (const B of islandBoxes) if (y < B.h + 1 && x > B.x0 - 1 && x < B.x1 + 1 && z > B.z0 - 1 && z < B.z1 + 1) return true; return false; };
  // is there a clear view from this side?
  function open(a, d, y){ const s = Math.sin(a), c = Math.cos(a); for (let k = 0.35; k <= 1.05; k += 0.16) if (wall(S.x + s * d * k, S.z + c * d * k, S.y + (y - S.y) * k)) return false; return true; }
  const NEARBY = [0, 0.4, -0.4, 0.8, -0.8], ROUND = [1.3, -1.3, 1.8, -1.8, 2.4, -2.4, Math.PI];
  function cam(rdt){
    S.t += rdt; LG.hideCockpits(); for (const o of [LG.arrow, LG.objMarker]) if (o) o.visible = false; const m = S.mid; if (m && m.on){ const k = Math.min(1, rdt * 2.5), dx = clamp(m.x - S.pl.x, -60, 60), dz = clamp(m.z - S.pl.z, -60, 60); S.x += (S.pl.x + dx * 0.8 - S.x) * k; S.z += (S.pl.z + dz * 0.8 - S.z) * k; S.y += (Math.max(m.y, S.pl.y - 25) - S.y) * k; }
    // the first clear view: near this side first (closer if the street is narrow), then all round
    if (!S.set){ const far = S.far; let ok = false; look: for (const set of [NEARBY, ROUND]) for (const d of [1, 0.75, 0.55]) for (const o of set) if (open(S.a + o, far * d, S.y + far * d * 0.4)){ S.a += o; S.far = far * d; ok = true; break look; } if (!ok) S.high = 1; C.h = S.a; }
    const na = S.a + S.dir * 0.2 * rdt; if (!open(na, S.far, S.y + S.far * 0.4)) S.dir *= open(S.a - S.dir * 0.2 * rdt, S.far, S.y + S.far * 0.4) ? -1 : 0; else S.a = na;
    const y = Math.max(S.y + S.far * (S.high ? 1.1 : 0.36), 3); _v.set(S.x + Math.sin(S.a) * S.far, y, S.z + Math.cos(S.a) * S.far); _v.y = Math.max(_v.y, Math.min(ground(_v.x, _v.z, _v.y + 5).g + 2.5, y + 25));
    const k = S.set ? 1 - Math.exp(-4.2 * rdt) : camPos.distanceTo(_v) > S.far * 3 ? 1 : 0.1; S.set = true; camPos.lerp(_v, k); _w.set(S.x, S.y + 2.5, S.z); if (C.on){ _f.set(C.x, C.y + 4, C.z); _w.lerp(_f, 0.38 * clamp(C.t * 1.5, 0, 1)); } camLook.lerp(_w, k === 1 ? 1 : 1 - Math.exp(-7 * rdt)); camera.position.copy(camPos);
    const sh = (game.shake || 0) * 1.3 * (game.camShakeK === 0 ? 0 : 1); if (sh > 0){ camera.position.x += LG.wobble(game.time * 60) * sh; camera.position.y += LG.wobble(game.time * 53 + 7) * sh; } game.shake = Math.max(0, (game.shake || 0) - rdt * 1.4); camera.up.copy(UP); camera.lookAt(camLook);
  }
  const no = () => false;
  function step(dt, rdt){ if (live.length) stepPieces(dt); if (fxOn) fxOn = fx.step(dt, no) || live.some(p => p.fire > 0); if (C.on) stepPilot(rdt); }
  function clear(){ for (const p of live) stop(p); live = []; if (fx) fx.clear(); fxOn = false; if (C.g) C.on = C.g.visible = false; S.on = false; S.pl = null; }
  // get the shaders ready a moment after you climb in, so the crash itself never makes the game wait
  function warm(){ FX(); pilot(); }
  return { S, run, start, step, cam, clear, warm, splash, root, puffs: () => fxOn = true, get fx(){ return FX(); }, get alive(){ return live.length > 0 || fxOn || C.on; }, uses: list => live.some(p => list.includes(p)), pilot: C };
}
