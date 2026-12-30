// @ts-nocheck — converted from src/legacy/610-AI-real-driving.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, clamp, game, keys, onHook, wrap } from '@core';

/** boots exactly where src/legacy/610-AI-real-driving.js used to run (src/modules/index.ts) */
export const slot = '610-AI-real-driving';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AIG: any;
    aiSus: any;
    aiAddBump: any;
    aiFuelL: any;
    aiFuelTip: any;
    AI_SURF_BUMP: any;   // read by the smoke test (__ev)
    aiFovAdd: any;       // read by src/systems/frame
  }
}

export function init(): void {
  const { camera, massKg, SURF, surfaceAt, vFr, statsFor, focus, isTouch, toBus, engineProfile, ES, landThud, blip,
    banner, povFlip, setWaypoint, ACTIONS, ACT_DEF, buildTR, keyCode, keyName, carType, MFX, mfxEV, mfxFuelActive,
    mfxCap, mfxRate, mfxFuel, mfxSiteNear, FXS, pHigh, tyrePuff, QD, QE, RX, RLY } = LG;
  provide({ get AIG(){ return AIG; }, aiSus, aiAddBump, aiFuelL, aiFuelTip, AI_SURF_BUMP, aiFovAdd });
  // ---
  /*@@JS_AI@@*/
  /* ================= group AI: driving that feels real =================
     1. Weight you can see: every car has its own springs and dampers (aiSus, used by syncMesh). The body dives under
        braking, squats when you accelerate and leans out of corners; a low supercar barely moves, an SUV leans and bobs,
        a lorry or the monster truck wallows. The same g-forces move grip between the tyres: brake into a corner and the
        back gets light (it can step out), floor it out of a corner and the front gets light (it runs wide).
     2. Grip by surface: dry tarmac, wet tarmac and puddles, sand, gravel and dirt, grass (worse when wet), mud and
        potholes. Arrive at a corner too fast and the front tyres wash wide (understeer): you hear them scrub and see a
        little smoke. Arcade keeps all this gentle; Real asks you to brake before the corner.
     3. A gearbox: one model for the speedometer (gear number, rev needle that drops on each upshift), the engine sound
        and a short power cut on each change. Kickdown when you floor it at low revs, rev-limiter bounce. The engine sound
        follows the load too: louder and harder climbing a hill or towing a trailer, softer and crackly when you lift off.
     4. Damage you can feel: a crashed car pulls gently towards its damaged side and the wheel shimmies at speed; a
        mechanic's repair puts it right.
     5. Speed: a smoothly eased wider view at high speed (on top of your Settings FOV), wind that roars with speed (quieter
        in the cockpit, louder on bikes and autos), a bump in the camera over potholes.
     6. Fuel is on by default (players who switched it off keep it off) and depends on how you drive: hard acceleration,
        high revs, nitro, climbing and towing use more, gentle cruising less, idling a little. Low fuel shows a "nearest
        bunk" button (U, or tap it); an empty tank lets the car coast to a stop. Fuel is paused in races, drags, rallies
        and sprints.
     Hooks for other groups: aiAddBump((x, z) => 0..1) registers potholes / speed breakers, AI_SURF_BUMP(x, z) reads them
     (a SURF_FNS entry may also return a surface with a `bump` value 0..1). */
  var AIG = { ok: false, gear: 0, r: 0.15, label: 'N', cutT: 0, kdT: 0, load: 0, wasGas: false, ups: 0, trace: null };
  var AIW = { fov: 0, us: 0, usS: 0, pull: 0, wob: 0, bF: 0, bR: 0, bumpT: 0, sput: 0, sputT: 0, gust: 0, gustV: 0, chipT: 0, chip: null, snd: null, smokeAcc: 0, grade: 0 };
  // ---------- 1. springs and dampers per car ----------
  // [roll ° per g, pitch ° per g, max roll °, max pitch °, spring, damper]
  const AI_SUS_T = {
    hyper: [1.8, 1.4, 3.2, 2.4, 150, 20], supercar: [1.8, 1.4, 3.2, 2.4, 150, 20], coupe: [2.4, 1.8, 4, 3, 125, 16], muscle: [3, 2.2, 4.6, 3.3, 110, 13],
    retro: [3.2, 2.4, 5, 3.5, 100, 12], hatch: [3.2, 2.3, 5, 3.5, 105, 12], sedan: [3.2, 2.3, 5, 3.5, 105, 12], kei: [3.4, 2.4, 5, 3.5, 100, 12], ev: [3, 2.2, 4.8, 3.4, 110, 13],
    limo: [3.6, 2.4, 5, 3.5, 90, 11], rally: [2.8, 2.5, 5, 3.8, 90, 10], suv: [4.6, 3, 7, 4.5, 75, 9], pickup: [4.6, 3, 7, 4.5, 72, 8.6], van: [4.8, 3, 7, 4.5, 70, 8.5],
    amphib: [4.6, 3, 7, 4.5, 72, 8.6], auto: [4.2, 2.6, 6, 4, 90, 10], heavy: [5.5, 3.2, 7.5, 4.5, 50, 6.5], monster: [9, 5.5, 12, 7, 38, 4.8], bike: [0, 2.6, 0, 4, 120, 14] };
  const aiDeg = Math.PI / 180;
  function aiSus(c){
    const s = c && c.spec, M = aiSus.m || (aiSus.m = new WeakMap());
    const mk = (T, tk, land) => { const k = T[4]; return { rk: T[0] * aiDeg / 9.81 * tk, pk: T[1] * aiDeg / 9.81 * tk, rm: T[2] * aiDeg * tk, pm: T[3] * aiDeg * tk, kr: k, cr: T[5], kp: k * 0.9, cp: T[5] * 0.95, kh: Math.max(60, k * 1.25), ch: Math.max(5.5, T[5] * 0.8), land, tk }; };
    // (cars are built before this block runs: until then everyone gets plain saloon springs, written out in full)
    if (!s || !aiSus.ready) return aiSus.d || (aiSus.d = { rk: 0.005693, pk: 0.004092, rm: 0.08727, pm: 0.06109, kr: 105, cr: 12, kp: 94.5, cp: 11.4, kh: 131.25, ch: 9.6, land: 1, tk: 1 });
    let W = M.get(s); if (W) return W;
    const t = s.monster ? 'monster' : s.lorry || s.bus || s.swat || (s.kg || 0) > 5000 ? 'heavy' : s.bike ? 'bike' : s.auto ? 'auto' : carType(s);
    const T = AI_SUS_T[t] || AI_SUS_T.sedan, sz = s.size || [2, 0.6, 4.4];
    // taller and heavier than usual for its kind: a bit more lean (the weight sits higher)
    const hgt = sz[1] + (s.lift || 0.42), kg = massKg(c);
    const tk = t === 'monster' || t === 'heavy' ? 1 : clamp(0.85 + (hgt - 1.05) * 0.45, 0.85, 1.25) * clamp(0.94 + (kg - 1300) / 9000, 0.94, 1.15);
    W = mk(T, tk, t === 'monster' ? 1.5 : t === 'heavy' ? 1.2 : 1); M.set(s, W); return W;
  }
  aiSus.ready = true;

  // ---------- potholes and speed breakers (other groups add them) ----------
  function aiAddBump(fn){ (aiAddBump.L || (aiAddBump.L = [])).push(fn); }
  function AI_SURF_BUMP(x, z){
    let b = 0; const L = aiAddBump.L;
    if (L) for (const fn of L){ const v = +fn(x, z) || 0; if (v > b) b = v; }
    const s = surfaceAt(x, z); if (s && s.bump > b) b = s.bump;
    return clamp(b, 0, 1);
  }

  // ---------- 2. grip by surface ----------
  // effective dry grip (1 = dry tarmac); rain makes the soft stuff worse too. Rally stages keep their own tuned grip
  const AI_GRIP = { grass: [0.64, 0.25], sand: [0.5, 0.05], dirt: [0.7, 0.12], mud: [0.48, 0.15], 'dry grass': [0.66, 0.2], 'red soil': [0.7, 0.15] };
  function aiSurfGrip(P, s){
    if (!s || (typeof RLY !== 'undefined' && RLY.run)) return;
    const G = AI_GRIP[s.name]; if (!G || !s.mu) return;
    P.mu *= G[0] / s.mu * (1 - game.rainI * G[1]);
  }

  // ---------- 3. the gearbox ----------
  const AI_TOPS = { car: [0.2, 0.34, 0.48, 0.63, 0.8, 1.02], auto: [0.3, 0.55, 0.78, 1.02], ev: [1.02], heavy: [0.13, 0.22, 0.32, 0.44, 0.56, 0.7, 0.85, 1.02] };
  function aiGearbox(P, inp, dt, vF){
    const c = game.player, s = c.spec, G = AIG;
    if (RX.drag || game.loopRun || !s || !s.size){ G.ok = false; return; }
    const ev = mfxEV(s), EP = engineProfile(s.id), base = Math.max(8, statsFor(c).max * 1.05), idle = EP.idle / EP.red;
    const T = ev ? AI_TOPS.ev : s.auto ? AI_TOPS.auto : s.lorry || s.swat || (s.kg || 0) > 5000 ? AI_TOPS.heavy : AI_TOPS.car, n = T.length;
    const gas = !!inp.gas, sp = Math.abs(vF), cutDur = ev ? 0 : s.bike ? 0.08 : s.lorry || s.swat || (s.kg || 0) > 5000 ? 0.32 : EP.cyl >= 8 || EP.red > 7500 ? 0.11 : 0.18;
    if (G.gear >= n) G.gear = n - 1;
    if (G.cutT > 0) G.cutT -= dt; if (G.kdT > 0) G.kdT -= dt;
    const rOf = g => sp / (base * T[g]);
    let r, label;
    if (vF < -0.6){ label = 'R'; G.gear = 0; r = idle + Math.min(0.75, sp / (base * 0.2) * 0.75); }
    else if (sp < 0.6 && !gas){ label = 'N'; G.gear = 0; r = idle; }
    else {
      let g = G.gear;
      if (G.cutT <= 0){
        const up = gas ? (game.nosOn ? 0.96 : 0.92) : 0.62, down = gas ? 0.4 : 0.26;
        if (g < n - 1 && rOf(g) > up){ g++; G.ups++; if (gas && cutDur){ G.cutT = cutDur; c.shiftCut = Math.max(c.shiftCut || 0, cutDur); } }
        else if (g > 0 && rOf(g) < down) g--;
        // kickdown: floor it at low revs and the box drops a gear (the revs flare up and it pulls harder)
        else if (gas && g > 0 && G.kdT <= 0 && rOf(g) < (G.wasGas ? 0.45 : 0.56) && rOf(g - 1) < 0.86){ g--; G.kdT = 1.1; G.kick = (G.kick || 0) + 1; }
      }
      G.gear = g; r = rOf(g); label = String(g + 1);
      if (g === 0 && gas) r = Math.max(r, 0.3 + Math.min(0.3, sp * 0.03));   // the clutch slips a little pulling away
      if (ev){ label = 'D'; r = Math.max(r, gas ? 0.18 : 0); }
    }
    r = Math.max(idle, r);
    if (gas && r >= 0.985) r = (game.time * 16) % 1 < 0.5 ? 1 : 0.93;   // rev limiter bounce
    if (mfxFuelActive() && mfxFuel(c) <= 0) r = Math.min(r, idle * (0.6 + Math.random() * 0.3));   // out of petrol: the engine dies
    G.r += (r - G.r) * (1 - Math.exp(-dt * (G.cutT > 0 ? 26 : 14)));
    G.label = label; G.ok = true;
    // how hard the engine is working: throttle, the hill, a trailer, nitro (the engine sound and fuel use follow this)
    const grade = -Math.tan(c.slopeP || 0); AIW.grade = grade;
    const tow = c.aeTr ? aiTowKg(c.aeTr) / 20000 : 0;
    let L = gas ? clamp(0.72 + grade * 2.6 + tow * 0.4 + (game.nosOn ? 0.25 : 0), 0.35, 1.4) : clamp(grade * 1.5, 0, 0.25);
    if (G.cutT > 0) L *= 0.25;
    if (mfxFuelActive() && mfxFuel(c) <= 0) L = 0;
    G.load += (L - G.load) * (1 - Math.exp(-dt * 8));
    G.wasGas = gas;
    if (G.trace) G.trace.push([+game.time.toFixed(3), +G.r.toFixed(3), G.label, +(sp * 3.6).toFixed(1)]);
  }
  const AI_TOW = { box: 14000, fuel: 18000, cane: 12000, cement: 20000 };
  const aiTowKg = tr => AI_TOW[tr.kind] || 14000;

  // ---------- the per-step driving changes (run right after group Q's drift helper, before the physics) ----------
  function aiDriveMods(P, inp, dt){
    const c = game.player; if (!c || !c.spec || !c.spec.size || c.onWater) { AIG.ok = false; return; }
    const arc = !!P.arcade, sp = Math.hypot(c.vx, c.vz), vF = vFr(c), air = c.y > (c.gy || 0) + 0.02 && !c.onRamp, S = c.sus || {}, W = aiSus(c), bike = !!c.spec.bike;
    aiGearbox(P, inp, dt, vF);
    // grip by surface
    aiSurfGrip(P, c.surf);
    // potholes and speed breakers: a jolt through the springs at each axle, a thud, a moment of less grip
    const L2 = c.spec.size[2] / 2 - 0.8, fx = Math.sin(c.h), fz = Math.cos(c.h);
    if (!air && sp > 2){
      const bf = AI_SURF_BUMP(c.x + fx * L2, c.z + fz * L2), br = AI_SURF_BUMP(c.x - fx * L2, c.z - fz * L2);
      const hitF = bf > 0.05 && AIW.bF <= 0.05, hitR = br > 0.05 && AIW.bR <= 0.05;
      if ((hitF || hitR) && c.sus){
        const k = (hitF ? bf : br) * Math.min(1.6, sp / 14);
        c.sus.hv -= 1.4 * k * W.land; c.sus.pv += (hitF ? 1.1 : -1.1) * k; c.sus.rv += (Math.random() - 0.5) * 0.8 * k;
        if (FXS.shake) game.shake = Math.max(game.shake, Math.min(0.5, 0.12 + 0.2 * k)); AIW.bumpT = 0.25;
        landThud(0.25 + 0.5 * Math.min(1, k)); if (k > 0.8) blip(1600 + Math.random() * 600, .03, 'square');
      }
      AIW.bF = bf; AIW.bR = br;
    } else AIW.bF = AIW.bR = 0;
    if (AIW.bumpT > 0){ AIW.bumpT -= dt; P.mu *= 0.82; }
    // weight transfer: braking loads the front tyres and lightens the rear; accelerating does the opposite;
    // hard cornering loses a little overall (the outside tyres can't use all their extra load)
    const lk = (arc ? 0.3 : 1) * W.tk, ax = clamp((S.aF || 0) / 9.81, -1.2, 1), ay = Math.abs(S.aY || 0) / 9.81;
    let front = clamp(1 - ax * 0.2 * lk, 0.8, 1.2), rear = clamp(1 + ax * 0.2 * lk, 0.8, 1.15);
    const latLoss = 1 - Math.min(0.06, ay * 0.035 * lk);
    if (bike){ front = 1; rear = 1; }
    P.capK = (P.capK || 1) * front * latLoss; P.latK = (P.latK || 1) * rear * latLoss;
    AIW.front = front; AIW.rear = rear;
    // understeer: ask the front tyres for more turn than they can give and they slide wide
    let u = 0;
    if (!air && !bike && !inp.hand && !(QD && QD.on) && vF > 8){
      const muE = arc ? 1 - (1 - P.mu) * 0.5 : P.mu, gripA = muE * game.GRAV * P.gk * (arc ? 1.9 : 1) * (1 + P.df * vF * vF) * front;
      const sv = arc ? 42 : 26, dmax = (arc ? 0.7 : 0.6) * (P.turn / 2.4) / (1 + (vF / sv) * (vF / sv));
      const want = Math.abs(vF * Math.tan(inp.steer * dmax) / P.wb), cap = gripA * (arc ? 1.35 : 1.15) / Math.max(vF, 3);
      // (keyboard steering is all-or-nothing, so Arcade only counts it when you really overcook it)
      u = arc ? clamp((want / cap - 2.5) / 3, 0, 1) : clamp((want / cap - 1.25) / 1.5, 0, 1);
    }
    AIW.us = u; AIW.usS += (u - AIW.usS) * (1 - Math.exp(-dt * 10));
    if (u > 0){ P.capK *= 1 - u * (arc ? 0.04 : 0.15); P.roll = (P.roll || 0) + u * (arc ? 0.4 : 1.2); }
    // a damaged car pulls towards its hurt side and the steering shimmies at speed (gentle; a repair fixes it)
    const d = c.dmg || 0;
    if (c.mD && d > 0.06 && !air && sp > 3 && !MFX.busy){
      const Z = c.mD.z, Lf = Z[5] + Z[1] + Z[3], Rt = Z[4] + Z[0] + Z[2], side = (Lf - Rt) / (Lf + Rt + 0.15), k = Math.min(1, d);
      AIW.pull = side * (0.003 + 0.01 * k) * Math.min(1, sp / 12) * (arc ? 0.7 : 1);
      AIW.wob = sp > 18 ? Math.min(1, (sp - 18) / 25) * k * 0.018 * Math.sin(game.time * 11) : 0;
      inp.steer += AIW.pull + AIW.wob;
    } else AIW.pull = AIW.wob = 0;
    // the last drops of petrol: the engine coughs and loses power for a moment
    if (mfxFuelActive() && inp.gas){ const f = mfxFuel(c);
      if (f > 0 && f < 0.015){ if ((AIW.sput -= dt) <= 0){ AIW.sput = 0.4 + Math.random() * 0.9; AIW.sputT = 0.12 + Math.random() * 0.15; } if (AIW.sputT > 0){ AIW.sputT -= dt; P.accel *= 0.25; } } }
  }
  wrap('qDriveMods', _q => function(P, inp, dt){ _q(P, inp, dt); aiDriveMods(P, inp, dt); });

  // understeer feedback: front tyre smoke on tarmac / dust off it, and the scrub sound (below)
  onHook('play', (dt, speed) => {
    if (!game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket || game.inSurface || !game.player.spec || !game.player.spec.size) { AIW.usS = 0; return; }
    if (AIW.usS > 0.6 && speed > 12){
      AIW.smokeAcc += dt * 12 * (AIW.usS - 0.4) * (pHigh() ? 1 : 0.6);
      const L = game.player.spec.size[2] / 2 - 0.85, w = game.player.spec.size[0] / 2 - 0.14, sh = Math.sin(game.player.h), ch = Math.cos(game.player.h);
      while (AIW.smokeAcc > 1){ AIW.smokeAcc--; const side = Math.random() < 0.5 ? -1 : 1; tyrePuff(game.player.x + sh * L + ch * side * w, game.player.z + ch * L - sh * side * w, 0.45 * AIW.usS, false); }
    }
  });

  // ---------- the cockpit view: your head keeps about half of the body's lean (real heads level themselves) ----------
  const _aiQ = new THREE.Quaternion(), _aiQ2 = new THREE.Quaternion(), _aiE = new THREE.Euler();
  wrap('povCam', _pc => function(dt, speed){
      const ok = _pc(dt, speed);
      if (ok && game.player && game.player.sus && game.player.mesh && !(game.player.mesh.userData.pov && game.player.mesh.userData.pov.cabin) &&   // cars and lorries have their own head movement (src/vehicles/cabin.ts)
        !game.player.onWater){
        const S = game.player.sus; game.player.mesh.getWorldQuaternion(_aiQ); _aiE.set(S.pitch * 0.45, 0, S.roll * 0.45);
        camera.quaternion.copy(_aiQ.multiply(_aiQ2.setFromEuler(_aiE))).multiply(povFlip); camera.rotateY(game.povYaw + game.lookYaw); camera.rotateX(-0.02);
      }
      return ok;
    });

  // ---------- 5. the view widens smoothly with speed (eased: most of it near top speed) ----------
  function aiFovAdd(speed, pmax, dt){
    const f = clamp(speed / Math.max(10, pmax), 0, 1.1), want = 14 * Math.pow(f, 1.35) + (game.nosOn ? 7 : 0);
    AIW.fov += (want - AIW.fov) * (1 - Math.exp(-(dt || 0.016) * (want > AIW.fov ? 2.2 : 3.5)));
    return AIW.fov;
  }

  // ---------- engine load, wind and tyre scrub sounds (after the engine sound of the base game and group Q) ----------
  function aiSounds(dt, speed){
    if (!game.actx || !ES.o1 || !ES.windG) return;
    const t = game.actx.currentTime, set = (p, v, tc) => p.setTargetAtTime(v, t, tc || 0.05);
    const car = !game.onFoot && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface && game.player && game.player.spec && game.player.spec.size && game.state === 'play' && !game.muted;
    if (!AIW.snd){
      const A = game.actx, nb = game.engNoise, src = () => { const s = A.createBufferSource(); s.buffer = nb; s.loop = true; s.start(0, Math.random() * 1.5); return s; };
      const scF = A.createBiquadFilter(); scF.type = 'bandpass'; scF.Q.value = 1.3; scF.frequency.value = 800; const scG = A.createGain(); scG.gain.value = 0; src().connect(scF); scF.connect(scG); toBus(scG, 0.05);
      const buF = A.createBiquadFilter(); buF.type = 'lowpass'; buF.Q.value = 0.8; buF.frequency.value = 160; const buG = A.createGain(); buG.gain.value = 0; src().connect(buF); buF.connect(buG); toBus(buG, 0);
      AIW.snd = { scF, scG, buF, buG };
    }
    const N = AIW.snd;
    if (!car){ set(N.scG.gain, 0, 0.08); set(N.buG.gain, 0, 0.1); return; }
    const s = game.player.spec, pov = game.camMode === 3, open = s.bike ? 1.9 : s.auto ? 1.4 : s.monster ? 1.1 : 1;
    // wind: rises with the square of speed, gusts a little, muffled in the cockpit with the windows up
    AIW.gustV += ((Math.random() - 0.5) * 3 - AIW.gustV * 0.8) * dt; AIW.gust = clamp(AIW.gust + AIW.gustV * dt, -0.3, 0.3);
    const wk = clamp((speed - 10) / 50, 0, 1.6), wind = wk * wk * 0.055 * open * (pov ? (s.bike || s.auto ? 0.8 : 0.35) : 1) * (1 + AIW.gust);
    set(ES.windG.gain, wind, 0.12); set(ES.windF.frequency, (pov && !s.bike ? 300 : 420) + speed * (pov ? 7 : 11), 0.2); set(ES.windF.Q, 0.6, 0.3);
    set(N.buG.gain, wk * wk * 0.05 * (open > 1 ? open : pov ? 0.6 : 0.35), 0.12); set(N.buF.frequency, 120 + speed * 1.5 + AIW.gust * 60, 0.1);
    // the front tyres scrubbing in understeer (a lower, rougher sound than a drift squeal)
    const road = !game.player.surf || game.player.surf === SURF.road;
    set(N.scG.gain, AIW.usS > 0.08 && speed > 8 ? Math.min(0.07, AIW.usS * 0.08) * (road ? 1 : 0.35) : 0, 0.05); set(N.scF.frequency, 620 + Math.min(40, speed) * 9 + Math.random() * 120, 0.03);
    // engine load: climbing, towing or flooring it sounds harder and louder; lifting off sounds soft and burbly
    if (!AIG.ok || QE.ev || mfxEV(s)) return;
    const EP = engineProfile(s.id), r = clamp(ES.rpm / EP.red, 0, 1.05), L = AIG.load, gas = !!(keys.gas || game.nosOn), empty = mfxFuelActive() && mfxFuel(game.player) <= 0;
    const master = (0.13 + L * 0.055 + r * 0.07) * EP.vol * (ES.shiftT > 0 ? 0.42 : 1) * (pov ? 0.85 : 1) * 1.25 * (empty ? 0.2 : 1);
    set(game.engGain.gain, master);
    const mufK = Math.min(1, 0.08 + r * 0.25 + L * (0.22 + r * 0.45));
    set(ES.cycLP.frequency, (EP.muf[0] + (EP.muf[1] - EP.muf[0]) * mufK) * (game.nosOn ? 1.25 : 1));
    set(ES.drive.gain, 0.8 + L * (0.3 + r * 0.9) + (game.nosOn ? 0.5 : 0));
    const on = clamp(L, 0, 1); set(ES.onG.gain, 0.08 + on * 0.92); set(ES.offG.gain, speed < 1 && !gas ? 0.7 : 0.9 - on * 0.75);
    if (QE.hOut && QE.mix) set(QE.hOut.gain, QE.mix[3] * (0.45 + Math.min(1.4, L) * 0.55) * (ES.shiftT > 0 ? 0.25 : 1) * (game.QT.on ? 0.6 : 1));
  }
  wrap('updateEngineSound', _u => function(dt, speed){ _u(dt, speed); aiSounds(dt, speed); });

  // ---------- 6. fuel ----------
  // litres (or kWh) used this step: per metre driven (more at high revs, under hard acceleration and load) plus a
  // little per second for the engine running; nitro and a trailer drink more
  function aiFuelL(s, speed, dt, gas){
    const per = mfxRate(s) / 1000, r = AIG.ok ? AIG.r : 0.4, L = AIG.ok ? AIG.load : gas ? 0.72 : 0;
    const hard = clamp(((game.player.sus && game.player.sus.aF) || 0) / 4, 0, 1);
    const k = gas ? 0.42 + 0.85 * r * r + 0.3 * hard + 0.5 * Math.max(0, L - 0.75) : 0.15;
    const idle = (0.0012 + (gas ? 0.006 : 0.0012) * r * r) * mfxCap(s) / 45 * (mfxEV(s) ? 0.3 : 1);
    return (per * speed * dt * k + idle * dt) * (game.nosOn ? 1.9 : 1) * (game.player.aeTr ? 1 + aiTowKg(game.player.aeTr) / 14000 : 1);
  }
  // races, drags, rallies, sprints and timed street events don't use fuel (nobody runs dry on the start line)
  function aiEventOn(){
    return !!(RX.drag || (typeof RLY !== 'undefined' && RLY.run) || game.sprint || game.mode === 'race' || (game.mission && /sprint|circuit|cps|drag|rally|drift|crew|race|^sr/.test(game.mission.type || '')));
  }
  wrap('mfxFuelActive', _fa => function(){ return _fa() && !aiEventOn(); });
  function aiFuelKey(){ return isTouch ? 'Tap ⛽' : 'Press ' + keyName('fuelRoute'); }
  function aiFuelTip(){ return aiFuelKey() + ' for a route to the nearest bunk'; }
  function aiFuelRoute(){
    if (!MFX.fuelOn){ banner('', 'Fuel is switched off (menu)', 'var(--gold)'); return; }
    const f = focus() || { x: 0, z: 0 }, N = mfxSiteNear(f, ['fuel']); if (!N) return;
    setWaypoint({ x: N.S.x, z: N.S.z, name: N.S.name });
    banner('ROUTE SET', `${N.S.name} · ${N.d > 1000 ? (N.d / 1000).toFixed(1) + ' km' : Math.round(N.d / 10) * 10 + ' m'}${game.mission ? ' · after your mission' : ''}`, 'var(--cyan)'); blip(990, .08, 'triangle');
  }
  ACTIONS.push(['fuelRoute', 'Route to the nearest petrol bunk', 'KeyU']); ACT_DEF.fuelRoute = 'KeyU'; buildTR();
  addEventListener('keydown', e => { if (game.state !== 'play' || e.repeat || (e.target && e.target.id === 'adminIn') || game.rebinding) return; if (keyCode(e.code) === 'KeyU' && mfxFuelActive()) aiFuelRoute(); });
  // the "nearest bunk" button under the fuel gauge when the tank is low
  {
    const b = document.createElement('button'); b.id = 'aiFuelChip'; b.type = 'button'; b.hidden = true;
    const hud = $('mfxHud'); if (hud) hud.append(b);
    for (const ev of ['pointerdown', 'mousedown', 'touchstart']) b.addEventListener(ev, e => e.stopPropagation(), { passive: true });
    b.addEventListener('click', e => { e.stopPropagation(); aiFuelRoute(); });
    AIW.chip = b;
  }
  onHook('frame', realDt => {
    if ((AIW.chipT -= realDt) > 0 || !AIW.chip) return; AIW.chipT = 0.25;
    const on = game.state === 'play' && mfxFuelActive() && mfxFuel(game.player) < 0.25 && !(game.waypoint && /Fuels/.test(game.waypoint.name || ''));
    if (on){ const t = `⛽ Nearest bunk · ${isTouch ? 'tap' : keyName('fuelRoute')}`; if (AIW.chip.textContent !== t) AIW.chip.textContent = t; AIW.chip.classList.toggle('empty', mfxFuel(game.player) <= 0); }
    if (AIW.chip.hidden === on) AIW.chip.hidden = !on;
  });
  onHook('start', () => { AIG.gear = 0; AIG.cutT = 0; AIG.r = 0.15; AIW.fov = 0; AIW.bF = AIW.bR = 0; });
}
