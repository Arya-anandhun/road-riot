// @ts-nocheck — converted from src/legacy/340-I-busy-roads.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, clamp, game, onHook, store, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/340-I-busy-roads.js used to run (src/modules/index.ts) */
export const slot = '340-I-busy-roads';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly CROWD: any;
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, scene, camera, dyn, blobTex, stdPaint, lampMat, WR, tireGeo, lodCars, zbPlan,
    freeObj, TRAFFIC_SPECS, parked, TCOL, laneOf, seenByCam, placeTraffic, syncTraffic, planJunction, addTraffic,
    focus, wrecks, isTouch, blip, repairCar } = L;
  provide({ get CROWD(){ return CROWD; } });
  // ---
  /*@@JS_I@@*/
  /* ================= busy roads: up to 400 traffic cars =================
     `traffic` holds only the nearest cars: full cars with physics, crashes and all the street-life reactions.
     Every other car is a "crowd" car: just a lane, a spot along it and a speed. Crowd cars follow the same lane
     rules (keep a gap, turn at junctions, give way at busy junctions) and are drawn with instanced meshes, one draw
     call per car shape for all of them. Cars swap between the two kinds as you drive. Far-away full cars are drawn
     with the same instanced shapes, so only the closest few cars cost real draw calls. */
  const CROWD = (() => {
    const LOWQ = !GFX_HIGH || isTouch;
    const LEVELS = { off: 0, light: LOWQ ? 20 : 35, normal: LOWQ ? 50 : 90, busy: LOWQ ? 100 : 220, crazy: LOWQ ? 150 : 400 }, ORDER = ['off', 'light', 'normal', 'busy', 'crazy'], NAMES = { off: 'Off', light: 'Light', normal: 'Normal', busy: 'Busy', crazy: 'Crazy' };
    const N_FULL = isTouch ? 22 : GFX_HIGH ? 36 : 28;            // full cars (with physics) nearest to you
    const NEAR_CAP = GFX_HIGH ? 8 : isTouch ? 3 : 4, NEAR_D = GFX_HIGH ? 70 : 45; // only the closest few show their detailed model (group T: fewer on Low)
    const MID_D = GFX_HIGH ? 125 : 0, MID_CAP = 40;                  // then the merged far model (same shape), instanced
    const FAR_D = 300, KEEP = 280;                                   // low-poly shapes out to here; cars further away come back near you
    let level = ORDER.includes(store.get('roadRiot.traffic')) ? store.get('roadRiot.traffic') : 'normal';   // (Off is 0 cars: don't test the number)
    const types = []; for (const s of TRAFFIC_SPECS) if (!types.includes(s)) types.push(s);
    const cars = [];
    const rgbC = new Map(), rgb = hex => { let c = rgbC.get(hex); if (!c){ const C = new THREE.Color(hex); c = [C.r, C.g, C.b]; rgbC.set(hex, c); } return c; };

    // ---- shapes: one geometry per car type with a per-vertex kind (0 fixed colour, 1 paint = tinted per car, 2 lamp glow)
    const glowK0 = lampMat.emissiveIntensity, U = { uGlowK: { value: 1 } };
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uGlowK = U.uGlowK;
      sh.vertexShader = 'attribute float aKind;\nuniform float uGlowK;\nvarying vec3 vGlow;\n' + sh.vertexShader.replace('#include <color_vertex>',
        'vColor = vec4(color, 1.0);\n#ifdef USE_INSTANCING_COLOR\nif (aKind > 0.5 && aKind < 1.5) vColor.rgb *= instanceColor;\n#endif\nvGlow = vec3(0.0);\nif (aKind > 1.5){ vGlow = color * uGlowK; vColor.rgb = vec3(0.0); }');
      sh.fragmentShader = 'varying vec3 vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
    };
    mat.customProgramCacheKey = () => 'crowdCar';
    const geoOf = (pos, nor, col, kind) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aKind', new THREE.BufferAttribute(kind, 1)); g.computeBoundingSphere(); return g; };
    // the merged far model of a real traffic car (its body and lamps; the 1,500-triangle wheels become simple ones),
    // with its paint turned white so each instance can tint it
    function midGeo(t){
      const ud = t.mesh.userData, lit = ud.farLit.geometry, glow = ud.farGlow && ud.farGlow.geometry, P = rgb(t.spec.auto ? 0xffc21a : ud.bodyMat.color.getHex());
      let nW = 0; for (const w of ud.wheels) w.pivot.traverse(m => { if (m.isMesh && m.visible && !m.material.transparent) nW += m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count; });
      if (!tireGeo.boundingBox) tireGeo.computeBoundingBox();
      const tb = tireGeo.boundingBox, wheels = ud.wheels.map(w => { const p = w.pivot.position, sc = w.pivot.scale, r = (tb.max.y - tb.min.y) / 2;
        return new THREE.CylinderGeometry(r, r, tb.max.x - tb.min.x, 10).rotateZ(Math.PI / 2).scale(sc.x, sc.y, sc.z).translate(p.x, p.y, p.z).toNonIndexed(); });
      const n1 = lit.attributes.position.count - nW, n2 = glow ? glow.attributes.position.count : 0, n3 = wheels.reduce((a, g) => a + g.attributes.position.count, 0), n = n1 + n2 + n3;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3).fill(0.06), kind = new Float32Array(n);
      pos.set(lit.attributes.position.array.subarray(0, n1 * 3)); nor.set(lit.attributes.normal.array.subarray(0, n1 * 3)); col.set(lit.attributes.color.array.subarray(0, n1 * 3));
      if (glow){ pos.set(glow.attributes.position.array, n1 * 3); nor.set(glow.attributes.normal.array, n1 * 3); col.set(glow.attributes.color.array, n1 * 3); kind.fill(2, n1, n1 + n2); }
      let o = n1 + n2; for (const g of wheels){ pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose(); }
      for (let i = 0; i < n1; i++) if (Math.abs(col[i * 3] - P[0]) + Math.abs(col[i * 3 + 1] - P[1]) + Math.abs(col[i * 3 + 2] - P[2]) < 2e-3){ col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = 1; kind[i] = 1; }
      return geoOf(pos, nor, col, kind);
    }
    // a low-poly version (~200 triangles) for cars far away
    function lowGeo(spec){
      const parts = [], add = (geo, c, k) => { const g = geo.index ? geo.toNonIndexed() : geo; parts.push({ g, c, k }); return g; };
      const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
      const dark = [0.05, 0.05, 0.06], glass = [0.07, 0.09, 0.13], lamp = [1.3, 1.23, 1.1], tail = [1.1, 0.11, 0.28], P = [1, 1, 1];
      const wheel = (r, wd, x, y, z) => add(new THREE.CylinderGeometry(r, r, wd, 8).rotateZ(Math.PI / 2).translate(x, y, z), dark, 0);
      if (spec.auto){
        add(box(1.4, 0.5, 1.9, 0, 0.62, -0.35), P, 1); add(box(1.42, 0.12, 1.92, 0, 0.42, -0.35), [0.12, 0.54, 0.24], 0);
        add(box(0.95, 1.05, 0.5, 0, 0.92, 0.78), P, 1); add(box(1.52, 0.6, 1.95, 0, 1.8, -0.3), [0.1, 0.1, 0.11], 0);
        add(box(0.85, 0.55, 0.04, 0, 1.75, 0.66), glass, 0); add(box(1.52, 0.6, 0.05, 0, 1.2, -1.3), [0.1, 0.1, 0.11], 0);
        add(box(0.45, 0.6, 0.4, 0, 1.2, 0.1), [0.35, 0.28, 0.2], 0);
        add(box(0.2, 0.18, 0.08, 0, 1.25, 1.08), lamp, 2); for (const sx of [-1, 1]) add(box(0.16, 0.1, 0.05, sx * 0.55, 0.75, -1.31), tail, 2);
        const r = WR * 0.85; wheel(r, 0.18, 0, r, 1.0); wheel(r, 0.18, -0.62, r, -0.85); wheel(r, 0.18, 0.62, r, -0.85);
      } else {
        const [w, h, l] = spec.size, bb = (spec.lift || 0.42) - 0.22, t = Math.max(bb + Math.max(h, 0.5) * 0.9 + 0.22, bb + 0.7), L_ = l / 2;
        const [cw, ch0, cl, cz] = spec.cabin, ch = ch0 * 0.9, zr = cz - cl / 2, zf = cz + cl / 2;
        // the same lofted body as the real car (group Z), in its cheapest version, with box lamps where its lamps are
        const Z = zbPlan(spec, false, 'x'), ZL = zbPlan(spec, false, 'l').lamps; void zr; void zf; void t; void bb;
        add(Z.bodyGeo.clone(), P, 1); if (Z.roofGeo) add(Z.roofGeo.clone(), P, 1); if (Z.glassGeo) add(Z.glassGeo.clone(), glass, 0);
        const wz = L_ - 0.85; for (const sx of [-1, 1]) for (const sz of [-1, 1]) wheel(WR, 0.26, sx * (w / 2 - 0.13), WR, sz * wz);
        for (const sx of [-1, 1]){ add(box(ZL.hw * 0.8, ZL.hh, 0.05, sx * ZL.hx, ZL.hy, ZL.hz - 0.06), lamp, 2); add(box(ZL.tw * 0.85, ZL.th, 0.05, sx * ZL.tx, ZL.ty, ZL.tz + 0.06), tail, 2); }
      }
      let n = 0; for (const p of parts) n += p.g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), kind = new Float32Array(n);
      let o = 0;
      for (const p of parts){ const c = p.g.attributes.position.count; pos.set(p.g.attributes.position.array, o * 3); nor.set(p.g.attributes.normal.array, o * 3);
        for (let i = 0; i < c; i++){ const roof = p.roof && p.roof(i), C = roof ? P : p.c; col[(o + i) * 3] = C[0]; col[(o + i) * 3 + 1] = C[1]; col[(o + i) * 3 + 2] = C[2]; kind[o + i] = roof ? 1 : p.k; }
        o += c; p.g.dispose(); }
      return geoOf(pos, nor, col, kind);
    }
    const CAP = LEVELS.crazy + N_FULL + 8, white = new THREE.Color(1, 1, 1);
    const inst = (geo, cap) => { const m = new THREE.InstancedMesh(geo, mat, cap); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.setColorAt(0, white); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
      m.count = 0; m.frustumCulled = false; m.receiveShadow = true; m.userData.crowd = true; scene.add(m); return m; };
    // soft shadow blobs under every instanced car, all in one draw call
    const blobIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6 }), CAP);
    blobIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); blobIM.count = 0; blobIM.frustumCulled = false; blobIM.userData.crowd = true; scene.add(blobIM);
    const blobSz = types.map(s => s.auto ? [2.2, 3.4] : [s.size[0] + 1.0, s.size[2] + 1.2]);

    // ---- the full cars: as many as this computer should run, then take over their drawing when they're far away
    while (game.traffic.length < N_FULL) addTraffic();
    while (game.traffic.length > N_FULL){ const t = game.traffic.pop(), i = lodCars.indexOf(t.mesh); if (i >= 0) lodCars.splice(i, 1); freeObj(t.mesh); }
    const MID = [], LOW = [];
    types.forEach((s, ty) => { const t = game.traffic.find(c => c.spec === s); MID[ty] = MID_D && t ? inst(midGeo(t), MID_CAP) : null; LOW[ty] = inst(lowGeo(s), CAP); });
    function adopt(t){
      const g = t.mesh, ud = g.userData, i = lodCars.indexOf(g); if (i >= 0) lodCars.splice(i, 1);
      if (ud.farLit){ ud.far = false; ud.bodyG.visible = true; for (const w of ud.wheels) w.pivot.visible = true; g.remove(ud.farLit); ud.farLit.geometry.dispose(); if (ud.farGlow){ g.remove(ud.farGlow); ud.farGlow.geometry.dispose(); } }
      ud.farLit = ud.farGlow = null;
      t.cty = types.indexOf(t.spec); t.ccol = t.spec.auto ? 0xffc21a : ud.bodyMat.color.getHex();
    }
    for (const t of game.traffic) adopt(t);
    wrap('addTraffic', _addTraffic => away => { const t = _addTraffic(away); adopt(t); return t; });
    // give a full car another car's colour (the instanced look it had must match when it swaps)
    function paint(F, col){
      if (F.spec.auto || F.ccol === col) return;
      const ud = F.mesh.userData, m = stdPaint(col), old = ud.bodyMat;
      ud.bodyG.traverse(o => { if (o.material === old) o.material = m; }); ud.bodyMat = m; F.ccol = col;
    }

    // ---- where everything is: a 24 m grid of all cars, rebuilt every step, for "what's in front of me" checks
    const GC = 24, GN = 46, GO = 552, gHead = new Int32Array(GN * GN), gNext = new Int32Array(1024), gCheap = new Uint8Array(1024), gObj = [];
    let gN = 0; gHead.fill(-1);
    function gAdd(o, cheap){ if (gN >= 1024) return; const i = Math.floor((o.x + GO) / GC), j = Math.floor((o.z + GO) / GC); if (i < 0 || j < 0 || i >= GN || j >= GN) return; const c = i * GN + j; gObj[gN] = o; gCheap[gN] = cheap; gNext[gN] = gHead[c]; gHead[c] = gN++; }
    function gBuild(){
      gHead.fill(-1); gN = 0;
      for (const k of cars) gAdd(k, 1); for (const t of game.traffic) gAdd(t, 0); for (const p of game.police) gAdd(p, 0); for (const w of wrecks) gAdd(w, 0);
      if (L.SL_BLOCK) for (const b of L.SL_BLOCK) gAdd(b, 0);
      for (const p of parked) gAdd(p, 0);
      if (game.player && !game.onFoot && !game.inPlane) gAdd(game.player, 0);
    }
    // distance to the closest thing ahead of t in its lane (just crowd cars when onlyCheap)
    function gGap(t, fx, fz, onlyCheap){
      const cx = t.x + fx * 11, cz = t.z + fz * 11, i0 = Math.max(0, Math.floor((cx - 14 + GO) / GC)), i1 = Math.min(GN - 1, Math.floor((cx + 14 + GO) / GC)), j0 = Math.max(0, Math.floor((cz - 14 + GO) / GC)), j1 = Math.min(GN - 1, Math.floor((cz + 14 + GO) / GC));
      let gap = 1e9;
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let e = gHead[i * GN + j]; e >= 0; e = gNext[e]){
        if (onlyCheap && !gCheap[e]) continue; const o = gObj[e]; if (o === t) continue;
        const dx = o.x - t.x, dz = o.z - t.z, ahead = dx * fx + dz * fz; if (ahead > 0.5 && ahead < gap && ahead < 22 && Math.abs(dx * fz - dz * fx) < 2.6) gap = ahead;
      }
      return gap;
    }
    const occupied = (x, z, r) => { const i = Math.floor((x + GO) / GC), j = Math.floor((z + GO) / GC); for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++){ if (a < 0 || b < 0 || a >= GN || b >= GN) continue; for (let e = gHead[a * GN + b]; e >= 0; e = gNext[e]){ const o = gObj[e]; if (Math.abs(o.x - x) + Math.abs(o.z - z) < r) return true; } } return false; };

    // ---- junctions: whoever is in the middle of a crossing holds it; cars on the cross road wait at the line.
    // If one road has waited more than 5 s, the other road stops letting new cars in, so nobody waits forever.
    const jAx = new Int8Array(169), jUntil = new Float32Array(169), jWs = new Float32Array(338), jWl = new Float32Array(338).fill(-9);
    let now = 0;
    const jIdx = (axis, c, R) => { const a = Math.round((c + 480) / 80), b = Math.round((R + 480) / 80); if (a < 0 || b < 0 || a > 12 || b > 12) return -1; return axis === 'z' ? a * 13 + b : b * 13 + a; };
    function claim(axis, c, R){ const j = jIdx(axis, c, R); if (j < 0) return; const a = axis === 'x' ? 1 : 2; jAx[j] = a; jUntil[j] = now + 0.6; jWs[j * 2 + a - 1] = now; }
    function jClaim(t){
      if (t.turn){ if (t.lastR != null) claim(t.axis, t.c, t.lastR); return; }
      const R = -480 + 80 * Math.round((t.s + 480) / 80); if (Math.abs(R - t.s) < 10) claim(t.axis, t.c, R);
    }
    // gap to the stop line if t has to give way at the junction ahead (1e9 if not)
    function jYield(t){
      if (t.turn || t.axis === undefined) return 1e9;
      const R = t.dir > 0 ? -480 + 80 * Math.ceil((t.s + 480) / 80) : -480 + 80 * Math.floor((t.s + 480) / 80), a = (R - t.s) * t.dir;
      const sg = L.SIG.rule(t, R, a); if (sg !== undefined) return sg;   // traffic lights decide at their junctions (group N)
      if (a < 14.8 || a > 34 || Math.abs(R) > 480 || (a < 19 && t.speed > 6)){ t.jw = 0; return 1e9; }   // too close to stop: keep going
      const j = jIdx(t.axis, t.c, R); if (j < 0) return 1e9;
      const me = t.axis === 'x' ? 0 : 1, ot = 1 - me, otWait = now - jWl[j * 2 + ot] < 0.4 && now - jWs[j * 2 + ot] > 5, meWait = now - jWl[j * 2 + me] < 0.4;
      const give = (jAx[j] === ot + 1 && jUntil[j] > now) || (otWait && (!meWait || jWs[j * 2 + ot] < jWs[j * 2 + me]));
      if (!give){ t.jw = 0; return 1e9; }
      if (!t.jw) t.jw = now; else if (now - t.jw > 12) return 1e9;   // waited ages: just go
      if (now - jWl[j * 2 + me] > 1) jWs[j * 2 + me] = now; jWl[j * 2 + me] = now;
      t.qT = game.time; return a - 9;   // stops about 15 m from the middle, before it starts to turn
    }
    wrap('trafficGap', _trafficGap => (t, fx, fz) => {
      let g = _trafficGap(t, fx, fz);
      if (cars.length){ const g2 = gGap(t, fx, fz, true); if (g2 < g) g = g2; }
      const jy = jYield(t); if (jy < g){ g = jy; t.wait = 0; }   // waiting at a junction is not "stuck": don't squeeze through
      return g;
    });

    // ---- crowd cars
    function newRec(){ const spec = TRAFFIC_SPECS[Math.floor(Math.random() * TRAFFIC_SPECS.length)]; return { ty: types.indexOf(spec), col: spec.auto ? 0xffc21a : TCOL[Math.floor(Math.random() * TCOL.length)], x: 0, z: 0, h: 0, vx: 0, vz: 0, s: 0, c: 0, axis: 'z', dir: 1, lane: 0, speed: 0, baseSpeed: 14, turn: null, lastR: null, off: 0, hOff: 0, wait: 0, ghost: 0, stuck: 0, jw: 0 }; }
    const anchor = f => ({ x: clamp(f.x, -470, 470), z: clamp(f.z, -470, 470) });
    // a free spot on a random lane between rMin and rMax from (ax, az)
    function placeAt(k, ax, az, rMin, rMax, hidden, taken){
      for (let tries = 0; tries < 24; tries++){
        k.axis = Math.random() < .5 ? 'x' : 'z'; k.dir = Math.random() < .5 ? 1 : -1;
        const a = Math.random() * Math.PI * 2, d = Math.sqrt(rMin * rMin + Math.random() * (rMax * rMax - rMin * rMin)), px = ax + Math.sin(a) * d, pz = az + Math.cos(a) * d;
        if ((Math.abs(px) > 478 || Math.abs(pz) > 478) && tries < 20) continue;
        k.c = nearestRoad(k.axis === 'z' ? px : pz); k.s = clamp(k.axis === 'z' ? pz : px, -470, 470); k.lane = laneOf(k.axis, k.c, k.dir);
        if (Math.abs(nearestRoad(k.s) - k.s) < 16 && tries < 20) continue;   // not in the middle of a junction
        const x = k.axis === 'z' ? k.lane : k.s, z = k.axis === 'z' ? k.s : k.lane;
        if (tries < 20 && (hidden && seenByCam(x, z) || (taken ? taken.has(k.axis + k.lane + '|' + Math.round(k.s / 9)) : occupied(x, z, 10)))) continue;
        if (taken) taken.add(k.axis + k.lane + '|' + Math.round(k.s / 9));
        break;
      }
      k.baseSpeed = k.speed = 11 + Math.random() * 7; k.turn = null; k.lastR = null; k.off = 0; k.hOff = 0; k.wait = 0; k.ghost = 0; k.stuck = 0; k.jw = 0; k.ov = null;
      syncTraffic(k);
    }
    function stepCar(k, dt){
      const fx = Math.sin(k.h), fz = Math.cos(k.h);
      let target = k.baseSpeed, giving = false;
      if (k.ghost > 0){ k.ghost -= dt; if (L.laneMeAhead(k)) target = 0; }   // squeezing through never means through you
      else {
        const gap = gGap(k, fx, fz, false); if (gap < 22) target = Math.min(target, k.baseSpeed * clamp((gap - 6) / 12, 0, 1));
        const jy = jYield(k); if (jy < 1e9){ const tj = k.baseSpeed * clamp((jy - 6) / 12, 0, 1); if (tj < target){ target = tj; giving = true; } }
      }
      target = L.laneOvertake(k, dt, target);   // blocked by something that isn't moving: steer round it (group N)
      if (k.speed < 0.5 && target < 0.5) k.stuck += dt; else k.stuck = 0;
      k.speed += (target - k.speed) * Math.min(1, dt * (target < k.speed ? 4 : 1.5));
      if (k.turn){ const T = k.turn; T.u += k.speed * dt / T.len; if (T.u >= 1){ Object.assign(k, T.next); k.turn = null; k.lastR = null; k.off = 0; k.hOff = 0; } }
      else {
        k.s += k.dir * k.speed * dt; if (!L.laneSteer(k, dt) && (k.off || k.hOff)){ k.off *= Math.exp(-1.2 * dt); k.hOff = wrapA(k.hOff) * Math.exp(-2 * dt); }
        const R = k.dir > 0 ? -480 + 80 * Math.ceil((k.s + 480) / 80) : -480 + 80 * Math.floor((k.s + 480) / 80), a = (R - k.s) * k.dir;
        if (a > 0 && a < 14.5 && Math.abs(R) <= 480 && R !== k.lastR && k.off * k.off < 1){ k.lastR = R; planJunction(k, R); }
      }
      syncTraffic(k); jClaim(k);
    }
    // swap the closest crowd cars with the furthest full cars (same shape, so nothing pops)
    const KEYS = ['axis', 'c', 'dir', 'lane', 's', 'speed', 'baseSpeed', 'turn', 'lastR', 'off', 'hOff', 'x', 'z', 'h', 'ov', 'qT'];
    function swap(F, k){
      for (const key of KEYS){ const v = F[key]; F[key] = k[key]; k[key] = v; }
      const ty = F.cty, col = F.ccol; paint(F, k.col); k.ty = ty; k.col = col; k.wait = k.ghost = k.stuck = k.jw = 0;
      Object.assign(F, { wait: 0, ghost: 0, jw: 0, stk: 0, y: 0, vy: 0, spin: 0, hit: 0, sus: null, nm: 0, fAh: undefined, slB: 0, braking: false, cNear: false });
      if (F.dmg) repairCar(F);
      syncTraffic(F);
    }
    function swapPass(f, maxN, force){
      for (let n = 0; n < maxN; n++){
        let kb = null, kd = 1e18;
        for (const k of cars){ const d = (k.x - f.x) ** 2 + (k.z - f.z) ** 2; if (d < kd){ kd = d; kb = k; } }
        if (!kb) return;
        const lim = (Math.sqrt(kd) + 15) ** 2; let same = null, sd = lim, any = null, ad = lim;
        for (const t of game.traffic){ if (t.cty === undefined || t.cty < 0 || t.hit > 0 || t.crushed || t.y > 0.3) continue; const d = (t.x - f.x) ** 2 + (t.z - f.z) ** 2; if (d > ad){ ad = d; any = t; } if (t.cty === kb.ty && d > sd){ sd = d; same = t; } }
        const F = same || (force || kd > 90 * 90 || kd < 60 * 60 || !seenByCam(kb.x, kb.z) ? any : null);
        if (!F) return;
        swap(F, kb);
      }
    }
    function resize(f){
      const want = Math.max(0, LEVELS[level] - game.traffic.length), A = f ? anchor(f) : { x: 0, z: 0 };
      while (cars.length > want) cars.pop();
      while (cars.length < want){ const k = newRec(); placeAt(k, A.x, A.z, f ? 90 : 0, f ? KEEP : 680, !!f); cars.push(k); }
    }
    // a new game: spread every car around you (not right on top of you), then make the nearest ones full cars
    function scatter(){
      const f = focus(); if (!f) return; const A = anchor(f), taken = new Set();
      resize(f);
      for (const k of cars) placeAt(k, A.x, A.z, 70, KEEP, false, taken);
      for (const t of game.traffic) if (t.cty >= 0 && !(t.hit > 0) && !t.crushed){ placeAt(t, A.x, A.z, 70, KEEP, false, taken); Object.assign(t, { y: 0, vy: 0, spin: 0, sus: null, stk: 0 }); }
      swapPass(f, 60, true);
    }
    { const taken = new Set(); for (let i = 0; i < LEVELS[level] - game.traffic.length; i++){ const k = newRec(); placeAt(k, 0, 0, 0, 680, false, taken); cars.push(k); } }

    // ---- drawing
    const camDir = new THREE.Vector3(), cnt = { mid: new Int32Array(types.length), low: new Int32Array(types.length) };
    let nBlob = 0, asleep = false, hidden = [];
    function put(ty, col, el, x, y, z, h, sc, d2, midD2){
      const useMid = MID[ty] && d2 < midD2 && cnt.mid[ty] < MID_CAP, im = useMid ? MID[ty] : LOW[ty], n = useMid ? cnt.mid[ty]++ : cnt.low[ty]++;
      if (n >= CAP) return;
      const a = im.instanceMatrix.array, o = n * 16, c = Math.cos(h), s = Math.sin(h);
      if (el) for (let i = 0; i < 16; i++) a[o + i] = el[i];
      else { a[o] = c * sc; a[o + 1] = 0; a[o + 2] = -s * sc; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = sc; a[o + 6] = 0; a[o + 7] = 0; a[o + 8] = s * sc; a[o + 9] = 0; a[o + 10] = c * sc; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; }
      const C = rgb(col), ca = im.instanceColor.array; ca[n * 3] = C[0]; ca[n * 3 + 1] = C[1]; ca[n * 3 + 2] = C[2];
      if (y < 1.2 && nBlob < CAP){ const B = blobSz[ty], b = blobIM.instanceMatrix.array, p = nBlob++ * 16, bw = B[0] * sc, bl = B[1] * sc;
        b[p] = c * bw; b[p + 1] = 0; b[p + 2] = -s * bw; b[p + 3] = 0; b[p + 4] = 0; b[p + 5] = 1; b[p + 6] = 0; b[p + 7] = 0; b[p + 8] = s * bl; b[p + 9] = 0; b[p + 10] = c * bl; b[p + 11] = 0; b[p + 12] = x; b[p + 13] = 0.03; b[p + 14] = z; b[p + 15] = 1; }
    }
    const nearList = [];
    function upload(im, n){
      if (!im) return; const m = Math.min(n, im.instanceMatrix.count); im.count = m; im.visible = m > 0;
      if (m){ im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, m * 16); im.instanceMatrix.needsUpdate = true; im.instanceColor.clearUpdateRanges(); im.instanceColor.addUpdateRange(0, m * 3); im.instanceColor.needsUpdate = true; }
    }
    function draw(){
      cnt.mid.fill(0); cnt.low.fill(0); nBlob = 0;
      // full cars that left the traffic list (stolen) must be visible again
      for (const t of hidden) if (!game.traffic.includes(t)) t.mesh.visible = true;
      hidden.length = 0;
      const cp = camera.position, det = dyn.detail || 1, nearD = NEAR_D * det, nearCap = Math.round(NEAR_CAP * det), midD2 = (MID_D * det) ** 2, farD2 = FAR_D * FAR_D;
      camera.getWorldDirection(camDir);
      const giant = L.abuseOn('giant') ? 2.6 : 1;
      nearList.length = 0;
      for (const t of game.traffic) if (t.cty >= 0){ t.cD2 = (t.x - cp.x) ** 2 + (t.z - cp.z) ** 2; nearList.push(t); }
      nearList.sort((a, b) => a.cD2 - b.cD2);
      nearList.forEach((t, i) => {
        const lim = t.cNear ? nearD + 6 : nearD, near = i < (t.cNear ? nearCap + 2 : nearCap) && t.cD2 < lim * lim;   // a little slack so two cars at the same distance don't flicker
        t.cNear = near; t.mesh.visible = near;
        if (near) return;
        hidden.push(t);
        if (t.cD2 > farD2 || t.cD2 > 900 && (t.x - cp.x) * camDir.x + (t.z - cp.z) * camDir.z < -0.25 * Math.sqrt(t.cD2)) return;
        t.mesh.updateMatrix(); put(t.cty, t.ccol, t.mesh.matrix.elements, t.x, t.y, t.z, t.h, t.mesh.scale.x, t.cD2, midD2);
      });
      if (!asleep) for (const k of cars){
        const dx = k.x - cp.x, dz = k.z - cp.z, d2 = dx * dx + dz * dz; if (d2 > farD2) continue;
        if (d2 > 900 && dx * camDir.x + dz * camDir.z < -0.25 * Math.sqrt(d2)) continue;   // behind the camera
        put(k.ty, k.col, null, k.x, 0, k.z, k.h, giant, d2, midD2);
      }
      for (let ty = 0; ty < types.length; ty++){ upload(MID[ty], cnt.mid[ty]); upload(LOW[ty], cnt.low[ty]); }
      blobIM.count = nBlob; blobIM.visible = nBlob > 0; if (nBlob){ blobIM.instanceMatrix.clearUpdateRanges(); blobIM.instanceMatrix.addUpdateRange(0, nBlob * 16); blobIM.instanceMatrix.needsUpdate = true; }
      U.uGlowK.value = lampMat.emissiveIntensity / glowK0;
    }

    // ---- every step: before the full cars move (grid), after (crowd cars, swaps, drawing)
    let swapT = 0, tick = 0;
    function post(dt){
      const f = focus(), A = f ? anchor(f) : null;
      asleep = !!(game.inSpace || (f && Math.hypot(f.x - A.x, f.z - A.z) > 700));
      if (!asleep){
        for (const t of game.traffic){
          if (t.cty === undefined && t.mesh && t.mesh.userData.farLit && types.includes(t.spec)) adopt(t);
          if (t.hit > 0 || t.cty === undefined) continue;
          jClaim(t);
          // a full car stuck for ages far from you quietly moves somewhere else
          if (t.speed < 0.5){ t.stk = (t.stk || 0) + dt; if (t.stk > 25 && f && Math.hypot(t.x - f.x, t.z - f.z) > 100 && !seenByCam(t.x, t.z)){ placeTraffic(t, f); t.stk = 0; } } else t.stk = 0;
        }
        // you hold a junction too while you drive across it
        if (game.player && !game.onFoot && !game.inPlane && Math.hypot(game.player.vx, game.player.vz) > 2){ const cx = nearestRoad(game.player.x), cz = nearestRoad(game.player.z); if (Math.abs(game.player.x - cx) < 9 && Math.abs(game.player.z - cz) < 9){ if (Math.abs(game.player.vx) > Math.abs(game.player.vz)) claim('x', cz, cx); else claim('z', cx, cz); } }
        tick++;
        for (let i = 0; i < cars.length; i++){
          const k = cars[i], d = A ? Math.hypot(k.x - A.x, k.z - A.z) : 0;
          // cars far from you move every other step (twice as far), which halves their cost
          if (d > 160 && (i + tick) & 1){ k.lag = dt; continue; }
          stepCar(k, dt + (k.lag || 0)); k.lag = 0;
          if (!A) continue;
          if (d > KEEP + 20 || Math.abs(k.s) > 495 || (k.stuck > 20 && d > 120 && !seenByCam(k.x, k.z))) placeAt(k, A.x, A.z, KEEP * 0.6, KEEP, true);
        }
        if (f && (swapT -= dt) <= 0){ swapT = 0.12; swapPass(f, 6, false); }
      }
      draw();
    }
    wrap('updateTraffic', _updateTraffic => dt => { now += dt; gBuild(); _updateTraffic(dt); post(dt); });
    onHook('start', () => scatter());

    // ---- minimap: crowd cars close to you, all in one path
    function mini(mm, s, f, range){
      if (asleep || !cars.length || game.inPlane) return;
      const r2 = (range * 0.55) ** 2, rad = 3.2 / s; mm.fillStyle = '#9a8ab0'; mm.beginPath();
      for (const k of cars){ const dx = k.x - f.x, dz = k.z - f.z; if (dx * dx + dz * dz > r2) continue; mm.moveTo(k.x + rad, k.z); mm.arc(k.x, k.z, rad, 0, Math.PI * 2); }
      mm.fill();
    }
    // ---- menu setting: Traffic Off / Light / Normal / Busy / Crazy
    const btn = $('trafficBtn'), label = () => { if (btn) btn.textContent = 'Traffic: ' + NAMES[level] + (level === 'crazy' ? ' (' + LEVELS.crazy + ')' : ''); };
    if (btn) btn.onclick = () => { level = ORDER[(ORDER.indexOf(level) + 1) % ORDER.length]; store.set('roadRiot.traffic', level); label(); resize(focus()); blip(660, .05, 'triangle'); };
    label();
    // everything in the grid cells overlapping a box (group N's overtaking looks for room with it)
    function each(x0, z0, x1, z1, fn){
      const i0 = Math.max(0, Math.floor((x0 + GO) / GC)), i1 = Math.min(GN - 1, Math.floor((x1 + GO) / GC)), j0 = Math.max(0, Math.floor((z0 + GO) / GC)), j1 = Math.min(GN - 1, Math.floor((z1 + GO) / GC));
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let e = gHead[i * GN + j]; e >= 0; e = gNext[e]) fn(gObj[e]);
    }
    return { cars, mini, each, get level(){ return level; }, LEVELS, N_FULL, get asleep(){ return asleep; } };
  })();
}
