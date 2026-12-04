// @ts-nocheck — converted from src/legacy/390-N-traffic-lights.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, COLLIDE_FNS, ST, api, clamp, define, game, onHook, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/390-N-traffic-lights.js used to run (src/modules/index.ts) */
export const slot = '390-N-traffic-lights';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly SIG: any;
    laneMeAhead: any;
    readonly OV_TYPES: any;
    ovHalf: any;
    laneOvertake: any;
    laneSteer: any;
    readonly RL: any;
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, HDR, scene, camera, TRAFFIC_SPECS, paintGeo, mergeColored, DEFAULT_LOOK, makePerson,
    animPerson, wallBounce, parked, peds, blip, banner, dispatchMsg, lineClear, mergeGeos } = L;
  define({ laneOvertake: laneOvertakeBase, laneSteer: laneSteerBase, jumpedRed: jumpedRedBase });   // wrappable: wrap('laneOvertake', next => …)
  provide({ get SIG(){ return SIG; }, get OV_TYPES(){ return OV_TYPES; }, ovHalf, laneOvertake, laneSteer,
    get RL(){ return RL; }, laneMeAhead });
  // ---
  /*@@JS_N@@*/
  /* ================= group N: traffic lights, overtaking, and police who care about red lights =================
     The busiest crossings of the old city have traffic lights: green 12 s, amber 3 s, a moment of all red, then the
     other road; if someone is waiting to cross on foot, everyone stops for a short walk phase. Lane cars (full and
     crowd) stop at the line on red and amber (jYield in the crowd code asks SIG.rule) and go on green; police on a
     chase ignore the lights, and traffic pulls over for their sirens. Cars stuck behind something that isn't moving
     (you, a wreck, a parked car) wait a moment, honk, then steer round it on their side of the road, or on the other
     side when nothing is coming, and merge back. Jump a red light in front of a traffic cop, a camera or a witness
     and you get a star. */
  const SIG = (() => {
    // [x, z] of the junctions with lights: the 12 CCTV crossings and the busy ones round the centre
    const J = [[-400, -320], [-240, -80], [-80, 160], [80, -240], [240, 240], [400, -80], [-320, 400], [160, 80], [-160, -400], [320, -400], [0, 320], [-400, 80],
      [0, 0], [0, -160], [-160, 0], [160, -80], [80, 80], [-80, -80], [240, -240], [-240, 240]];
    const DUR = [12, 3, 1.5, 12, 3, 1.5, 7];   // x green, x amber, all red, z green, z amber, all red, walk (only if someone is waiting)
    const ix = v => Math.round((v + 480) / 80), map = new Int16Array(169).fill(-1);
    const list = J.map(([x, z], i) => { map[ix(x) * 13 + ix(z)] = i; return { x, z, i, ph: Math.floor(Math.random() * 6), t: 1 + Math.random() * 10, req: false }; });
    const at = (x, z) => { const a = ix(x), b = ix(z); if (a < 0 || b < 0 || a > 12 || b > 12) return null; const i = map[a * 13 + b]; return i < 0 ? null : list[i]; };
    // 0 green, 1 amber, 2 red for cars driving along `axis`
    const light = (S, axis) => axis === 'x' ? (S.ph === 0 ? 0 : S.ph === 1 ? 1 : 2) : (S.ph === 3 ? 0 : S.ph === 4 ? 1 : 2);
    // a lane car's answer at the junction ahead (R along its road, a metres to the middle): undefined = no lights there
    function rule(t, R, a){
      if (Math.abs(R) > 480) return undefined;
      const S = t.axis === 'z' ? at(t.c, R) : at(R, t.c); if (!S) return undefined;
      if (a < 14.6 || a > 46) return 1e9;                                   // already over the line, or still far away
      const L_ = light(S, t.axis);
      if (L_ === 0 || (L_ === 1 && a < 24 && t.speed > 4)) return 1e9;        // green, or too close to stop on amber
      t.qT = game.time; t.jw = 0; return a - 10;                                // stop with the front bumper at the line
    }

    // ---- the four approaches: [heading of the cars, the road they're on]; the lights face them from their kerb (left, as in Chennai)
    const APP = [[0, 'z'], [Math.PI, 'z'], [Math.PI / 2, 'x'], [-Math.PI / 2, 'x']];
    const frame = k => { const [h, axis] = APP[k], th = h + Math.PI; return { axis, th, vx: Math.sin(h), vz: Math.cos(h), kx: -Math.cos(th), kz: Math.sin(th) }; };
    // ---- poles, arms and lamp housings: one instanced mesh; the lamps: another, coloured per lamp
    const G = (geo, x, y, z, col) => paintGeo(geo.translate(x, y, z), col);
    const DARK = 0x1c1d20, POLE = 0x50545a, YEL = 0xffc21a, ARM = 5.6;
    const heads = [[0, 3.3, 0.2], [ARM - 0.15, 4.95, 0.02]];   // one at eye height on the pole, one hanging over the lane
    const parts = [
      G(new THREE.CylinderGeometry(0.1, 0.12, 5.9, 8), 0, 2.95, 0, POLE), G(new THREE.CylinderGeometry(0.125, 0.125, 0.5, 8), 0, 1.0, 0, YEL), G(new THREE.CylinderGeometry(0.125, 0.125, 0.5, 8), 0, 1.5, 0, DARK),
      G(new THREE.CylinderGeometry(0.125, 0.125, 0.5, 8), 0, 2.0, 0, YEL), G(new THREE.BoxGeometry(ARM, 0.13, 0.13), ARM / 2, 5.75, 0, POLE), G(new THREE.BoxGeometry(0.08, 0.6, 0.08), ARM - 0.15, 5.45, 0.02, POLE)];
    for (const [hx, hy, hz] of heads){
      parts.push(G(new THREE.BoxGeometry(0.44, 1.26, 0.3), hx, hy, hz, DARK), G(new THREE.BoxGeometry(0.72, 1.5, 0.04), hx, hy, hz - 0.17, YEL), G(new THREE.BoxGeometry(0.62, 1.4, 0.05), hx, hy, hz - 0.14, DARK));
      for (const ly of [0.4, 0, -0.4]) parts.push(G(new THREE.BoxGeometry(0.36, 0.04, 0.26), hx, hy + ly + 0.17, hz + 0.27, DARK));   // sun visors
    }
    const NI = list.length * 4, bodyIM = new THREE.InstancedMesh(mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true }), NI);
    const lampIM = new THREE.InstancedMesh(new THREE.CircleGeometry(0.15, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), NI * 6);   // flat lenses facing the cars
    const M4 = new THREE.Matrix4(), M2 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0);
    const poles = [], lines = [];
    for (const S of list) for (let k = 0; k < 4; k++){
      const F = frame(k), px = S.x - F.vx * 12.7 + F.kx * 10.0, pz = S.z - F.vz * 12.7 + F.kz * 10.0;
      q.setFromAxisAngle(Y, F.th); M4.compose(v3.set(px, 0, pz), q, one); bodyIM.setMatrixAt(S.i * 4 + k, M4);
      heads.forEach(([hx, hy, hz], hi) => [0.4, 0, -0.4].forEach((ly, li) => { M2.makeTranslation(hx, hy + ly, hz + 0.17); lampIM.setMatrixAt(((S.i * 4 + k) * 2 + hi) * 3 + li, M2.premultiply(M4)); }));
      poles.push({ x: px, z: pz });
      // the stop line: across the lane half of the road, just before the zebra crossing
      lines.push(new THREE.PlaneGeometry(8.4, 0.5).rotateX(-Math.PI / 2).rotateY(F.th).translate(S.x - F.vx * 12.4 + F.kx * 4.6, 0.035, S.z - F.vz * 12.4 + F.kz * 4.6));
    }
    bodyIM.castShadow = GFX_HIGH; bodyIM.frustumCulled = lampIM.frustumCulled = false; scene.add(bodyIM, lampIM);
    const lineMesh = new THREE.Mesh(mergeGeos(lines), new THREE.MeshLambertMaterial({ color: 0xeeeee6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    lineMesh.receiveShadow = true; scene.add(lineMesh);
    const LCOL = [new THREE.Color(1, 0.07, 0.05), new THREE.Color(1, 0.55, 0.04), new THREE.Color(0.12, 1, 0.45)], tmpC = new THREE.Color();
    let dirty = true;
    function paintLamps(){
      dirty = false;
      for (const S of list) for (let k = 0; k < 4; k++){
        const L_ = light(S, APP[k][1]), on = [L_ === 2, L_ === 1, L_ === 0];
        for (let hi = 0; hi < 2; hi++) for (let li = 0; li < 3; li++) lampIM.setColorAt(((S.i * 4 + k) * 2 + hi) * 3 + li, tmpC.copy(LCOL[li]).multiplyScalar(on[li] ? HDR * 1.6 : 0.09));
      }
      lampIM.instanceColor.needsUpdate = true;
    }
    paintLamps();
    // you bump into the poles (cheap: only the junction you're at)
    COLLIDE_FNS.push((c, r) => {
      if (c.y > 4 || Math.abs(c.x) > 500 || Math.abs(c.z) > 500) return 0;
      const S = at(nearestRoad(c.x), nearestRoad(c.z)); if (!S || Math.abs(c.x - S.x) > 16 || Math.abs(c.z - S.z) > 16) return 0;
      let hit = 0;
      for (let k = 0; k < 4; k++){ const P = poles[S.i * 4 + k], dx = c.x - P.x, dz = c.z - P.z, d = Math.hypot(dx, dz), m = r * 0.55 + 0.15;
        if (d < m && d > 1e-4){ const nx = dx / d, nz = dz / d; c.x = P.x + nx * m; c.z = P.z + nz * m; hit = Math.max(hit, wallBounce(c, nx, nz)); } }
      return hit;
    });
    function update(dt){
      for (const S of list){
        S.t -= dt; if (S.t > 0) continue;
        S.ph = (S.ph + 1) % 7; if (S.ph === 6 && !S.req) S.ph = 0; if (S.ph === 6) S.req = false;
        S.t += DUR[S.ph]; dirty = true;
      }
      if (dirty) paintLamps();
    }
    return { list, at, light, rule, update, poles, DUR, bodyIM, lampIM, lineMesh };
  })();
  // traffic waits for a parked car too (yours, after you get out)
  wrap('trafficGap', _tg => (t, fx, fz) => {
      let g = _tg(t, fx, fz);
      for (const o of parked){ const dx = o.x - t.x, dz = o.z - t.z; if (Math.abs(dx) + Math.abs(dz) > 30) continue; const a = dx * fx + dz * fz; if (a > 0.5 && a < g && Math.abs(dx * fz - dz * fx) < 2.6) g = a; }
      return g;
    });

  // ---- overtaking: shared by the full cars (updateTraffic) and the crowd cars (CROWD stepCar) ----
  const OV_TYPES = []; for (const s of TRAFFIC_SPECS) if (!OV_TYPES.includes(s)) OV_TYPES.push(s);   // the crowd's car shapes, same order
  // half the size of o across (w) and along (l) a road running along `axis`
  function ovHalf(o, axis){
    const sp = o.spec || (o.ty !== undefined ? OV_TYPES[o.ty] : null);
    if (!sp || !sp.size) return o === game.ped ? [0.45, 0.45] : [3.0, 2.0];   // people and street events: keep well clear
    const W = sp.size[0] / 2 + 0.1, L_ = sp.size[2] / 2 + 0.1, s = Math.abs(Math.sin(o.h || 0)), c = Math.abs(Math.cos(o.h || 0));
    return axis === 'z' ? [s * L_ + c * W, c * L_ + s * W] : [c * L_ + s * W, s * L_ + c * W];
  }
  // everything a lane car could run into on its road, from `back` metres behind it to `fwd` ahead (the crowd's grid
  // holds the cars, police, wrecks, parked cars, street blocks and you in a car; you on foot are checked here)
  function ovEach(t, back, fwd, fn){
    const ax = t.axis === 'z', s0 = t.s - t.dir * back, s1 = t.s + t.dir * fwd, a0 = Math.min(s0, s1), a1 = Math.max(s0, s1);
    if (ax) L.CROWD.each(t.c - 11, a0, t.c + 11, a1, fn); else L.CROWD.each(a0, t.c - 11, a1, t.c + 11, fn);
    if (game.onFoot && Math.abs(game.ped.x - t.x) + Math.abs(game.ped.z - t.z) < 90) fn(game.ped);
  }
  // is the player (or you on foot) right in front of this lane car?
  function laneMeAhead(t){
    const f = game.onFoot ? game.ped : game.player; if (!f || game.inPlane || game.inSpace) return false;
    const fx = Math.sin(t.h), fz = Math.cos(t.h), dx = f.x - t.x, dz = f.z - t.z, a = dx * fx + dz * fz;
    return a > 0 && a < 12 && Math.abs(dx * fz - dz * fx) < 3;
  }
  // look for the thing blocking t and a way round it; sets t.ov (returns 0 nothing to pass, 1 going, -1 no room yet)
  function ovTry(t){
    t.ovB = null;
    if (t.turn || t.axis === undefined || t.hit > 0) return 0;
    const ax = t.axis === 'z', myP = t.lane + t.off, myS = ax ? t.z : t.x, [mw, ml] = ovHalf(t, t.axis);
    let B = null, bA = 1e9, bw = 0, bl = 0;
    ovEach(t, 0, 30, o => {
      if (o === t) return; const a = ((ax ? o.z : o.x) - myS) * t.dir, oP = ax ? o.x : o.z;
      if (a < 0.5 || a > 26 || a > bA || Math.abs(oP - myP) > 7) return;
      const [w, l] = ovHalf(o, t.axis); if (Math.abs(oP - myP) < w + mw + 0.25){ B = o; bA = a; bw = w; bl = l; }
    });
    if (!B) return 0;
    t.ovB = B;
    if (B.qT !== undefined && game.time - B.qT < 1.2){ t.qT = game.time; return 0; }   // it's waiting in a queue, so we are too
    const bv = B.speed !== undefined ? B.speed : Math.hypot(B.vx || 0, B.vz || 0);
    if (bv > 2.5 && !(B.hit > 0)) return 0;                                    // it's moving: just follow it
    const bP = ax ? B.x : B.z, kerb = Math.sign(t.lane - t.c) || 1, passTo = bA + bl + ml + 5;
    for (const side of [kerb, -kerb]){
      const p = bP + side * (B === game.player ? Math.max(bw + mw + 1.1, 4.1) : bw + mw + 1.1);   // your car bumps anything within 3.7 m
      if (Math.abs(p - t.c) > 8.7 - mw) continue;                             // no room before the kerb
      const opp = (p - t.c) * kerb < mw + 0.3;                                 // uses the other side of the road
      let ok = true;
      ovEach(t, ml + 6, passTo + (opp ? 58 : 2), o => {
        if (!ok || o === t || o === B) return;
        const a = ((ax ? o.z : o.x) - myS) * t.dir; if (a < -ml - 4 || a > passTo + (opp ? 55 : 0)) return;
        const [w] = ovHalf(o, t.axis); if (Math.abs((ax ? o.x : o.z) - p) > (o === game.player ? Math.max(w + mw + 0.6, 3.9) : w + mw + 0.6)) return;
        // in the way of the pass, or (on the other side of the road) coming towards us
        if (a < passTo || ((ax ? o.vz : o.vx) || 0) * t.dir < 1) ok = false;
      });
      if (!ok) continue;
      t.ov = { off: p - t.lane, B, len: bl + ml + 4, ph: 0, T: 0, opp, stk: 0 };
      return 1;
    }
    return -1;
  }
  // steering out: creep forward only while the car in front is still more than a bumper's length away
  function ovCreep(t){
    const ax = t.axis === 'z', myP = t.lane + t.off, myS = ax ? t.z : t.x, [mw, ml] = ovHalf(t, t.axis);
    let room = 1e9;
    ovEach(t, 0, 16, o => {
      if (o === t) return; const a = ((ax ? o.z : o.x) - myS) * t.dir; if (a < 0 || a > 14) return;
      const [w, l] = ovHalf(o, t.axis); if (Math.abs((ax ? o.x : o.z) - myP) < (o === game.player ? 3.8 : w + mw + 0.15)) room = Math.min(room, a - l - ml);
    });
    return room > 1.6 ? Math.min(4.2, t.baseSpeed) : 0;
  }
  function copBehind(t){
    const fx = Math.sin(t.h), fz = Math.cos(t.h);
    for (const p of game.police){ const dx = p.x - t.x, dz = p.z - t.z, a = dx * fx + dz * fz; if (a < -3 && a > -45 && Math.abs(dx * fz - dz * fx) < 5 && p.vx * fx + p.vz * fz > 6) return true; }
    return false;
  }
  // called every step for a lane car once its target speed is known; returns the new target speed
  function laneOvertake(...a){ return api.laneOvertake.apply(this, a); }   // wrappable: wrap('laneOvertake', next => …)
  function laneOvertakeBase(t, dt, target){
    // a police car with its siren on is right behind: pull over to the kerb and slow down
    if (game.heat > 0 && game.police.length && t.mesh && !t.turn && !(t.ov && !t.ov.pull) && (t.plT = (t.plT || 0) - dt) <= 0){
      t.plT = 0.3;
      if (copBehind(t)){ if (!t.ov) t.ov = { pull: true, off: (Math.sign(t.lane - t.c) || 1) * 2.4, ph: 0, T: 0 }; t.ov.T = 0; t.ov.ph = 0; }
    }
    const O = t.ov;
    if (O){
      O.T += dt;
      if (t.turn || t.hit > 0){ t.ov = null; return target; }
      if (O.pull){ if (O.T > 1.2) O.ph = 1; else target = Math.min(target, t.baseSpeed * 0.4); }
      else {
        const ax = t.axis === 'z', B = O.B;
        const behind = ((ax ? B.z : B.x) - (ax ? t.z : t.x)) * t.dir;   // how far B is in front of us (negative once we're past)
        if (O.ph === 0 && -behind > O.len) O.ph = 1;                                          // past it: merge back
        if (O.ph === 0){
          if (Math.abs(t.off - O.off) > 0.5) target = ovCreep(t);                            // still steering out
          else target = Math.min(target, t.baseSpeed * 0.75);                                 // the normal lane rules see the new line now
          // can't get past (something coming the other way): give up and go back, unless we're already alongside it
          if (t.speed < 0.3 && target < 0.3) O.stk += dt; else O.stk = 0;
          if ((O.T > 14 || O.stk > 3) && behind > O.len - 3.5) O.ph = 1;
        }
      }
      if (O.ph === 1 && Math.abs(t.off) < 0.12){ t.off = 0; t.ov = null; t.ovW = 0; }
      return target;
    }
    if (t.speed < 0.6 && target < 0.6){
      if (game.time - (t.qT === undefined ? -9 : t.qT) < 1.2){ t.ovW = 0; return target; }   // waiting at a light, a junction or in a queue
      t.ovW = (t.ovW || 0) + dt;
      if (t.ovW > (t.slHC > 0 ? 1.4 : 2.3) && (t.ovC = (t.ovC || 0) - dt) <= 0){ t.ovC = 0.4; ovTry(t); }
      // nothing worked for ages (two cars nose to nose, say): squeeze through, but never through you
      if (t.ovW > 7 && t.ovB !== game.player && t.ovB !== game.ped){ t.ghost = 2.5; t.ovW = 0; }
    } else t.ovW = 0;
    return target;
  }
  // move sideways towards the overtaking line (or back); returns false when the car isn't overtaking
  function laneSteer(...a){ return api.laneSteer.apply(this, a); }   // wrappable: wrap('laneSteer', next => …)
  function laneSteerBase(t, dt){
    const O = t.ov; if (!O) return false;
    const goal = O.ph === 0 ? O.off : 0, vmax = (O.pull ? 1.9 : 1.7) + 0.25 * t.speed, st = clamp(goal - t.off, -vmax * dt, vmax * dt);
    t.off += st;
    const want = clamp((t.axis === 'z' ? 1 : -1) * t.dir * Math.atan2(st / Math.max(dt, 1e-3), Math.max(t.speed, 2.5)), -0.5, 0.5), h = wrapA(t.hOff);
    t.hOff = h + (want - h) * Math.min(1, dt * 8);
    return true;
  }

  // ---- traffic police on little umbrella stands at five of the crossings ----
  const TCOPS = (() => {
    const spots = [[0, 0], [-80, 160], [160, 80], [80, -240], [-240, -80]], out = [];
    const look = Object.assign({}, DEFAULT_LOOK, { shirt: 0xcbb07a, pants: 0xcbb07a, hat: 'cap', hatCol: 0xfbf8f0, skin: 4, style: 'short' });
    const stand = [], P = (geo, x, y, z, c) => paintGeo(geo.translate(x, y, z), c);
    spots.forEach(([jx, jz], i) => {
      // the corner away from the CCTV pole
      const cam = L.SLCAM.find(c => Math.abs(c.x - jx) < 12 && Math.abs(c.z - jz) < 12), sx = cam ? -Math.sign(cam.x - jx) : (i & 1 ? 1 : -1), sz = cam ? -Math.sign(cam.z - jz) : (i & 2 ? 1 : -1);
      const x = jx + sx * 11.7, z = jz + sz * 11.7, ux = x - sx * 0.45, uz = z - sz * 0.45;
      stand.push(P(new THREE.CylinderGeometry(0.62, 0.7, 0.45, 12), x, 0.225, z, 0xf2f0ea), P(new THREE.CylinderGeometry(0.71, 0.71, 0.12, 12), x, 0.3, z, 0xc8102e),
        P(new THREE.CylinderGeometry(0.04, 0.04, 2.5, 6), ux, 1.5, uz, 0x50545a), P(new THREE.ConeGeometry(1.35, 0.55, 10, 1, true), ux, 2.95, uz, 0xc8102e),
        P(new THREE.ConeGeometry(0.5, 0.3, 10), ux, 3.15, uz, 0xf2f0ea));
      const m = makePerson(0, look); m.position.set(x, 0.45, z); m.rotation.y = Math.atan2(jx - x, jz - z); m.traverse(o => { o.castShadow = false; });
      out.push({ x, z, m, ph: Math.random() * 9, waveT: 0 });
    });
    const sm = new THREE.Mesh(mergeColored(stand), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); sm.castShadow = GFX_HIGH; scene.add(sm);
    return out;
  })();

  // ---- red-light jumping: a traffic cop or a police car that can see you gives you a star; cameras and people report it ----
  const RL = { S: null, ax: '', a: 0, cd: 0 };
  function jumpedRed(...a){ return api.jumpedRed.apply(this, a); }   // wrappable: wrap('jumpedRed', next => …)
  function jumpedRedBase(x, z){
    RL.cd = 4; ST.redLights = (ST.redLights || 0) + 1;
    if (game.mode !== 'free' || game.heat > 0 || (game.mission && game.mission.type === 'smash') || L.ahRaceOn()) return;   // in a chase (or a race) nobody cares about the lights
    const was = game.heat, cop = TCOPS.find(c => c.m.visible && Math.hypot(c.x - x, c.z - z) < 70 && lineClear(c.x, c.z, x, z)) || game.police.find(p => Math.hypot(p.x - x, p.z - z) < 95 && lineClear(p.x, p.z, x, z));
    if (cop){
      if (cop.m){ cop.waveT = 2.5; L.slSay(cop, 'STOP!', 1.8, '#ffe9a8', 2.8); }
      blip(2400, .09, 'square'); setTimeout(() => blip(2600, .22, 'square'), 120);   // the whistle
      L.ahRedFine(); if (L.AHP().redStar){ L.slRaise(1, x, z); L.slNote('🚦 JUMPED A RED LIGHT!', 'var(--pink)'); dispatchMsg('A car jumped a red light. All units!'); }   // a fine, and a star on Normal / Hard (group AH)
    } else L.slCrime('a car jumping a red light', 1, x, z);
    if (game.heat > was) banner('JUMPED A RED LIGHT!', 'The police saw you', 'var(--pink)');
  }
  onHook('frame', (realDt, dt) => {
    if (game.state !== 'play' && game.state !== 'result') return;
    SIG.update(dt);
    const cp = camera.position, show = (game.mode === 'free' || game.mode === 'race') && !game.inSpace;
    for (const c of TCOPS){
      const vis = show && Math.abs(c.x - cp.x) + Math.abs(c.z - cp.z) < 110; c.m.visible = vis; if (!vis) continue;
      c.ph += dt; if (c.waveT > 0) c.waveT -= dt;
      animPerson(c.m, c.ph * 2.2, 0.03, c.waveT > 0 || (c.ph % 9) < 2.2);   // waves the traffic on now and then
    }
  });
  onHook('play', dt => {
    // people on the pavement wait at the kerb until the cars they'd cross have a red light
    for (const p of peds){
      if (!p.on || p.ko > 0 || p.dodge > 0 || p.slRole || p.s1 !== undefined || Math.abs(p.s) > 480) continue;
      const R = p.dir > 0 ? -480 + 80 * Math.ceil((p.s + 480) / 80) : -480 + 80 * Math.floor((p.s + 480) / 80), a = (R - p.s) * p.dir;
      if (a < 9.4 || a > 11.6) continue;
      const c = nearestRoad(p.lane), S = p.axis === 'z' ? SIG.at(c, R) : SIG.at(R, c); if (!S || Math.abs(Math.abs(p.lane - c) - 10.9) > 1.5) continue;
      if (SIG.light(S, p.axis === 'z' ? 'x' : 'z') !== 2){ p.stay = Math.max(p.stay || 0, 0.12); S.req = true; }
    }
    // you: crossing a stop line at speed while your light is red
    RL.cd -= dt;
    if (!game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket || Math.abs(game.player.x) > 490 || Math.abs(game.player.z) > 490){ RL.S = null; return; }
    const S = SIG.at(nearestRoad(game.player.x), nearestRoad(game.player.z)), v = Math.hypot(game.player.vx, game.player.vz);
    if (!S || Math.abs(game.player.x - S.x) > 40 || Math.abs(game.player.z - S.z) > 40 || (game.player.y || 0) > 2){ RL.S = null; return; }
    const ax = Math.abs(game.player.vx) > Math.abs(game.player.vz) ? 'x' : 'z', dir = Math.sign(ax === 'x' ? game.player.vx : game.player.vz) || 1;
    const a = (ax === 'x' ? S.x - game.player.x : S.z - game.player.z) * dir, side = Math.abs(ax === 'x' ? game.player.z - S.z : game.player.x - S.x);
    if (RL.S === S && RL.ax === ax && RL.a > 12.4 && a <= 12.4 && a > 4 && side < 9.5 && v > 8 && RL.cd <= 0){
      const justRed = (S.ph === 2 || S.ph === 5) && SIG.DUR[S.ph] - S.t < 0.4;   // a moment's grace as amber turns red
      if (SIG.light(S, ax) === 2 && !justRed) jumpedRed(game.player.x, game.player.z);
    }
    RL.S = S; RL.ax = ax; RL.a = a;
  });
  // minimap: the lights near you, a dot on each road into the junction (green = go, amber, red = stop)
  { const _mini = L.CROWD.mini, LC = ['#3dff8a', '#ffc21a', '#ff3048'], AP = [[0, 1, 1, 0, 'z'], [0, -1, -1, 0, 'z'], [1, 0, 0, -1, 'x'], [-1, 0, 0, 1, 'x']];
    L.CROWD.mini = (mm, s, f, range) => {
      _mini(mm, s, f, range);
      if (game.inPlane || game.inSpace || (game.mode !== 'free' && game.mode !== 'race')) return;
      const lim = range * 0.6;
      // each light is a tiny traffic-light box (red on top, amber, green at the bottom) that stays upright on screen,
      // so it never looks like a coin, and the lit lamp's place tells you the colour too (group R)
      const up = -(f.h - Math.PI), k = 1 / s, ax = Math.cos(up) * k, az = Math.sin(up) * k, bx = -az, bz = ax;   // screen right / screen down, in metres
      const quad = (x, z, u, v, w, h) => { mm.moveTo(x + ax * u + bx * v, z + az * u + bz * v); mm.lineTo(x + ax * (u + w) + bx * v, z + az * (u + w) + bz * v); mm.lineTo(x + ax * (u + w) + bx * (v + h), z + az * (u + w) + bz * (v + h)); mm.lineTo(x + ax * u + bx * (v + h), z + az * u + bz * (v + h)); };
      const near = [];
      for (const S of SIG.list) if (Math.abs(S.x - f.x) <= lim && Math.abs(S.z - f.z) <= lim) for (const [vx, vz, kx, kz, axis] of AP) near.push(S.x - vx * 14 + kx * 4.5, S.z - vz * 14 + kz * 4.5, SIG.light(S, axis));
      // one path per colour: the dark boxes, the unlit lamps, then the lit red / amber / green lamps
      mm.fillStyle = '#15161a'; mm.beginPath(); for (let i = 0; i < near.length; i += 3) quad(near[i], near[i + 1], -2.6, -6, 5.2, 12); mm.fill();
      for (let c = -1; c < 3; c++){
        mm.fillStyle = c < 0 ? '#3a3c44' : LC[c]; mm.beginPath();
        for (let i = 0; i < near.length; i += 3){ const L_ = near[i + 2]; for (let j = 0; j < 3; j++) if ((2 - j === L_) === (c >= 0) && (c < 0 || L_ === c)) quad(near[i], near[i + 1], -1.5, -4.9 + j * 3.4, 3, 3); }
        mm.fill();
      }
    }; }
}
