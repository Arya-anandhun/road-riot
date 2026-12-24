// @ts-nocheck — converted from src/legacy/620-AJ-street-life-traffic.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, COLLIDE_FNS, ST, clamp, game, gameEvent, lerp, onHook, store, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/620-AJ-street-life-traffic.js used to run (src/modules/index.ts) */
export const slot = '620-AJ-street-life-traffic';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AJ: any;   // read by src/features/city-sounds and the smoke test (__ev)
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, HDR, scene, camera, dyn, blobTex, AUTO, TRAFFIC_SPECS, animPerson, wallBounce, TCOL,
    laneOf, seenByCam, placeTraffic, syncTraffic, focus, peds, isTouch, toBus, blip, keyCode, SL_BLOCK, slSay, CROWD,
    SIG, OV_TYPES, ovHalf, RX, RLY, CY, ABX } = LG;
  provide({ get AJ(){ return AJ; } });
  // ---
  /*@@JS_AJ@@*/
  /* ================= group AJ: Chennai street life in traffic =================
     Two-wheelers: scooters and motorbikes (riders in helmets; some carry a passenger, a gas cylinder or a basket of flowers)
     filter between the lanes, squeeze past stopped cars to the front at signals and lane-split at speed. They are simple
     lane agents drawn with one instanced mesh per look (about 10 draw calls for all of them); bump one and it tips over,
     the rider gets up, lifts it and rides on. At night a few lorries rumble through (in the day they are banned in the city).
     Autos stop anywhere for people who wave them down (indicator on), and sometimes swing a sudden U-turn. Some buses pull
     out of their bay without signalling, and buses creep over the stop line and tailgate at signals.
     Honking: drivers honk when you block them, cut them off, sit at a green light, or dawdle in the fast lane; every vehicle
     type has its own horn (autos squeak, buses and lorries blare, bikes beep), placed left/right by where it is. Your horn
     (H) makes the driver in front move over, or honk back. No text popups for any of it.
     Busy times: traffic follows the game clock. Office rush (8-10 am, 6-8 pm) jams the main roads (many more cars, slow,
     bumper to bumper, more of them on the arterials); midday is moderate; late at night (12-5 am) the roads are nearly
     empty. Options > Traffic (Normal/Busy/Crazy) scales on top; Options > Rush hours switches the clock part off.
     Nothing here runs outside Free Roam or while any race, rally, drag race, time trial or crew race is on. */
  const AJ = (() => {
    const HQ = GFX_HIGH && !isTouch, TAU = Math.PI * 2;
    const rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
    const MAIN_Z = [-160, 0, 160], MAIN_X = [-240, -80, 80];   // the arterials that jam at rush hour (roads along z at these x, along x at these z)
    const isMain = (axis, c) => (axis === 'z' ? MAIN_Z : MAIN_X).includes(c);
    const kerbSide = (axis, dir) => axis === 'z' ? (dir > 0 ? 1 : -1) : (dir > 0 ? -1 : 1);   // which side of the centre line this direction uses (as laneOf)
    const nextR = (s, dir) => dir > 0 ? -480 + 80 * Math.ceil((s + 480) / 80) : -480 + 80 * Math.floor((s + 480) / 80);
    const AUTO_TY = OV_TYPES.indexOf(AUTO);

    // ---------------------------------------------------------------- the clock ----------------------------------------------------------------
    // traffic by hour (1 = the Traffic setting as it is): office rush 8-10 am and 6-8 pm, quiet midday, empty small hours
    const DENS = [[0, .16], [1, .11], [4, .08], [5, .16], [6, .4], [7, .85], [8, 1.5], [9, 1.8], [10, 1.35], [11, .95], [13, .85], [15, .9], [16.5, 1.05],
      [17.5, 1.45], [18.5, 1.8], [19.5, 1.75], [20.5, 1.2], [21.5, .8], [23, .38], [24, .16]];
    function densAt(h){ h = ((h % 24) + 24) % 24; for (let i = 1; i < DENS.length; i++) if (h <= DENS[i][0]){ const [h0, d0] = DENS[i - 1], [h1, d1] = DENS[i]; return d0 + (d1 - d0) * (h - h0) / (h1 - h0); } return DENS[0][1]; }
    let rushOn = store.get('roadRiot.rush') !== '0';
    const C = { hour: 12, dens: 1, rush: 0, night: 0, on: false };
    function clock(){ C.hour = game.dayT * 24; C.dens = rushOn ? densAt(C.hour) : 1; C.rush = clamp((C.dens - 1.1) / 0.6, 0, 1); C.night = rushOn ? clamp((0.42 - C.dens) / 0.24, 0, 1) : 0; }
    // any kind of race running? (group AH clears the traffic for races; everything of ours hides too)
    function racing(){
      if (game.mode !== 'free') return true;
      if ((typeof RX !== 'undefined' && RX.drag) || (typeof RLY !== 'undefined' && RLY.run) || (typeof CY !== 'undefined' && CY.drag) || (game.mission && game.mission.cy)) return true;
      if (typeof TTR !== 'undefined' && TTR && TTR.run) return true;
      return game.race.state === 'running' || game.race.state === 'countdown';
    }
    // speed factor for lane cars: slow on the arterials at rush hour, a bit quicker on empty night roads
    function spdK(t){ let k = 1; if (C.rush > 0) k = lerp(1, isMain(t.axis, t.c) ? 0.48 : 0.7, C.rush); if (C.night > 0) k *= lerp(1, 1.16, C.night); return k; }

    // ---------------------------------------------------------------- places on the road ----------------------------------------------------------------
    function busyAt(x, z, r, extra){
      let busy = false; CROWD.each(x - r, z - r, x + r, z + r, o => { if (!busy && Math.abs(o.x - x) + Math.abs(o.z - z) < r) busy = true; });
      if (!busy && extra) for (const o of extra) if (Math.abs(o.x - x) + Math.abs(o.z - z) < r){ busy = true; break; }
      return busy;
    }
    // a free spot on a lane between rMin and rMax from A (on an arterial with chance mainP); sets axis, dir, c, s, lane on o
    function spotOnRoad(o, A, rMin, rMax, hidden, mainP, q, extra){
      for (let tries = 0; tries < 26; tries++){
        const axis = Math.random() < .5 ? 'x' : 'z', dir = Math.random() < .5 ? 1 : -1;
        let c, s;
        if (mainP && Math.random() < mainP){ const L = (axis === 'z' ? MAIN_Z : MAIN_X).filter(m => Math.abs(m - (axis === 'z' ? A.x : A.z)) < rMax); if (L.length){ const ac = axis === 'z' ? A.x : A.z; L.sort((m, n) => Math.abs(m - ac) - Math.abs(n - ac)); c = Math.random() < 0.7 ? L[0] : pick(L); s = (axis === 'z' ? A.z : A.x) + (Math.random() * 2 - 1) * rMax; } }
        if (c === undefined){ const a = Math.random() * TAU, d = Math.sqrt(rMin * rMin + Math.random() * (rMax * rMax - rMin * rMin)), px = A.x + Math.sin(a) * d, pz = A.z + Math.cos(a) * d; c = nearestRoad(axis === 'z' ? px : pz); s = axis === 'z' ? pz : px; }
        if (Math.abs(s) > 468 || Math.abs(c) > 480 || Math.abs(nearestRoad(s) - s) < 17) continue;
        const lane = q === undefined ? laneOf(axis, c, dir) : c + kerbSide(axis, dir) * q, x = axis === 'z' ? lane : s, z = axis === 'z' ? s : lane, dd = Math.hypot(x - A.x, z - A.z);
        if (dd < rMin * 0.85 || dd > rMax * 1.08) continue;
        if (hidden && tries < 22 && seenByCam(x, z)) continue;
        if (tries < 24 && busyAt(x, z, 9, extra)) continue;
        o.axis = axis; o.dir = dir; o.c = c; o.s = s; o.lane = lane; return true;
      }
      return false;
    }
    const mainP = () => C.rush > 0.15 ? 0.85 * C.rush : 0;

    // ---------------------------------------------------------------- how many cars: follows the clock ----------------------------------------------------------------
    const parkedFull = [], placed = [];
    const wantTotal = () => Math.round(Math.min(CROWD.LEVELS[CROWD.level] * C.dens, CROWD.LEVELS.crazy * 1.15));
    const parkable = t => t.cty >= 0 && !t.patrol && !t.owned && !(t.hit > 0) && !t.crushed && !t.abSA && t.mesh && t.mesh.parent;
    function parkOne(f, force){
      let best = null, bd = -1;
      for (const t of game.traffic){ if (!parkable(t)) continue; const d = (t.x - f.x) ** 2 + (t.z - f.z) ** 2; if (d > bd && (force || (d > 35 * 35 && !seenByCam(t.x, t.z)) || d > 170 * 170)){ bd = d; best = t; } }
      if (!best) return false;
      game.traffic.splice(game.traffic.indexOf(best), 1); scene.remove(best.mesh); Object.assign(best, { cNear: false, ov: null, turn: null, abSA: null, abN: false }); parkedFull.push(best); return true;
    }
    function unparkOne(f){ const t = parkedFull.pop(); if (!t) return false; scene.add(t.mesh); game.traffic.push(t); placeTraffic(t, f); return true; }
    function newCrowd(){
      const spec = pick(TRAFFIC_SPECS), ty = OV_TYPES.indexOf(spec);
      return { ty, col: spec.auto ? 0xffc21a : pick(TCOL), x: 0, z: 0, h: 0, vx: 0, vz: 0, s: 0, c: 0, axis: 'z', dir: 1, lane: 0, speed: 0, baseSpeed: 14, turn: null, lastR: null, off: 0, hOff: 0, wait: 0, ghost: 0, stuck: 0, jw: 0, ov: null };
    }
    function placeCrowd(k, A, rMin, rMax, hidden){
      if (!spotOnRoad(k, A, rMin, rMax, hidden, mainP(), undefined, placed)) return false;
      k.baseSpeed = k.speed = 11 + Math.random() * 7; k.turn = null; k.lastR = null; k.off = 0; k.hOff = 0; k.wait = 0; k.ghost = 0; k.stuck = 0; k.jw = 0; k.ov = null;
      if (C.night > 0.3 && k.ty !== undefined && k.ty !== AUTO_TY && Math.random() < 0.45 * C.night){ k.ty = AUTO_TY; k.col = 0xffc21a; }   // the small hours: mostly autos
      syncTraffic(k); k.ajX = k.x; k.ajZ = k.z; placed.push(k); return true;
    }
    // instant = at a mode start or a menu change (nobody is looking); otherwise a few cars at a time, out of sight
    function manage(f, instant){
      placed.length = 0;
      const T = wantTotal(), fullAll = game.traffic.filter(t => t.cty >= 0 && !t.patrol).length + parkedFull.length, fullWant = Math.min(fullAll, T);
      let cur = fullAll - parkedFull.length, n = instant ? 999 : 2;
      while (cur > fullWant && n-- > 0 && parkOne(f, instant)) cur--;
      n = instant ? 999 : 2;
      while (cur < fullWant && n-- > 0 && unparkOne(f)) cur++;
      const cars = CROWD.cars, want = Math.max(0, T - game.traffic.length), A = { x: clamp(f.x, -470, 470), z: clamp(f.z, -470, 470) };
      let m = instant ? 9999 : 8;
      for (let i = cars.length - 1; i >= 0 && cars.length > want && m > 0; i--){ const k = cars[i]; if (instant || Math.hypot(k.x - f.x, k.z - f.z) > 200 || !seenByCam(k.x, k.z)){ cars.splice(i, 1); m--; } }
      m = instant ? 9999 : 10;
      while (cars.length < want && m-- > 0){ const k = newCrowd(); placeCrowd(k, A, instant ? 70 : 140, 280, !instant); cars.push(k); }
    }
    // the crowd moves its far cars back near you on any lane: at rush hour, put most of them on an arterial instead
    function biasPass(f){
      placed.length = 0;
      const mp = mainP(), A = { x: clamp(f.x, -470, 470), z: clamp(f.z, -470, 470) };
      for (const k of CROWD.cars){
        const jumped = k.ajX === undefined || Math.abs(k.x - k.ajX) + Math.abs(k.z - k.ajZ) > 40;
        if (jumped && !k.turn && !seenByCam(k.x, k.z)){
          if (mp && !isMain(k.axis, k.c) && Math.random() < mp) placeCrowd(k, A, 130, 280, true);
          else if (C.night > 0.3 && k.ty !== AUTO_TY && Math.random() < 0.45 * C.night){ k.ty = AUTO_TY; k.col = 0xffc21a; }
        }
        k.ajX = k.x; k.ajZ = k.z;
      }
    }

    // ---------------------------------------------------------------- lane car behaviour ----------------------------------------------------------------
    
      wrap('laneOvertake', _lo => (t, dt, target) => {
        if (C.on && t.baseSpeed){
          const cap = t.baseSpeed * spdK(t); target = target >= t.baseSpeed - 0.01 ? cap : Math.min(target, cap);
          if (t.turn && t.turn.ajU) target = Math.min(target, 4.2);   // an auto's U-turn: slow and wide
        }
        return _lo(t, dt, target);
      });
    // rush hour: cars on an arterial mostly stay on it, cars on side streets often turn onto it
    
      wrap('planJunction', _pj => (t, r) => {
        if (C.on && C.rush > 0.2 && t.axis !== undefined && !t.isBus){
          if (isMain(t.axis, t.c) && Math.abs(r + t.dir * 80) <= 480 && Math.random() < 0.8 * C.rush){ t.abPR = undefined; t.abPk = undefined; return; }
          const na = t.axis === 'z' ? 'x' : 'z';
          if (!isMain(t.axis, t.c) && isMain(na, r) && Math.random() < 0.55 * C.rush){ const pk = Math.random() < .5 ? 1 : -1; if (!(Math.abs(t.c) >= 480 && Math.sign(t.c) === pk)){ t.abPR = r; t.abPk = pk; } }
        }
        return _pj(t, r);
      });
    
      wrap('placeTraffic', _pt => function(t, away){
        _pt(t, away);
        if (away && C.on && mainP() && !isMain(t.axis, t.c) && Math.random() < mainP()){
          const A = { x: clamp(away.x, -470, 470), z: clamp(away.z, -470, 470) }, o = {};
          if (spotOnRoad(o, A, 120, 260, true, 1)){ Object.assign(t, { axis: o.axis, dir: o.dir, c: o.c, s: o.s, lane: o.lane, turn: null, lastR: null, off: 0, hOff: 0 }); syncTraffic(t); }
        }
      });

    // ---------------------------------------------------------------- horns ----------------------------------------------------------------
    const V3 = new THREE.Vector3();
    // [tones, wave, low-pass, attack]
    const HORN = { car: [[415, 520], 'square', 2300, 0.012], small: [[560, 700], 'square', 3000, 0.01], suv: [[330, 415], 'sawtooth', 1700, 0.015],
      bus: [[233, 294, 349], 'sawtooth', 1500, 0.045], truck: [[175, 220, 262], 'sawtooth', 1200, 0.05], bike: [[880, 1100], 'square', 3600, 0.006], auto: [[1180], 'square', 2600, 0.008] };
    const PAT = { short: [[0, 0.17]], double: [[0, 0.1], [0.17, 0.13]], long: [[0, 0.7]], angry: [[0, 0.09], [0.13, 0.09], [0.26, 0.55]], toot: [[0, 0.07], [0.11, 0.07]] };
    function hornPlay(kind, x, z, pat, pitch){
      if (!game.actx || game.muted) return;
      const cp = camera.position, dx = x - cp.x, dz = z - cp.z, d = Math.hypot(dx, dz), big = kind === 'bus' || kind === 'truck', range = big ? 230 : 170;
      if (d > range) return;
      camera.getWorldDirection(V3); const fl = Math.hypot(V3.x, V3.z) || 1, fx = V3.x / fl, fz = V3.z / fl;
      const pan = clamp((dx * -fz + dz * fx) / Math.max(d, 4), -1, 1) * 0.85, behind = (dx * fx + dz * fz) < -0.3 * d;
      const H = HORN[kind] || HORN.car, t0 = game.actx.currentTime + 0.01, vol = Math.pow(1 - d / range, 1.3) * (big ? 1.25 : kind === 'bike' ? 0.75 : 1);
      const out = game.actx.createGain(); out.gain.value = vol;
      const lp = game.actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = H[2] * (behind ? 0.55 : 1); lp.connect(out);
      let head = lp;
      if (kind === 'auto'){ const bp = game.actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1650; bp.Q.value = 2.2; bp.connect(lp); head = bp; }
      if (game.actx.createStereoPanner){ const pn = game.actx.createStereoPanner(); pn.pan.value = pan; out.connect(pn); toBus(pn, 0.1); } else toBus(out, 0.1);
      for (const [st, len] of PAT[pat] || PAT.short){
        const a = t0 + st, e = a + len;
        for (const f0 of H[0]){
          const o = game.actx.createOscillator(), g = game.actx.createGain(), f = f0 * (pitch || 1); o.type = H[1];
          if (kind === 'auto'){ o.frequency.setValueAtTime(f * 0.92, a); o.frequency.linearRampToValueAtTime(f * 1.04, a + 0.04); o.frequency.linearRampToValueAtTime(f * 0.88, e);
            const lfo = game.actx.createOscillator(), lg = game.actx.createGain(); lfo.frequency.value = 37; lg.gain.value = f * 0.07; lfo.connect(lg); lg.connect(o.frequency); lfo.start(a); lfo.stop(e + 0.06); }   // the squeaky rattle of an auto's bulb horn
          else o.frequency.setValueAtTime(f, a);
          const pk = (kind === 'bus' || kind === 'truck' ? 0.05 : 0.06) / Math.sqrt(H[0].length);
          g.gain.setValueAtTime(0.0001, a); g.gain.linearRampToValueAtTime(pk, a + H[3]); g.gain.setValueAtTime(pk, e); g.gain.exponentialRampToValueAtTime(0.0001, e + 0.05);
          o.connect(g); g.connect(head); o.start(a); o.stop(e + 0.08);
        }
      }
    }
    const HK = { log: [], gT: -9, pT: -9, q: [], last: null, lastT: -9, green: 0, slow: 0, n: 0 };
    function hornKind(o){
      if (!o) return 'car'; if (o.isBus) return 'bus'; if (o.kind === 'bike') return 'bike'; if (o.kind === 'truck') return 'truck';
      const sp = o.spec || OV_TYPES[o.ty]; if (!sp) return 'car'; if (sp.auto) return 'auto'; if (sp.id === 'suv') return 'suv'; if (sp.id === 'compact') return 'small'; return 'car';
    }
    const cool = o => !(o.ajHT > game.time) && !(o.slHC > 0);
    const setCool = (o, s) => { o.ajHT = game.time + s; if (o.mesh) o.slHC = Math.max(o.slHC || 0, s); };
    function honk(o, why, pat, force){
      if (!o || (!force && game.time - HK.gT < 0.4)) return false; HK.gT = game.time;
      const kind = hornKind(o); hornPlay(kind, o.x, o.z, pat || 'short', o.ajP || (o.ajP = 0.93 + Math.random() * 0.14));
      if (why !== 'back' && why !== 'pass'){ HK.last = o; HK.lastT = game.time; }
      const f = focus(); HK.n++;
      HK.log.push({ t: +game.time.toFixed(2), kind, why, pat: pat || 'short', d: f ? Math.round(Math.hypot(o.x - f.x, o.z - f.z)) : -1 }); if (HK.log.length > 40) HK.log.shift();
      gameEvent('aiHonk', { kind, why, x: o.x, z: o.z });
      return true;
    }
    // traffic honking at a blocked road (group B) uses the horn of that car, placed where it is; less of it in a queue at a red light
    
      wrap('slHorn', _h => function(x, z, auto, mine){
        if (mine || !C.on) return _h.apply(this, arguments);
        const t = game.traffic.find(t => t.x === x && t.z === z); if (!t) return _h.apply(this, arguments);
        if (game.time - (t.qT === undefined ? -9 : t.qT) < 1.5 && Math.random() < 0.75) return;
        honk(t, 'block', Math.random() < 0.5 ? 'double' : 'short');
      });

    // the player's road: which lane, which way, how far from the centre line (q)
    function myRoad(){
      if (!game.player || game.onFoot || game.inPlane || Math.abs(game.player.x) > 478 || Math.abs(game.player.z) > 478) return null;
      const v = Math.hypot(game.player.vx, game.player.vz), h = v > 1 ? Math.atan2(game.player.vx, game.player.vz) : game.player.h;
      const alongX = Math.abs(Math.sin(h)) > Math.abs(Math.cos(h)), axis = alongX ? 'x' : 'z', dir = (alongX ? Math.sign(Math.sin(h)) : Math.sign(Math.cos(h))) || 1;
      const c = nearestRoad(alongX ? game.player.z : game.player.x), p = alongX ? game.player.z : game.player.x; if (Math.abs(p - c) > 9) return null;
      return { axis, dir, c, s: alongX ? game.player.x : game.player.z, q: (p - c) * kerbSide(axis, dir), v };
    }
    // the nearest vehicle behind you in your lane, going your way
    function behindMe(M, r){
      const ax = M.axis === 'z', side = kerbSide(M.axis, M.dir), s0 = M.s - M.dir * r, lo = Math.min(s0, M.s), hi = Math.max(s0, M.s);
      let best = null, bd = 1e9;
      const look = o => {
        if (o === game.player || o.speed === undefined && !o.ajAg) return;
        const v = o.ajAg || o, al = ((ax ? o.z : o.x) - M.s) * M.dir, q = ((ax ? o.x : o.z) - M.c) * side;
        if (al > -2 || al < -r || Math.abs(q - M.q) > 2.4) return;
        if (Math.cos(v.h - (ax ? (M.dir > 0 ? 0 : Math.PI) : (M.dir > 0 ? Math.PI / 2 : -Math.PI / 2))) < 0.6) return;
        if (-al < bd){ bd = -al; best = v; }
      };
      if (ax) CROWD.each(M.c - 9, lo, M.c + 9, hi, look); else CROWD.each(lo, M.c - 9, hi, M.c + 9, look);
      for (const B of ABX.buses) if (B.on) look(B);
      return best;
    }
    const speedOf = o => o.speed !== undefined ? o.speed : Math.hypot(o.vx || 0, o.vz || 0);
    const baseOf = o => o.baseSpeed || o.base || 12;
    function honkStep(dt, f){
      for (let i = HK.q.length - 1; i >= 0; i--){ const Q = HK.q[i]; if (game.time >= Q.at){ HK.q.splice(i, 1); honk(Q.o, Q.why, Q.pat, true); } }
      const M = myRoad();
      if (M){
        // sitting at a green light: whoever is behind you honks, louder the longer you wait
        const R = nextR(M.s, M.dir), aj = (R - M.s) * M.dir, S = Math.abs(R) <= 480 ? (M.axis === 'z' ? SIG.at(M.c, R) : SIG.at(R, M.c)) : null, L = S ? SIG.light(S, M.axis) : -1;
        if (L === 0 && aj > 10 && aj < 34 && M.v < 1.2) HK.green += dt; else HK.green = 0;
        if (HK.green > 1.4){ const o = behindMe(M, 16); if (o && speedOf(o) < 1.5 && cool(o)){ honk(o, 'green', HK.green > 4.5 ? 'angry' : HK.green > 2.8 ? 'long' : 'short'); setCool(o, 1.5); } }
        // dawdling in the fast lane (next to the centre line) with someone quicker stuck behind you
        if (M.v > 0.8 && M.v < 6.5 && M.q > 0 && M.q < 3.7 && !(L > 0 && aj < 60)){
          const o = behindMe(M, 18);
          if (o && baseOf(o) > M.v + 4){ HK.slow += dt; if (HK.slow > 2.2 && cool(o)){ honk(o, 'slow', HK.slow > 6 ? 'double' : 'short'); setCool(o, 3.5); } }
          else HK.slow = Math.max(0, HK.slow - dt);
        } else HK.slow = 0;
      } else HK.green = HK.slow = 0;
      // cutting in front of a car: it brakes and leans on the horn
      if (game.player && !game.onFoot && !game.inPlane) for (const t of game.traffic){
        if (t.hit > 0 || t.axis === undefined || Math.abs(t.x - game.player.x) + Math.abs(t.z - game.player.z) > 40){ t.ajAh = false; t.ajLat = undefined; continue; }
        const fx = Math.sin(t.h), fz = Math.cos(t.h), dx = game.player.x - t.x, dz = game.player.z - t.z, al = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx), ahead = al > 2 && al < 16 && lat < 2.4;
        if (ahead && !t.ajAh){ t.ajAhT = game.time; t.ajAhA = al; t.ajAhL = t.ajLat; }
        t.ajAh = ahead; t.ajLat = lat;
        if (ahead && game.time - t.ajAhT < 1 && t.ajAhA < 11 && t.ajAhL !== undefined && t.ajAhL > 2.4 && t.speed > 5 && game.player.vx * fx + game.player.vz * fz < t.speed - 1 && cool(t)){
          honk(t, 'cut', Math.random() < .5 ? 'long' : 'double'); setCool(t, 4); t.speed *= 0.8; t.ajAhT = -9;
        }
      }
    }
    // your horn: the driver in front moves over or honks back; whoever just honked at you honks back
    function playerHonked(){
      if (!C.on || !game.player || game.onFoot || game.inPlane || game.time - HK.pT < 0.4) return; HK.pT = game.time;
      const fx = Math.sin(game.player.h), fz = Math.cos(game.player.h);
      let tgt = null, why = 'front';
      if (HK.last && game.time - HK.lastT < 6 && Math.hypot(HK.last.x - game.player.x, HK.last.z - game.player.z) < 45){ tgt = HK.last; why = 'back'; }
      else {
        let bd = 1e9;
        const look = o => { if (o === game.player || o.abBlk || (o.speed === undefined && !o.ajAg) || game.police.includes(o)) return; const v = o.ajAg || o; const dx = v.x - game.player.x, dz = v.z - game.player.z, al = dx * fx + dz * fz, lat = Math.abs(dx * fz - dz * fx); if (al > 2 && al < 32 && lat < al * 0.45 + 1.5 && al < bd){ bd = al; tgt = v; } };
        CROWD.each(game.player.x - 34, game.player.z - 34, game.player.x + 34, game.player.z + 34, look);
        for (const B of ABX.buses) if (B.on) look(B);
      }
      if (!tgt) return;
      let react;
      const same = Math.cos(tgt.h - game.player.h) > 0.5, r = Math.random();
      if (why === 'back' || tgt.isBus || tgt.kind === 'truck' || !same){ react = 'honk back'; HK.q.push({ at: game.time + rnd(0.25, 0.6), o: tgt, why: 'back', pat: why === 'back' && r < 0.6 ? 'angry' : 'double' }); }
      else if (tgt.kind === 'bike'){ if (r < 0.65 && tgt.st === 'ride'){ tgt.qGoal = 7.4; tgt.qT = 2.5; react = 'move over'; } else { react = 'honk back'; HK.q.push({ at: game.time + rnd(0.2, 0.5), o: tgt, why: 'back', pat: 'toot' }); } }
      else if (r < 0.62 && !tgt.turn && !tgt.ov && tgt.axis !== undefined && !(tgt.hit > 0)){ tgt.ov = { pull: true, off: (Math.sign(tgt.lane - tgt.c) || 1) * 2.4, ph: 0, T: -1.4 }; react = 'move over'; }
      else { react = 'honk back'; HK.q.push({ at: game.time + rnd(0.25, 0.6), o: tgt, why: 'back', pat: r < 0.85 ? 'short' : 'double' }); }
      HK.log.push({ t: +game.time.toFixed(2), kind: 'you', why: react, to: hornKind(tgt) }); if (HK.log.length > 40) HK.log.shift();
      gameEvent('honkBack', { react, kind: hornKind(tgt) });
    }
    addEventListener('keydown', e => { if (e.repeat || game.rebinding || game.state !== 'play' || (e.target && e.target.id === 'adminIn')) return; if (keyCode(e.code) === 'KeyH') playerHonked(); });
    onHook('event', type => { if (type === 'horn') playerHonked(); });   // the touch horn button

    // ---------------------------------------------------------------- two-wheelers and night lorries: the looks ----------------------------------------------------------------
    const U = { uGlow: { value: 0.3 } };
    const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
    MAT.onBeforeCompile = sh => {
      sh.uniforms.uGlow = U.uGlow;
      sh.vertexShader = 'attribute float aKind;\nattribute vec3 aShirt;\nattribute vec3 aHelm;\nuniform float uGlow;\nvarying vec3 vGlow;\n' + sh.vertexShader.replace('#include <color_vertex>',
        'vColor = vec4(color, 1.0);\n#ifdef USE_INSTANCING_COLOR\nif (aKind > 0.5 && aKind < 1.5) vColor.rgb *= instanceColor;\n#endif\nif (aKind > 2.5 && aKind < 3.5) vColor.rgb *= aHelm;\nif (aKind > 3.5) vColor.rgb *= aShirt;\nvGlow = vec3(0.0);\nif (aKind > 1.5 && aKind < 2.5){ vGlow = color * uGlow; vColor.rgb = vec3(0.0); }');
      sh.fragmentShader = 'varying vec3 vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow;');
    };
    MAT.customProgramCacheKey = () => 'ajTW';
    const PAINT = 1, GLOW = 2, HELM = 3, SHIRT = 4, WHITE = 0xffffff, TYRE = 0x18181c, DARK = 0x26262c, STEEL = 0xa8aab0;
    const _m = new THREE.Matrix4(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _x = new THREE.Vector3(1, 0, 0);
    function part(L, geo, x, y, z, col, kind, rx, ry, rz){ if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); if (rz) geo.rotateZ(rz); geo.translate(x, y, z); L.push({ g: geo.index ? geo.toNonIndexed() : geo, col, kind: kind || 0 }); }
    const box = (L, w, h, d, x, y, z, col, kind, rx, ry) => part(L, new THREE.BoxGeometry(w, h, d), x, y, z, col, kind, rx, ry);
    const ball = (L, r, x, y, z, col, kind, sx, sy, sz) => { const g = new THREE.SphereGeometry(r, 8, 6); if (sx) g.scale(sx, sy, sz); part(L, g, x, y, z, col, kind); };
    function rod(L, a, b, w, col, kind){
      _a.set(a[0], a[1], a[2]); _b.set(b[0], b[1], b[2]); const len = _a.distanceTo(_b), g = new THREE.BoxGeometry(w, w, len);
      _m.identity(); _m.lookAt(_a, _b, Math.abs(_b.y - _a.y) > 0.95 * len ? _x : _up); g.applyMatrix4(_m); g.translate((_a.x + _b.x) / 2, (_a.y + _b.y) / 2, (_a.z + _b.z) / 2);
      L.push({ g: g.toNonIndexed(), col, kind: kind || 0 });
    }
    const wheel = (L, r, w, z) => { part(L, new THREE.CylinderGeometry(r, r, w, 12), 0, r, z, TYRE, 0, 0, 0, Math.PI / 2); part(L, new THREE.CylinderGeometry(r * 0.45, r * 0.45, w + 0.02, 8), 0, r, z, STEEL, 0, 0, 0, Math.PI / 2); };
    // a scooter (step-through, front apron, round tail) and a motorbike (tank, engine, chrome exhaust): invented shapes
    function scooter(L){
      wheel(L, 0.25, 0.11, -0.62); wheel(L, 0.25, 0.11, 0.62);
      box(L, 0.34, 0.07, 0.6, 0, 0.3, 0.06, DARK); box(L, 0.4, 0.36, 0.78, 0, 0.52, -0.4, WHITE, PAINT); ball(L, 0.22, 0, 0.5, -0.66, WHITE, PAINT, 0.95, 0.8, 1.1);
      box(L, 0.3, 0.09, 0.62, 0, 0.74, -0.34, 0x1c1a1e); box(L, 0.44, 0.64, 0.1, 0, 0.64, 0.42, WHITE, PAINT, -0.16); box(L, 0.16, 0.06, 0.42, 0, 0.52, 0.62, WHITE, PAINT);
      box(L, 0.07, 0.5, 0.07, 0, 0.84, 0.52, DARK, 0, -0.25); box(L, 0.5, 0.1, 0.17, 0, 1.08, 0.53, WHITE, PAINT); box(L, 0.72, 0.04, 0.04, 0, 1.09, 0.49, DARK);
      for (const sx of [-1, 1]){ box(L, 0.02, 0.2, 0.02, sx * 0.26, 1.18, 0.5, DARK); box(L, 0.08, 0.05, 0.02, sx * 0.27, 1.29, 0.5, 0x8898a8); }
      box(L, 0.17, 0.1, 0.04, 0, 1.03, 0.625, 0xfff4d8, GLOW); box(L, 0.2, 0.06, 0.04, 0, 0.64, -0.8, 0xff2a20, GLOW); box(L, 0.18, 0.11, 0.02, 0, 0.47, -0.81, 0xf2f0e8);
    }
    function motorbike(L){
      wheel(L, 0.3, 0.1, -0.68); wheel(L, 0.3, 0.1, 0.68);
      box(L, 0.26, 0.3, 0.44, 0, 0.5, 0.02, 0x3a3a40); ball(L, 0.22, 0, 0.92, 0.16, WHITE, PAINT, 0.8, 0.55, 1.15); box(L, 0.28, 0.09, 0.62, 0, 0.88, -0.34, 0x1c1a1e);
      box(L, 0.22, 0.14, 0.36, 0, 0.9, -0.66, WHITE, PAINT); box(L, 0.14, 0.04, 0.36, 0, 0.64, 0.7, WHITE, PAINT); box(L, 0.12, 0.04, 0.3, 0, 0.66, -0.78, DARK);
      for (const sx of [-1, 1]) rod(L, [sx * 0.1, 0.32, 0.66], [sx * 0.1, 1.0, 0.46], 0.04, STEEL);
      rod(L, [0, 0.62, -0.5], [0, 0.98, 0.42], 0.06, DARK);
      part(L, new THREE.CylinderGeometry(0.05, 0.05, 0.74, 8), 0.18, 0.42, -0.32, STEEL, 0, Math.PI / 2 - 0.12);
      box(L, 0.7, 0.04, 0.04, 0, 1.1, 0.48, DARK); part(L, new THREE.CylinderGeometry(0.1, 0.1, 0.08, 10), 0, 1.0, 0.66, DARK, 0, Math.PI / 2);
      part(L, new THREE.CylinderGeometry(0.085, 0.085, 0.03, 10), 0, 1.0, 0.71, 0xfff4d8, GLOW, Math.PI / 2); box(L, 0.14, 0.06, 0.04, 0, 0.94, -0.85, 0xff2a20, GLOW);
      for (const sx of [-1, 1]) box(L, 0.08, 0.05, 0.02, sx * 0.3, 1.27, 0.46, 0x8898a8);
    }
    const SKINS = [0x8d5a3b, 0x6e4128, 0xa86f48, 0x5a3620];
    // a rider sitting astride: helmet (tinted per rider, with a stripe and a dark visor), shirt (tinted), hands on the grips
    function rider(L, ys, zs, foot, hand, skin, pants){
      box(L, 0.34, 0.16, 0.3, 0, ys + 0.08, zs, pants);
      for (const sx of [-1, 1]){
        rod(L, [sx * 0.1, ys + 0.1, zs], [sx * 0.13, ys + 0.13, zs + 0.38], 0.14, pants); rod(L, [sx * 0.13, ys + 0.11, zs + 0.38], [sx * 0.14, foot[0] + 0.07, foot[1]], 0.11, pants);
        box(L, 0.1, 0.07, 0.22, sx * 0.14, foot[0] + 0.035, foot[1] + 0.06, 0x1a1a1e);
        rod(L, [sx * 0.2, ys + 0.6, zs + 0.02], [sx * 0.25, ys + 0.4, zs + 0.27], 0.09, WHITE, SHIRT); rod(L, [sx * 0.25, ys + 0.4, zs + 0.27], [sx * 0.31, hand[0], hand[1]], 0.075, skin);
      }
      box(L, 0.36, 0.52, 0.22, 0, ys + 0.4, zs + 0.02, WHITE, SHIRT, 0.2);
      part(L, new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), 0, ys + 0.7, zs + 0.06, skin);
      ball(L, 0.145, 0, ys + 0.83, zs + 0.06, WHITE, HELM, 1, 1.02, 1.08); box(L, 0.21, 0.09, 0.05, 0, ys + 0.81, zs + 0.2, 0x101418);
      box(L, 0.04, 0.02, 0.3, 0, ys + 0.975, zs + 0.05, 0xf4f2ea); box(L, 0.1, 0.05, 0.05, 0, ys + 0.71, zs + 0.17, skin);
    }
    // pillion: astride on a motorbike, side-saddle in a saree on a scooter (legs to the left)
    function pillion(L, ys, zs, side, skin, top, bottom, helm){
      if (!side){
        box(L, 0.32, 0.14, 0.28, 0, ys + 0.07, zs, bottom);
        for (const sx of [-1, 1]){ rod(L, [sx * 0.11, ys + 0.08, zs], [sx * 0.17, ys - 0.02, zs + 0.3], 0.13, bottom); rod(L, [sx * 0.17, ys - 0.02, zs + 0.3], [sx * 0.2, 0.42, zs + 0.34], 0.1, bottom);
          rod(L, [sx * 0.19, ys + 0.56, zs], [sx * 0.2, ys + 0.24, zs + 0.3], 0.08, top); }
        box(L, 0.34, 0.48, 0.2, 0, ys + 0.38, zs, top, 0, 0.12);
      } else {
        box(L, 0.3, 0.14, 0.3, 0.05, ys + 0.07, zs, bottom);
        part(L, new THREE.CylinderGeometry(0.17, 0.24, 0.55, 10), 0.36, ys - 0.2, zs, bottom);
        box(L, 0.24, 0.46, 0.32, 0.06, ys + 0.37, zs, top, 0, 0, 0); for (const sz of [-1, 1]) rod(L, [0.06, ys + 0.56, zs + sz * 0.17], [0.16, ys + 0.24, zs + sz * 0.2], 0.075, skin);
        box(L, 0.05, 0.5, 0.22, 0.2, ys + 0.38, zs - 0.02, 0xffd166, 0, 0, 0);   // the saree's border over the shoulder
      }
      part(L, new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), side ? 0.06 : 0, ys + 0.67, zs, skin);
      ball(L, 0.14, side ? 0.06 : 0, ys + 0.8, zs, helm, 0, 1, 1.02, 1.06); box(L, side ? 0.05 : 0.2, 0.08, side ? 0.2 : 0.05, side ? 0.19 : 0, ys + 0.78, side ? zs : zs + 0.13, 0x101418);
    }
    function cylinder(L, ys, zs){ part(L, new THREE.CylinderGeometry(0.155, 0.155, 0.64, 12), 0, ys + 0.17, zs, 0xb81e2a, 0, 0, 0, Math.PI / 2); part(L, new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8), 0.36, ys + 0.17, zs, 0xc8a040, 0, 0, 0, Math.PI / 2); box(L, 0.04, 0.34, 0.06, -0.1, ys + 0.15, zs, 0x1a1a1e); }
    function flowers(L, ys, zs){
      box(L, 0.5, 0.26, 0.44, 0, ys + 0.15, zs, 0xa0763a);
      const C3 = [0xff8a1a, 0xffc21a, 0xff6a10, 0xfbf6ee];
      for (let i = 0; i < 12; i++){ const a = i / 12 * TAU, r = i % 3 ? 0.16 : 0.05; ball(L, 0.075, Math.cos(a) * r, ys + 0.33 + (i % 2) * 0.04, zs + Math.sin(a) * r * 0.9, C3[i % 4]); }
      for (let i = 0; i < 6; i++) ball(L, 0.04, -0.26, ys + 0.24 - i * 0.05, zs - 0.15 + i * 0.06, 0xfbf6ee);   // a jasmine string hanging over the side
    }
    // standing up (after a tumble): legs, shirt, arms, helmet
    function standing(L, skin, pants){
      for (const sx of [-1, 1]){ rod(L, [sx * 0.1, 0.95, 0], [sx * 0.11, 0.06, 0.02], 0.13, pants); box(L, 0.1, 0.07, 0.22, sx * 0.11, 0.035, 0.06, 0x1a1a1e);
        rod(L, [sx * 0.21, 1.42, 0], [sx * 0.27, 0.95, 0.04], 0.085, WHITE, SHIRT); ball(L, 0.045, sx * 0.27, 0.92, 0.04, skin); }
      box(L, 0.36, 0.56, 0.22, 0, 1.2, 0, WHITE, SHIRT);
      part(L, new THREE.CylinderGeometry(0.05, 0.05, 0.1, 6), 0, 1.52, 0.02, skin);
      ball(L, 0.145, 0, 1.64, 0.02, WHITE, HELM, 1, 1.02, 1.08); box(L, 0.21, 0.09, 0.05, 0, 1.62, 0.16, 0x101418); box(L, 0.04, 0.02, 0.3, 0, 1.785, 0.01, 0xf4f2ea);
    }
    // a Chennai lorry for the night: painted cab with a decorated visor, wooden body, tarpaulin over the load (tinted)
    function lorry(L){
      box(L, 1.9, 0.3, 7.6, 0, 0.78, 0, TYRE);
      for (const [x, z] of [[-1, 2.65], [1, 2.65], [-1, -1.7], [1, -1.7], [-1, -2.85], [1, -2.85]]) part(L, new THREE.CylinderGeometry(0.5, 0.5, 0.34, 12), x * 0.98, 0.5, z, TYRE, 0, 0, 0, Math.PI / 2);
      box(L, 2.3, 1.55, 1.9, 0, 1.75, 2.85, WHITE, PAINT); box(L, 2.4, 0.32, 0.55, 0, 2.62, 3.62, 0xd81b40); box(L, 2.42, 0.08, 0.6, 0, 2.8, 3.6, 0xffd23a);
      box(L, 2.0, 0.7, 0.05, 0, 2.05, 3.81, 0x142028, 0, 0.06); for (const sx of [-1, 1]) box(L, 0.05, 0.5, 0.7, sx * 1.16, 2.1, 3.05, 0x142028);
      box(L, 2.3, 0.34, 0.16, 0, 0.98, 3.86, 0xc8c8c8); box(L, 2.0, 0.42, 0.05, 0, 1.38, 3.8, 0x3a3a40);
      for (const sx of [-1, 1]){ box(L, 0.34, 0.22, 0.06, sx * 0.8, 1.16, 3.88, 0xfff4d8, GLOW); box(L, 0.24, 0.15, 0.05, sx * 0.95, 1.0, -3.66, 0xff2a20, GLOW);
        box(L, 0.1, 0.1, 0.1, sx * 1.15, 2.78, 1.8, 0xffa020, GLOW); box(L, 0.1, 0.1, 0.1, sx * 1.15, 2.78, -3.55, 0xffa020, GLOW); box(L, 0.02, 0.18, 5.4, sx * 1.205, 1.36, -0.9, 0xffd23a); }
      box(L, 2.4, 0.15, 5.4, 0, 1.06, -0.9, 0x8a5a30);
      for (const sx of [-1, 1]) box(L, 0.08, 1.1, 5.4, sx * 1.16, 1.68, -0.9, 0x9a6a3a);
      box(L, 2.4, 1.1, 0.08, 0, 1.68, -3.6, 0x9a6a3a); box(L, 2.4, 1.7, 0.1, 0, 1.95, 1.85, 0x9a6a3a);
      box(L, 2.36, 0.55, 5.3, 0, 2.48, -0.9, WHITE, SHIRT);
    }
    function build(L, cap){
      let n = 0; for (const p of L) n += p.g.attributes.position.count;
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), kind = new Float32Array(n), c3 = new THREE.Color(); let o = 0;
      for (const p of L){ const g = p.g, m = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); c3.setHex(p.col);
        for (let i = 0; i < m; i++){ col[(o + i) * 3] = c3.r; col[(o + i) * 3 + 1] = c3.g; col[(o + i) * 3 + 2] = c3.b; kind[o + i] = p.kind; } o += m; g.dispose(); }
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
      for (const nm of ['aShirt', 'aHelm']){ const A = new THREE.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); A.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(nm, A); }
      geo.computeBoundingSphere();
      const im = new THREE.InstancedMesh(geo, MAT, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.instanceColor.setUsage(THREE.DynamicDrawUsage);
      im.count = 0; im.visible = false; im.frustumCulled = false; im.receiveShadow = true; im.userData.crowd = true; scene.add(im); return im;
    }
    const NB = HQ ? 56 : isTouch ? 18 : 30, NT = HQ ? 6 : 3;
    // looks: [bike 0 scooter / 1 motorbike, load 0 none / 1 pillion / 2 gas cylinder / 3 flowers, how common]
    const LOOKS = [[0, 0, 0.32], [0, 1, 0.13], [0, 3, 0.06], [1, 0, 0.3], [1, 1, 0.11], [1, 2, 0.08]];
    const SEAT = [[0.79, -0.28, [0.34, 0.14], [1.09, 0.47]], [0.91, -0.3, [0.4, 0.06], [1.1, 0.47]]];
    const VAR = LOOKS.map(([b, ld], i) => {
      const L = []; b ? motorbike(L) : scooter(L);
      const [ys, zs, foot, hand] = SEAT[b], skin = SKINS[i % 4];
      rider(L, ys, zs, foot, hand, skin, i % 2 ? 0x2a2e3e : 0x3a3530);
      if (ld === 1) pillion(L, ys + 0.04, zs - 0.5, !b, SKINS[(i + 1) % 4], b ? 0x2e8b57 : 0xd81b60, b ? 0x24263a : 0xd81b60, b ? 0xf0f0f0 : 0xb0d8f0);
      if (ld === 2) cylinder(L, ys, zs - 0.52); if (ld === 3) flowers(L, ys, zs - 0.56);
      return build(L, NB);
    });
    const BARE = [0, 1].map(b => { const L = []; b ? motorbike(L) : scooter(L); return build(L, 10); });
    const STAND = (() => { const L = []; standing(L, SKINS[0], 0x2a2e3e); return build(L, 20); })();
    const TRUCK = (() => { const L = []; lorry(L); return build(L, NT); })();
    const blobIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.55 }), NB + NT + 4);
    blobIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); blobIM.count = 0; blobIM.visible = false; blobIM.frustumCulled = false; blobIM.userData.crowd = true; scene.add(blobIM);
    const ALL = [...VAR, ...BARE, STAND, TRUCK, blobIM];

    // ---------------------------------------------------------------- the riders and lorries: lane agents ----------------------------------------------------------------
    const PAINTS = [0xd81b20, 0x1f5fd0, 0x1a1a22, 0xf2f0ea, 0x8a8a90, 0x2e8b57, 0xff8a1a, 0x6a2a8a, 0x30b0c0, 0xc8a040];
    const SHIRTS = [0xf4f2ea, 0x3a6ad0, 0x2a8a5a, 0xd84a3a, 0xf0c040, 0x9a6ad0, 0x6ac0d8, 0x2a2a34, 0xe87aa8, 0xbfa070];
    const HELMS = [0xd81b20, 0x1a1a22, 0xf2f0ea, 0xffd23a, 0x1f5fd0, 0x30c070, 0xff7a10, 0xc0c4cc];
    const CABS = [0xff8a1a, 0xffd23a, 0x1f6fd0, 0x1f8a4a, 0xd81b40], TARPS = [0x2a5fb0, 0x3a7a40, 0xd8d4c8, 0xe0b020, 0x8a2a2a];
    const QS = [1.5, 2.7, 4.5, 6.2, 7.4];   // where a bike can ride: by the centre line, between, in the car lane, between, by the kerb
    const AG = [];
    const mkBlk = (a, w, l) => ({ x: 0, z: 0, h: 0, speed: 0, qT: -99, ajAg: a, spec: { size: [w, 1.2, l] } });
    for (let i = 0; i < NB; i++){ const a = { kind: 'bike', on: false, st: 'ride', v: 0, q: 4.5, qGoal: 4.5, qv: 0, qT: 0, speed: 0, base: 13, x: 0, z: 0, h: 0, vx: 0, vz: 0, roll: 0, s: 0, c: 0, axis: 'z', dir: 1, turn: null, lastR: null, stuck: 0, hw: 0.4, hl: 0.95, blk: [] };
      a.blk.push(mkBlk(a, 0.8, 1.9)); AG.push(a); }
    for (let i = 0; i < NT; i++){ const a = { kind: 'truck', on: false, st: 'ride', v: 0, q: 4.5, qGoal: 4.5, qv: 0, qT: 0, speed: 0, base: 11, x: 0, z: 0, h: 0, vx: 0, vz: 0, roll: 0, s: 0, c: 0, axis: 'z', dir: 1, turn: null, lastR: null, stuck: 0, hw: 1.2, hl: 4.0, blk: [] };
      for (let k = 0; k < 3; k++) a.blk.push(mkBlk(a, 2.4, 2.7)); AG.push(a); }
    const isBike = a => a.kind === 'bike';
    function lookOf(){ let r = Math.random(), i = 0; for (; i < LOOKS.length - 1; i++){ r -= LOOKS[i][2]; if (r < 0) break; } return i; }
    function agPlace(a, f, rMin, rMax, hidden){
      const A = { x: clamp(f.x, -470, 470), z: clamp(f.z, -470, 470) }, bike = isBike(a), q = bike ? pick(QS) + rnd(-0.2, 0.2) : 4.5;
      const near = AG.filter(o => o.on && o !== a);
      if (!spotOnRoad(a, A, rMin, rMax, hidden, bike ? Math.max(0.25, mainP()) : 0, q, near)){ a.on = false; return; }
      Object.assign(a, { on: true, st: 'ride', q, qGoal: q, qv: 0, qT: rnd(0, 0.4), turn: null, lastR: null, stuck: 0, roll: 0, fallT: 0, hc: 0, blockT: 0 });
      if (bike){ a.v = lookOf(); const mo = LOOKS[a.v][0]; a.base = (mo ? rnd(13, 19) : rnd(11, 15.5)) * (LOOKS[a.v][1] === 2 ? 0.8 : 1);
        a.paint = pick(PAINTS); a.shirt = pick(SHIRTS); a.helm = pick(HELMS); }
      else { a.base = rnd(10, 13); a.paint = pick(CABS); a.shirt = pick(TARPS); a.helm = WHITE; }
      a.speed = a.base * 0.7; agSync(a, 0.016, true);
    }
    // what is in the way on my side of the road (cars, buses, you, other riders): packed as [along, q, half width, half length, speed]
    const OA = new Float32Array(96 * 5); let nO = 0, blkP = false;
    function gather(a){
      nO = 0; blkP = false;
      const ax = a.axis === 'z', side = kerbSide(a.axis, a.dir), s0 = a.s - a.dir * 7, s1 = a.s + a.dir * 38, lo = Math.min(s0, s1), hi = Math.max(s0, s1);
      const add = (x, z, w, l, v, me) => { if (nO >= 96) return; const al = ((ax ? z : x) - a.s) * a.dir, q = ((ax ? x : z) - a.c) * side; if (al < -7 || al > 38 || q < -1.4 || q > 10) return;
        const k = nO++ * 5; OA[k] = al; OA[k + 1] = q; OA[k + 2] = w; OA[k + 3] = l; OA[k + 4] = me ? -1 - v : v; };
      const cb = o => { if (o.ajAg || o.abBus) return; const [w, l] = ovHalf(o, a.axis); add(o.x, o.z, o === game.player ? Math.max(w, 1.05) : w, l, speedOf(o), o === game.player); };
      if (ax) CROWD.each(a.c - 11, lo, a.c + 11, hi, cb); else CROWD.each(lo, a.c - 11, hi, a.c + 11, cb);
      for (const B of ABX.buses) if (B.on && Math.abs(B.x - a.x) + Math.abs(B.z - a.z) < 60){ const [w, l] = ovHalf(B, a.axis); add(B.x, B.z, w, l, B.speed); }
      for (const o of AG) if (o !== a && o.on && Math.abs(o.x - a.x) + Math.abs(o.z - a.z) < 50){ const down = o.st !== 'ride'; add(o.x, o.z, down ? 0.95 : o.hw, down ? 1.2 : o.hl, down ? 0 : o.speed); }
      if (game.onFoot) add(game.ped.x, game.ped.z, 0.45, 0.45, 0);
    }
    function roomAt(a, q){
      let r = 40; blkP = false;
      for (let i = 0; i < nO; i++){ const k = i * 5, al = OA[k], w = OA[k + 2], l = OA[k + 3]; if (Math.abs(OA[k + 1] - q) >= w + a.hw + 0.15) continue;
        const d = al - l - a.hl; if (al < 0 && d < -0.3) continue; if (d < r){ r = Math.max(0, d); blkP = OA[k + 4] < 0; } }
      return r;
    }
    function pathClear(a, q0, q1){
      const a0 = Math.min(q0, q1), a1 = Math.max(q0, q1);
      for (let i = 0; i < nO; i++){ const k = i * 5, al = OA[k], w = OA[k + 2] + a.hw + 0.1, l = OA[k + 3] + a.hl + 1.6; if (al < -l || al > l) continue; if (OA[k + 1] + w > a0 && OA[k + 1] - w < a1) return false; }
      return true;
    }
    function squeezing(a){   // stopped cars right beside me: ride slowly through the gap
      for (let i = 0; i < nO; i++){ const k = i * 5, al = OA[k], l = OA[k + 3] + a.hl + 1; if (al < -l || al > l + 2) continue; if (Math.abs(OA[k + 1] - a.q) < OA[k + 2] + a.hw + 0.9 && Math.abs(OA[k + 4]) < 2.5) return true; }
      return false;
    }
    function junctionBusy(a, R){
      const jx = a.axis === 'z' ? a.c : R, jz = a.axis === 'z' ? R : a.c; let busy = false;
      CROWD.each(jx - 10, jz - 10, jx + 10, jz + 10, o => { if (busy || o.abBlk) return; const v = speedOf(o); if (v < 1.5 || Math.abs(o.x - jx) > 9.5 || Math.abs(o.z - jz) > 9.5) return;
        const h = o.ajAg ? o.ajAg.h : o.h || 0, along = a.axis === 'z' ? Math.abs(Math.cos(h)) > 0.7 : Math.abs(Math.sin(h)) > 0.7; if (!along) busy = true; });
      return busy;
    }
    function agPlanTurn(a, R){
      const opts = []; if (Math.abs(R + a.dir * 80) <= 480) opts.push(0, 0, 0);
      for (const nd of [-1, 1]) if (!(Math.abs(a.c) >= 480 && Math.sign(a.c) === nd)) opts.push(nd);
      const pk = pick(opts); if (!pk) return;
      const nAxis = a.axis === 'z' ? 'x' : 'z', nQ = isBike(a) ? pick([2.7, 4.5, 6.2]) : 4.5, nP = R + kerbSide(nAxis, pk) * nQ, myP = a.c + kerbSide(a.axis, a.dir) * a.q, k = Math.abs(nP - a.s);
      const corner = a.axis === 'z' ? [myP, nP] : [nP, myP], endS = myP + pk * k, end = a.axis === 'z' ? [endS, nP] : [nP, endS];
      a.turn = { p: [a.x, a.z, corner[0], corner[1], end[0], end[1]], u: 0, len: Math.max(4, k * 1.6), next: { axis: nAxis, c: R, dir: pk, s: endS, q: nQ, qGoal: nQ } };
    }
    function agStep(a, dt, f){
      const bike = isBike(a);
      let target = a.base * (bike ? lerp(1, 0.8, C.rush) * lerp(1, 1.12, C.night) : spdK(a));
      gather(a);
      if (a.turn){
        // round the corner: slow, and stop for anything right in front
        target = Math.min(target, bike ? 7 : 5);
        const fx = Math.sin(a.h), fz = Math.cos(a.h); let gap = 1e9;
        CROWD.each(a.x - 9, a.z - 9, a.x + 9, a.z + 9, o => { if (o.ajAg === a) return; const dx = o.x - a.x, dz = o.z - a.z, al = dx * fx + dz * fz; if (al > 0.3 && al < 9 && Math.abs(dx * fz - dz * fx) < (bike ? 1.2 : 2.2)) gap = Math.min(gap, al); });
        if (gap < 9) target = Math.min(target, Math.max(0, gap - (bike ? 2.2 : 5)) * 1.5);
        a.speed += (target - a.speed) * Math.min(1, dt * (target < a.speed ? 5 : 1.5));
        const T = a.turn; T.u += a.speed * dt / T.len;
        if (T.u >= 1){ Object.assign(a, T.next); a.turn = null; a.lastR = null; a.qv = 0; }
        agSync(a, dt); return;
      }
      // weave: pick the line with the most room ahead (between the cars, by the kerb, by the centre line)
      if (bike && (a.qT -= dt) <= 0){
        a.qT = rnd(0.25, 0.5);
        let best = a.qGoal, bs = roomAt(a, a.qGoal) + 2.5;
        for (const q of QS){ if (Math.abs(q - a.qGoal) < 0.3) continue; const sc = roomAt(a, q) - Math.abs(q - a.q) * 0.7; if (sc > bs + 3 && pathClear(a, a.q, q)){ bs = sc; best = q; } }
        if (best === a.qGoal && bs > 38 && Math.random() < 0.08){ const q = pick(QS); if (pathClear(a, a.q, q) && roomAt(a, q) > 30) best = q; }   // a lazy weave on an open road
        a.qGoal = best;
      }
      let room = roomAt(a, a.q); const byMe = blkP;
      if (Math.abs(a.qGoal - a.q) > 0.2) room = Math.min(room, roomAt(a, a.qGoal) + 4);
      target = Math.min(target, Math.sqrt(2 * (bike ? 6 : 3.2) * Math.max(0, room - (bike ? 1.0 : 2.2))));
      if (bike && squeezing(a)) target = Math.min(target, 3.6);
      // lights and junctions: bikes stop with the front wheel just over the line, at the very front of the queue
      const R = nextR(a.s, a.dir), aj = (R - a.s) * a.dir; let stop = 1e9; a.atRed = false;
      if (Math.abs(R) <= 480 && aj > 0){
        const S = a.axis === 'z' ? SIG.at(a.c, R) : SIG.at(R, a.c), lineA = bike ? 12.3 : 16.8;
        if (S){ const L = SIG.light(S, a.axis); if (L !== 0 && aj > lineA - 0.5 && aj < 55 && !(L === 1 && aj < lineA + 9 && a.speed > 4)){ stop = aj - lineA; a.atRed = stop < 4; } }
        else if (aj > 14 && aj < 34 && junctionBusy(a, R)) stop = aj - (bike ? 14.2 : 17.5);
        if (stop < 1e9) target = Math.min(target, Math.sqrt(2 * 5 * Math.max(0, stop)));
        else if (aj < 13 && R !== a.lastR){ a.lastR = R; agPlanTurn(a, R); }
      }
      a.speed += (target - a.speed) * Math.min(1, dt * (target < a.speed ? (bike ? 5 : 3) : (bike ? 1.5 : 0.6)));
      if (a.speed < 0.02) a.speed = 0;
      a.s += a.dir * a.speed * dt;
      if (bike){ const vm = (1.1 + 0.07 * a.speed) * dt, dq = a.speed > 0.4 ? clamp(a.qGoal - a.q, -vm, vm) : 0; a.q += dq; a.qv = dt > 0 ? dq / dt : 0; }
      // stuck behind you: a toot (or the big horn of a lorry)
      if (a.speed < 1 && byMe && !a.atRed){ a.blockT += dt; if (a.blockT > (bike ? 1.2 : 2) && cool(a)){ honk(a, 'block', bike ? 'toot' : 'long'); setCool(a, bike ? 6 : 5); } } else a.blockT = 0;
      if (a.speed < 0.3 && !a.atRed && stop >= 1e9) a.stuck += dt; else a.stuck = 0;
      if (bike && a.stuck > 6){ a.stuck = 4; const q = pick(QS); if (pathClear(a, a.q, q)) a.qGoal = q; }
      agSync(a, dt);
    }
    function agSync(a, dt, snap){
      let x, z, h;
      if (a.turn){ const T = a.turn, u = Math.min(1, T.u), v = 1 - u; x = v * v * T.p[0] + 2 * v * u * T.p[2] + u * u * T.p[4]; z = v * v * T.p[1] + 2 * v * u * T.p[3] + u * u * T.p[5];
        h = Math.atan2(v * (T.p[2] - T.p[0]) + u * (T.p[4] - T.p[2]), v * (T.p[3] - T.p[1]) + u * (T.p[5] - T.p[3])); }
      else { const side = kerbSide(a.axis, a.dir), p = a.c + side * a.q, fwd = a.dir * Math.max(a.speed, 3), lat = side * a.qv; x = a.axis === 'z' ? p : a.s; z = a.axis === 'z' ? a.s : p;
        h = a.axis === 'z' ? Math.atan2(lat, fwd) : Math.atan2(fwd, lat); }
      if (!snap && dt > 0 && isBike(a)){ const dh = wrapA(h - a.h) / dt; a.roll += (clamp(-dh * Math.max(a.speed, 2) * 0.1, -0.5, 0.5) - a.roll) * Math.min(1, dt * 6); }
      a.x = x; a.z = z; a.h = h; a.vx = Math.sin(h) * a.speed; a.vz = Math.cos(h) * a.speed;
    }
    function agBlocks(){
      for (const a of AG){ if (!a.on) continue;
        const n = a.blk.length, fx = Math.sin(a.h), fz = Math.cos(a.h), stopped = a.st !== 'ride' || a.atRed;
        for (let k = 0; k < n; k++){ const b = a.blk[k], e = n > 1 ? (k - 1) * 2.75 : 0; b.x = a.x + fx * e; b.z = a.z + fz * e; b.h = a.h; b.speed = a.st === 'ride' ? a.speed : 0; b.qT = stopped && a.atRed ? game.time : -99; SL_BLOCK.push(b); }
      }
    }
    // knocked over by you: tips over, slides a little, the rider sits up, stands, lifts the bike and rides on
    function knockCheck(a){
      if (!game.player || game.onFoot || game.inPlane || a.st !== 'ride' || !isBike(a)) return;
      const dx = a.x - game.player.x, dz = a.z - game.player.z; if (dx * dx + dz * dz > 36) return;
      const sz = game.player.spec.size || [2, 0.6, 4.4], s = Math.sin(game.player.h), c = Math.cos(game.player.h), lz = dx * s + dz * c, lx = dx * c - dz * s;
      if (Math.abs(lz) > sz[2] / 2 + 0.85 || Math.abs(lx) > sz[0] / 2 + 0.45) return;
      const rvx = game.player.vx - a.vx, rvz = game.player.vz - a.vz, rv = Math.hypot(rvx, rvz); if (rv < 1.5) return;
      const side = (lx >= 0 ? 1 : -1);
      a.st = 'fall'; a.fallT = 0; a.fx = a.x; a.fz = a.z; a.fh = a.h; a.fvx = game.player.vx * 0.55 + c * side * 1.5; a.fvz = game.player.vz * 0.55 - s * side * 1.5;
      a.fside = -Math.sign(dx * Math.cos(a.h) - dz * Math.sin(a.h)) || 1; a.speed = 0; a.r0 = a.roll;
      if (rv > 4){ game.player.vx *= 0.94; game.player.vz *= 0.94; }
      if (typeof LG.HFX !== 'undefined' && LG.HFX.sfx) LG.HFX.sfx('crash_small', 0.3, 0.3, 1.3);
      setTimeout(() => { if (a.st === 'fall') slSay(a, pick(['Aiyo!', 'Careful, boss!', 'Slowly!', 'My scooter!', 'Eyy!']), 1.8, '#ffe9a8', 2.1); }, 450);
      ST.bikeBumps = (ST.bikeBumps || 0) + 1; gameEvent('bikeKnock', { x: a.x, z: a.z });
    }
    function fallStep(a, dt){
      a.fallT += dt; const T = a.fallT;
      if (T < 1.1){ const k = Math.exp(-3.2 * dt); a.fvx *= k; a.fvz *= k; a.fx += a.fvx * dt; a.fz += a.fvz * dt; }
      a.x = a.fx; a.z = a.fz;
      if (T > 4.4){
        // back on the bike: find my lane again
        const ax = a.axis === 'z', side = kerbSide(a.axis, a.dir); a.s = ax ? a.fz : a.fx; a.q = clamp(((ax ? a.fx : a.fz) - a.c) * side, 1.2, 7.6); a.qGoal = a.q;
        if (Math.abs(nearestRoad(ax ? a.fx : a.fz) - a.c) > 1 || Math.abs(a.s) > 470){ a.on = false; return; }
        a.st = 'ride'; a.speed = 0; a.roll = 0; a.turn = null; agSync(a, dt, true);
      }
    }
    // ---------------------------------------------------------------- drawing ----------------------------------------------------------------
    const E = new THREE.Euler(0, 0, 0, 'YZX'), M4 = new THREE.Matrix4(), CC = new THREE.Color(), camDir = new THREE.Vector3(), cnt = new Int32Array(ALL.length);
    const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    function put(im, x, y, z, h, roll, pitch, paint, shirt, helm){
      const i = ALL.indexOf(im), n = cnt[i]; if (n >= im.instanceMatrix.count) return; cnt[i]++;
      E.set(pitch || 0, h, roll || 0, 'YZX'); M4.makeRotationFromEuler(E); M4.setPosition(x, y, z); M4.toArray(im.instanceMatrix.array, n * 16);
      CC.setHex(paint); im.instanceColor.array[n * 3] = CC.r; im.instanceColor.array[n * 3 + 1] = CC.g; im.instanceColor.array[n * 3 + 2] = CC.b;
      const S = im.geometry.attributes.aShirt.array, H = im.geometry.attributes.aHelm.array; CC.setHex(shirt); S[n * 3] = CC.r; S[n * 3 + 1] = CC.g; S[n * 3 + 2] = CC.b; CC.setHex(helm); H[n * 3] = CC.r; H[n * 3 + 1] = CC.g; H[n * 3 + 2] = CC.b;
    }
    function blob(x, z, h, w, l){ const i = ALL.indexOf(blobIM), n = cnt[i]; if (n >= blobIM.instanceMatrix.count) return; cnt[i]++; E.set(0, h, 0, 'YZX'); M4.makeRotationFromEuler(E); M4.scale(_a.set(w, 1, l)); M4.setPosition(x, 0.035, z); M4.toArray(blobIM.instanceMatrix.array, n * 16); }
    function draw(){
      cnt.fill(0);
      const cp = camera.position; camera.getWorldDirection(camDir); const far = (HQ ? 230 : 160) * (dyn.detail || 1);
      for (const a of AG){
        if (!a.on) continue; const dx = a.x - cp.x, dz = a.z - cp.z, d2 = dx * dx + dz * dz; if (d2 > far * far) continue;
        if (d2 > 900 && dx * camDir.x + dz * camDir.z < -0.25 * Math.sqrt(d2)) continue;
        if (a.kind === 'truck'){ put(TRUCK, a.x, 0, a.z, a.h, 0, 0, a.paint, a.shirt, WHITE); blob(a.x, a.z, a.h, 3.2, 9); continue; }
        blob(a.x, a.z, a.h, 0.95, 2.2);
        if (a.st === 'ride'){ put(VAR[a.v], a.x, 0, a.z, a.h, a.roll, 0, a.paint, a.shirt, a.helm); continue; }
        // the tumble
        const T = a.fallT, fs = a.fside, rollB = T < 3.4 ? lerp(a.r0 || 0, fs * 1.42, ease(T / 0.45)) : lerp(fs * 1.42, 0, ease((T - 3.4) / 1.0)), yB = Math.abs(Math.sin(rollB)) * 0.2;
        put(BARE[LOOKS[a.v][0]], a.x, yB, a.z, a.fh, rollB, 0, a.paint, WHITE, WHITE);
        const cs = Math.cos(a.fh), sn = Math.sin(a.fh), lx = -fs * 1.0, lie = [a.x + lx * cs - 0.4 * sn, a.z - lx * sn - 0.4 * cs], by = [a.x - fs * 0.75 * cs, a.z + fs * 0.75 * sn];
        const pitch = T < 1.6 ? -1.45 * ease(T / 0.45) : -1.45 * (1 - ease((T - 1.6) / 1.0)), w = ease((T - 2.6) / 0.8), px = lerp(lie[0], by[0], w), pz = lerp(lie[1], by[1], w);
        put(STAND, px, Math.max(0, -pitch) * 0.09, pz, a.fh + fs * 0.5, 0, pitch, WHITE, a.shirt, a.helm);
        if (LOOKS[a.v][1] === 1){ const p2 = T < 1.9 ? -1.45 * ease(T / 0.5) : -1.45 * (1 - ease((T - 1.9) / 1.0)); put(STAND, px + sn * 1.1 - cs * fs * 0.4, Math.max(0, -p2) * 0.09, pz + cs * 1.1 + sn * fs * 0.4, a.fh - fs * 0.3, 0, p2, WHITE, 0xd81b60, 0xb0d8f0); }
      }
      for (let i = 0; i < ALL.length; i++){ const im = ALL[i], n = cnt[i]; im.count = n; im.visible = n > 0; if (!n) continue;
        im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, n * 16); im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor){ im.instanceColor.clearUpdateRanges(); im.instanceColor.addUpdateRange(0, n * 3); im.instanceColor.needsUpdate = true; }
        const g = im.geometry.attributes; if (g.aShirt){ g.aShirt.clearUpdateRanges(); g.aShirt.addUpdateRange(0, n * 3); g.aShirt.needsUpdate = true; g.aHelm.clearUpdateRanges(); g.aHelm.addUpdateRange(0, n * 3); g.aHelm.needsUpdate = true; } }
      U.uGlow.value = lerp(0.35, HDR * 1.25, clamp(game.darkness * 1.5 - 0.15, 0, 1));
    }
    function hideAll(){ for (const im of ALL){ im.visible = false; im.count = 0; } }
    COLLIDE_FNS.push((c, r) => {   // the lorries are solid
      if (c.y > 3.5 || !C.on) return 0; let hit = 0;
      for (const a of AG){ if (!a.on || a.kind !== 'truck' || c === a) continue; const dx = c.x - a.x, dz = c.z - a.z; if (dx * dx + dz * dz > 100) continue;
        const ch = Math.cos(a.h), sh = Math.sin(a.h), lx = dx * ch - dz * sh, lz = dx * sh + dz * ch, hw = 1.2, hl = 4.0, rr = r * 0.6;
        const px = clamp(lx, -hw, hw), pz = clamp(lz, -hl, hl); let ex = lx - px, ez = lz - pz, d = Math.hypot(ex, ez);
        if (d >= rr) continue;
        if (d < 1e-4){ const o = [[hw - lx, 1, 0], [lx + hw, -1, 0], [hl - lz, 0, 1], [lz + hl, 0, -1]].sort((p, q) => p[0] - q[0])[0]; ex = o[1]; ez = o[2]; d = 0; } else { ex /= d; ez /= d; }
        const push = rr - d + (d === 0 ? Math.min(hw, hl) : 0), nx = ex * ch + ez * sh, nz = -ex * sh + ez * ch;
        c.x += nx * push; c.z += nz * push; hit = Math.max(hit, wallBounce(c, nx, nz)); }
      return hit;
    });
    // how many riders and lorries for this hour
    const lvK = () => ({ off: 0, light: 0.35, normal: 0.7 })[CROWD.level] ?? 1;   // bikes and night lorries follow the Traffic setting too
    const wantBikes = () => Math.round(NB * clamp(0.22 + 0.45 * C.dens, 0.3, 1) * lvK()), wantTrucks = () => Math.round(NT * C.night * lvK());
    function agManage(f, instant){
      for (const [kind, want] of [['bike', wantBikes()], ['truck', wantTrucks()]]){
        const L = AG.filter(a => a.kind === kind); let on = L.filter(a => a.on).length, n = instant ? 99 : 1;
        for (const a of L){ if (on <= want || n <= 0) break; if (a.on && a.st === 'ride' && (instant || !seenByCam(a.x, a.z) || Math.hypot(a.x - f.x, a.z - f.z) > 150)){ a.on = false; on--; n--; } }
        n = instant ? 99 : 1;
        for (const a of L){ if (on >= want || n <= 0) break; if (!a.on){ agPlace(a, f, instant ? 25 : 110, instant ? 190 : 200, !instant); if (a.on){ on++; n--; } } }
      }
    }

    // ---------------------------------------------------------------- autos: waved down anywhere, sudden U-turns ----------------------------------------------------------------
    const HAIL = { T: 5, spots: [], n: 0 }, UT = { T: 12, list: [] };
    function freePed(){ for (const p of peds){ if (p.on && (p.m.visible || p.slRole || p.abW || p.abX || p.abB || p.ko > 0)) continue; return p; } return null; }
    function hail(t, dist){
      const s = t.s + t.dir * (dist || rnd(28, 46)), R0 = nearestRoad(s);
      if (Math.abs(s) > 466 || Math.abs(s - R0) < 22) return false;
      if (ABX.STOPS.some(S => S.ax === t.axis && S.c === t.c && Math.abs(S.s - s) < 24) || ABX.CROSS.some(X => X.ax === t.axis && X.c === t.c && Math.abs(X.s - s) < 10)) return false;
      const p = freePed(); if (!p) return false;
      const side = Math.sign(t.lane - t.c) || 1, S = { ax: t.axis, c: t.c, dir: t.dir, s, bs: s, side, i: 5000 + (HAIL.n++ % 1000), aj: true };
      const lane = t.c + side * 9.8, x = t.axis === 'z' ? lane : s, z = t.axis === 'z' ? s : lane;
      Object.assign(p, { on: true, fresh: false, x, z, y: 0, vy: 0, dodge: 0, ko: 0, stay: 45, axis: t.axis, lane, s, dir: 1, speed: 1.2, s0: undefined, s1: undefined, abW: S, abX: null, abB: null });
      p.ajFace = Math.atan2(t.axis === 'z' ? -side : 0, t.axis === 'z' ? 0 : -side); p.m.position.set(x, 0, z); p.m.rotation.y = p.ajFace; p.m.visible = true;
      t.abSA = { S, ph: 0, T: 0 }; t.ov = null;
      HAIL.spots.push({ S, p, auto: t, t: 0 }); return true;
    }
    function hailStep(dt, f){
      for (let i = HAIL.spots.length - 1; i >= 0; i--){
        const H = HAIL.spots[i], p = H.p, t = H.auto; H.t += dt;
        const served = t.abSA && t.abSA.S === H.S, boarding = p.abB && p.abB.B === t;
        if (p.abW === H.S && p.on && !boarding && p.m.visible && !(p.dodge > 0)){ animPerson(p.m, game.time * 5 + i, 0.03, true); p.m.rotation.y = p.ajFace; }   // waving the auto down
        if (H.t > 45 || (!served && !boarding)){ if (p.abW === H.S && !boarding){ p.abW = null; p.stay = 0; } HAIL.spots.splice(i, 1); }
      }
      if ((HAIL.T -= dt) > 0 || HAIL.spots.length >= 2) return;
      HAIL.T = rnd(6, 12) * (C.night > 0.5 ? 1.6 : 1);
      let best = null, bd = 1e9;
      for (const t of game.traffic){ if (!t.spec || !t.spec.auto || !t.abN || t.abSA || t.turn || t.ov || t.hit > 0 || t.speed < 4 || t.axis === undefined) continue;
        const d = Math.hypot(t.x - f.x, t.z - f.z); if (d < 15 || d > 110) continue; const sc = d + (seenByCam(t.x, t.z) ? 0 : 70); if (sc < bd){ bd = sc; best = t; } }
      if (best) hail(best);
    }
    function oppClear(t){
      const ax = t.axis === 'z', side = Math.sign(t.lane - t.c) || 1, lo = t.s - 40, hi = t.s + 40; let ok = true;
      const cb = o => { if (!ok || o === t) return; const q = ((ax ? o.x : o.z) - t.c) * side, al = ((ax ? o.z : o.x) - t.s) * t.dir; if (al > -12 && al < 30 && q < 1.5) ok = false; };
      if (ax) CROWD.each(t.c - 10, lo, t.c + 10, hi, cb); else CROWD.each(lo, t.c - 10, hi, t.c + 10, cb);
      if (game.player && !game.onFoot){ const q = ((ax ? game.player.x : game.player.z) - t.c) * side, al = ((ax ? game.player.z : game.player.x) - t.s) * t.dir; if (Math.abs(al) < 30 && q < 9) ok = false; }
      return ok;
    }
    function uturn(t){
      const nLane = laneOf(t.axis, t.c, -t.dir), sA = t.s, P = (al, lat) => t.axis === 'z' ? [lat, al] : [al, lat];
      const p1 = P(sA + t.dir * 9, t.c), p2 = P(sA - t.dir * 8, nLane), hq = Math.atan2(p2[0] - p1[0], p2[1] - p1[1]);
      t.turn = { p: [t.x, t.z, p1[0], p1[1], p2[0], p2[1]], u: 0, len: 22, ajU: true, abSide: 0, next: { axis: t.axis, c: t.c, dir: -t.dir, lane: nLane, s: sA - t.dir * 8 } };
      t.lastR = null; t.abPR = undefined; t.abPk = undefined; UT.list.push({ t, hq, dir: -t.dir, axis: t.axis });
    }
    function uturnStep(dt, f){
      for (let i = UT.list.length - 1; i >= 0; i--){ const U2 = UT.list[i], t = U2.t; if (t.turn && t.turn.ajU) continue;
        // done: ease out of the last bit of the swing instead of snapping straight
        if (t.axis !== undefined && !t.turn && t.dir === U2.dir && t.axis === U2.axis){ const hL = t.axis === 'z' ? (t.dir > 0 ? 0 : Math.PI) : (t.dir > 0 ? Math.PI / 2 : -Math.PI / 2); t.hOff = clamp(wrapA(U2.hq - hL), -0.5, 0.5); }
        UT.list.splice(i, 1); }
      if ((UT.T -= dt) > 0) return; UT.T = rnd(10, 20);
      for (const t of game.traffic){ if (!t.spec || !t.spec.auto || t.abSA || t.turn || t.ov || t.hit > 0 || t.axis === undefined || t.speed < 3) continue;
        const d = Math.hypot(t.x - f.x, t.z - f.z); if (d < 18 || d > 95 || Math.abs(t.s - nearestRoad(t.s)) < 24 || Math.abs(t.s) > 450 || !oppClear(t)) continue;
        uturn(t); break; }
    }

    // ---------------------------------------------------------------- buses: pull out without warning, pushy at signals ----------------------------------------------------------------
    function playerBehind(B){
      if (!game.player || game.onFoot || Math.hypot(game.player.vx, game.player.vz) < 5) return false;
      const ax = B.axis === 'z', al = ((ax ? game.player.z : game.player.x) - B.s) * B.dir, q = ((ax ? game.player.x : game.player.z) - B.c) * kerbSide(B.axis, B.dir);
      return al > -65 && al < -12 && q > 0 && q < 9 && (ax ? game.player.vz : game.player.vx) * B.dir > 4;
    }
    function rudeOut(B){ B.st = 'ajOut'; B.lastStop = B.stop; B.ajRude = true; B.offGoal = B.off; B.outT = 0; ST.rudeBuses = (ST.rudeBuses || 0) + 1; gameEvent('busPullOut', { x: B.x, z: B.z }); }
    function busStep(dt, f){
      for (const B of ABX.buses){
        if (!B.on) continue;
        if (B.st === 'stop'){
          if (!B.ajD && B.stopT > 2.2 && playerBehind(B)){ B.ajD = true; if (Math.random() < 0.75) rudeOut(B); }
          else if (!B.ajD && B.stopT > 5.8){ B.ajD = true; if (Math.random() < 0.3) rudeOut(B); }
        } else if (B.st === 'ajOut'){
          // straight out into the lane: no indicator, no look in the mirror
          const st = clamp(-B.off, -1.7 * dt, 1.7 * dt); B.off += st; B.offGoal = B.off;
          B.hOff = clamp((B.axis === 'z' ? 1 : -1) * B.dir * Math.atan2(st / Math.max(dt, 1e-3), Math.max(B.speed, 2.5)), -0.35, 0.35);
          if (Math.abs(B.off) < 0.08){ B.off = 0; B.offGoal = 0; B.st = 'drive'; B.ajRude = false; }
          syncTraffic(B); B.m.position.set(B.x, 0, B.z); B.m.rotation.y = B.h;
        } else if (B.st === 'drive'){
          B.ajD = false;
          if (B.turn || B.speed > 0.6) { B.ajBT = 0; continue; }
          // pushy: creep over the stop line at a red light, and right up to the bumper in front
          const R = nextR(B.s, B.dir), aj = (R - B.s) * B.dir, S = Math.abs(R) <= 480 ? (B.axis === 'z' ? SIG.at(B.c, R) : SIG.at(R, B.c)) : null, red = S && SIG.light(S, B.axis) !== 0 && aj < 30;
          const fx = Math.sin(B.h), fz = Math.cos(B.h); let gap = 1e9, front = null;
          CROWD.each(B.x + fx * 9 - 10, B.z + fz * 9 - 10, B.x + fx * 9 + 10, B.z + fz * 9 + 10, o => { if (o.abBus === B) return; const dx = o.x - B.x, dz = o.z - B.z, al = dx * fx + dz * fz; if (al > 0.5 && al < gap && Math.abs(dx * fz - dz * fx) < 2.6){ gap = al; front = o; } });
          let creep = 0;
          if (red && aj > 15.9 && gap > 9.4) creep = 1;
          else if (gap > 8.7 && gap < 10.8) creep = 1;
          if (creep){ B.s += B.dir * 0.8 * dt; syncTraffic(B); B.m.position.set(B.x, 0, B.z); }
          // and lean on the big horn when the road ahead is green but not moving
          if (!red && front && gap < 15 && speedOf(front) < 1){ B.ajBT = (B.ajBT || 0) + dt; if (B.ajBT > 2.2 && cool(B) && (front === game.player || Math.hypot(B.x - game.player.x, B.z - game.player.z) < 60)){ honk(B, front === game.player ? 'block' : 'bus', front === game.player ? 'angry' : 'long'); setCool(B, front === game.player ? 4 : 10); } } else B.ajBT = 0;
        }
      }
    }

    // ---------------------------------------------------------------- every step ----------------------------------------------------------------
    let mT = 0, bT = 0, was = false;
    onHook('frame', () => clock());
    function live(){ const f = focus(); return f && game.state === 'play' && !racing() && !game.inSpace && !game.inPlane && !game.inRocket && Math.abs(f.x) < 560 && Math.abs(f.z) < 560 ? f : null; }
    onHook('play', (dt) => {
      const f = live(); C.on = !!f;
      if (!f){ if (was){ was = false; hideAll(); for (const a of AG) a.on = false; } return; }
      if (!was){ was = true; manage(f, true); agManage(f, true); }
      if ((mT -= dt) <= 0){ mT = 0.3; manage(f, false); agManage(f, false); }
      if ((bT -= dt) <= 0){ bT = 0.25; biasPass(f); }
      for (const a of AG){ if (!a.on) continue;
        if (Math.hypot(a.x - f.x, a.z - f.z) > 220 || (a.stuck > 25 && !seenByCam(a.x, a.z))){ agPlace(a, f, 110, 200, true); if (!a.on) continue; }
        if (a.st === 'ride'){ agStep(a, dt, f); knockCheck(a); } else fallStep(a, dt);
        // a bike overtaking you close by gives a friendly toot
        if (isBike(a) && a.st === 'ride' && game.player && !game.onFoot && a.speed > 6){ const dx = a.x - game.player.x, dz = a.z - game.player.z, al = dx * Math.sin(game.player.h) + dz * Math.cos(game.player.h), side = Math.abs(dx * Math.cos(game.player.h) - dz * Math.sin(game.player.h));
          const pass = side < 2.6 && al > -1 && al < 2.5; if (pass && !a.ajPass && Math.random() < 0.3 && cool(a)){ honk(a, 'pass', 'toot'); setCool(a, 6); } a.ajPass = pass; }
      }
      agBlocks();
      hailStep(dt, f); uturnStep(dt, f); busStep(dt, f); honkStep(dt, f);
      draw();
    });
    onHook('start', () => {
      for (const a of AG) a.on = false; HAIL.spots.length = 0; UT.list.length = 0; HK.q.length = 0; hideAll(); was = false;
      // put the cars back that the clock parked: a race (group AH) or a mission decides its own traffic
      if (game.mode !== 'free') return;   // a race (group AH) or another mode decides its own traffic; the parked cars come back in Free Roam
      clock(); const f = focus(); if (!f || racing()) return;
      C.on = true; manage(f, true); placed.length = 0;
      if (mainP()){ const A = { x: clamp(f.x, -470, 470), z: clamp(f.z, -470, 470) }; for (const k of CROWD.cars) if (Math.random() < mainP()) placeCrowd(k, A, 70, 280, false); }
      agManage(f, true); was = true;
    });
    { const b = $('trafficBtn'); if (b) b.addEventListener('click', () => { const f = live(); if (f){ manage(f, true); agManage(f, true); } }); }
    // Options: Rush hours On / Off
    const rb = $('ajRushBtn'), rLabel = () => { if (rb) rb.textContent = 'Rush hours: ' + (rushOn ? 'On' : 'Off'); };
    if (rb) rb.onclick = () => { rushOn = !rushOn; store.set('roadRiot.rush', rushOn ? '1' : '0'); rLabel(); clock(); blip(660, .05, 'triangle'); };
    rLabel();
    return {
      C, AG, HK, HAIL, UT, densAt, hornPlay, honk, playerHonked, hail, uturn, rudeOut, parkedFull, manage, agPlace,
      stats(){ return { hour: +C.hour.toFixed(2), dens: +C.dens.toFixed(2), rush: +C.rush.toFixed(2), night: +C.night.toFixed(2), on: C.on, crowd: CROWD.cars.length, full: game.traffic.length, parked: parkedFull.length,
        bikes: AG.filter(a => a.on && a.kind === 'bike').length, trucks: AG.filter(a => a.on && a.kind === 'truck').length, fallen: AG.filter(a => a.on && a.st !== 'ride').length, honks: HK.n,
        drawn: ALL.reduce((s, m) => s + (m.visible ? 1 : 0), 0) }; },
      get rushOn(){ return rushOn; },
    };
  })();
}
