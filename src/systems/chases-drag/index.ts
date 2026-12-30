// @ts-nocheck — converted from src/legacy/430-R-chases-drag-races.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, AREAS, MAP_DRAWERS, MARK_FINDERS, SET, ST, api, clamp, define, fmtR, game, gameEvent, keys, lerp, onHook, store, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/430-R-chases-drag-races.js used to run (src/modules/index.ts) */
export const slot = '430-R-chases-drag-races';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly RX: any;
    readonly RX_LINES: any;
    readonly rxTouch: any;
    copAtRed: any;
    heliStep: any;
    heliOff: any;
    heliMini: any;
    readonly DRAG: any;
    readonly dragBest: any;
    readonly dSec: any;
    dragBegin: any;
    dragClear: any;
    dragAbort: any;
    rivalTick: any;
    dragRivalsStep: any;
  }
}

export function init(): void {
  const { nearestRoad, HDR, scene, camera, groundAt, makeLabel, makeBeacon, RIMS, makeCar, glowTex, newCar, freeObj,
    CARS, COP, paintGeo, mergeColored, SURF, vFr, syncMesh, persist, statsFor, placeTraffic, focus, policePool, heli,
    COP_ROLES, ord, toBus, blip, banner, addCash, setHeat, dispatchMsg, placePlayer, startMode, openMenu, resume,
    lineClear, setWaypoint, hideSpotAt, ACTIONS, ACT_DEF, buildTR, keyCode, keyLabel, PAD, keyName, addXP, slNote,
    slRaise, SLS, slHeliAim, perfIndex, classOf, carPI, SIG, RL } = LG;
  define({ dragBegin: dragBeginBase, dragClear: dragClearBase, rivalTick: rivalTickBase, dragResults: dragResultsBase });   // wrappable: wrap('dragBegin', next => …)
  provide({ get RX(){ return RX; }, get RX_LINES(){ return RX_LINES; }, get rxTouch(){ return rxTouch; }, copAtRed,
    heliStep, heliOff, heliMini, get DRAG(){ return DRAG; }, get dragBest(){ return dragBest; },
    get dSec(){ return dSec; }, dragBegin, dragClear, dragAbort, rivalTick, dragRivalsStep });
  // ---
  /*@@JS_R@@*/
  /* ================= group R: chases that get bigger with every star, police at red lights, drag races =================
     1-2 stars: patrol cars. 3: the Eagle-1 helicopter follows you (rotor noise, a searchlight on you at night, on the
     minimap); hide under a flyover, a bridge or a car wash roof, or simply outrun it. 4: roadblocks with a spike strip in
     front, and spike strips on the road. 5: SWAT vans that ram. A few patrol cars drive the city when nobody is wanted:
     they stop at red lights like everyone else, see you jump a red light, and join a chase. In a chase the police slow
     down at a red light with the siren on and cross carefully while the other cars hold.
     Drag races on the long straight of the South Expressway: 400 m or 800 m, start lights, launch, change gear yourself. */
  const RX = { drag: null, heli: null, hs: null, chatT: 6, patT: 1, swatN: 0, heliSaw: null, heliMsgT: 0, redMsgT: 0 };
  const RX_LINES = {
    1: ['Unit 7: the car went right past me!', 'Lights on, sirens on. Let\'s go!', 'Control, we can see the car near {A}'],
    2: ['Two more patrol cars joining in', 'The car is speeding near {A}', 'Unit 3, try the next crossing'],
    3: ['Eagle-1: I can see you from up here!', 'Eagle-1 is following the car near {A}', 'Air unit has the car in sight'],
    4: ['Roadblock ready. Tell them to slow down!', 'Spike strips out near {A}', 'Units, hold the line at the roadblock'],
    5: ['SWAT van rolling. Nobody gets past us!', 'SWAT, push that car off the road!', 'Every unit near {A}, go go go!'],
    block: ['Roadblock up ahead. Spikes on the road!', 'Road closed by police. Spike strip down!'],
    heliLost: ['Eagle-1: lost them under cover!', 'Eagle-1: where did they go?'],
    heliSee: ['Eagle-1: got them in my light!', 'Eagle-1: I see the car again!'],
    swat: ['SWAT van coming through!', 'SWAT: ready to ram!'],
    red: ['Red light! Slow and careful, unit 5', 'Crossing on red. Siren on, go slowly!'],
    patrol: ['Patrol car saw that! Pull over!', 'Unit 9 here: red light jumper!']
  };
  const rxTouch = () => document.body.classList.contains('touch');
  const rxPick = a => a[Math.floor(Math.random() * a.length)];
  function rxArea(f){
    let best = null, bd = 1;
    for (const A of AREAS){ const d = Math.hypot(f.x - A.x, f.z - A.z) / Math.max(40, A.r); if (d < bd){ bd = d; best = A; } }
    return best ? best.name : Math.abs(f.x) < 500 && Math.abs(f.z) < 500 ? 'the city centre' : 'the edge of town';
  }
  const rxSay = line => dispatchMsg(line.replace('{A}', rxArea(focus())));

  /* ---------- patrol cars: police that drive the city with the lights off, in the traffic ---------- */
  const PATROL_N = 3;
  function patrolLights(m, on){
    const ud = m.userData; if (ud.flash) ud.flash.visible = on;
    if (!on && ud.bar) ud.bar.forEach((mat, i) => mat.color.setHex(i < 2 ? 0x2a0810 : 0x0a1030));
  }
  function addPatrol(f){
    const m = policePool.pop() || makeCar(COP, 0, 'police'); m.visible = true; m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    const t = newCar(m, COP); t.patrol = true; t.cty = -1; placeTraffic(t, f); t.baseSpeed = t.speed = 11 + Math.random() * 3;
    patrolLights(m, false); game.traffic.push(t); syncMesh(t); return t;
  }
  // a patrol car near you hears the call and joins the chase
  function patrolToChase(t){
    const i = game.traffic.indexOf(t); if (i < 0) return; game.traffic.splice(i, 1);
    const c = newCar(t.mesh, COP); t.mesh.scale.set(1, 1, 1); t.mesh.visible = true;
    Object.assign(c, { x: t.x, z: t.z, y: 0, h: t.h, vx: t.vx || 0, vz: t.vz || 0, stuck: 0, swat: false, ph: Math.random(), role: COP_ROLES[game.copN++ % COP_ROLES.length], side: Math.random() < 0.5 ? -1 : 1, hp: 1 });
    patrolLights(t.mesh, true); game.police.push(c);
  }
  // far away a patrol car is just a blue dot on the minimap (saves drawing it)
  onHook('frame', () => { const cp = camera.position; for (const t of game.traffic) if (t.patrol) t.mesh.visible = Math.abs(t.x - cp.x) + Math.abs(t.z - cp.z) < 190; });
  onHook('play', dt => {
    if (game.mode !== 'free' || !game.player) return;
    let n = 0, near = null, nd = 220; const f = focus();
    for (const t of game.traffic) if (t.patrol){ n++; if (game.heat > 0 && !(t.hit > 0)){ const d = Math.hypot(t.x - f.x, t.z - f.z); if (d < nd){ nd = d; near = t; } } }
    if (game.heat === 0){ if (n < PATROL_N && (RX.patT -= dt) <= 0){ RX.patT = 2.5; addPatrol(f); } }
    else if (near && game.police.length < Math.min(1 + Math.floor(game.heat * 1.1), 6)) patrolToChase(near);
    // police radio chatter during a chase, a new line every few seconds
    if (game.heat > 0){
      if ((RX.chatT -= dt) <= 0){ RX.chatT = 9 + Math.random() * 6; rxSay(rxPick(RX_LINES[game.heat])); }
      let sw = 0; for (const p of game.police) if (p.swat) sw++;
      if (sw > RX.swatN){ rxSay(rxPick(RX_LINES.swat)); RX.chatT = Math.max(RX.chatT, 5); }
      RX.swatN = sw;
    } else { RX.chatT = 6; RX.swatN = 0; }
  });
  // patrol cars see you jump a red light too
  wrap('jumpedRed', _jr => (x, z) => {
      if (game.mode === 'free' && game.heat === 0 && !(game.mission && game.mission.type === 'smash')){
        const pc = game.traffic.find(t => t.patrol && !(t.hit > 0) && Math.hypot(t.x - x, t.z - z) < 85 && lineClear(t.x, t.z, x, z));
        if (pc){
          RL.cd = 4; ST.redLights = (ST.redLights || 0) + 1; blip(2400, .09, 'square'); setTimeout(() => blip(2600, .22, 'square'), 120);
          slRaise(1, x, z); slNote('🚦 A PATROL CAR SAW YOU!', 'var(--pink)'); rxSay(rxPick(RX_LINES.patrol));
          if (game.heat) banner('JUMPED A RED LIGHT!', 'The patrol car saw you', 'var(--pink)');
          return;
        }
      }
      _jr(x, z);
    });

  /* ---------- police in a chase at a red light: slow down, then cross; the other cars hold for them ---------- */
  function copAtRed(p, pvF){
    if (Math.abs(p.x) > 490 || Math.abs(p.z) > 490 || (p.y || 0) > 2) return false;
    const S = SIG.at(nearestRoad(p.x), nearestRoad(p.z)); if (!S) return false;
    const dx = S.x - p.x, dz = S.z - p.z; if (Math.abs(dx) > 44 || Math.abs(dz) > 44) return false;
    const ax = Math.abs(p.vx) > Math.abs(p.vz) ? 'x' : 'z', a = ax === 'x' ? dx * Math.sign(p.vx) : dz * Math.sign(p.vz);
    if (Math.abs(ax === 'x' ? dz : dx) > 10) return false;      // not on the road through this crossing
    if (a > -8 && a < 22 && pvF > 2) S.copT = game.time;             // crossing now: everybody else holds
    if (a < 9 || a > 42 || SIG.light(S, ax) === 0) return false;
    const slow = pvF > 10 + (a - 9) * 0.6;                      // about 36 km/h at the line, siren on
    if (slow && game.time > RX.redMsgT && Math.hypot(p.x - game.player.x, p.z - game.player.z) < 110){ RX.redMsgT = game.time + 25; rxSay(rxPick(RX_LINES.red)); }
    return slow;
  }
  { const _rule = SIG.rule; SIG.rule = (t, R, a) => {
      const r = _rule(t, R, a);
      if (r === undefined || r < 1e9 || a < 14.6 || a > 46) return r;
      const S = t.axis === 'z' ? SIG.at(t.c, R) : SIG.at(R, t.c);
      if (S && S.copT !== undefined && game.time - S.copT < 0.7){ t.qT = game.time; return a - 10; }   // a police car with its siren on is crossing
      return r;
    }; }

  /* ---------- the helicopter: follows you from 3 stars, searchlight at night, loses you under cover ---------- */
  RX.heli = (() => {
    const g = new THREE.ConeGeometry(1, 1, 20, 1, true).translate(0, -0.5, 0).rotateX(-Math.PI / 2);   // tip at 0, wide end along +z
    // the beam is brightest at the lamp and fades out towards the ground
    const c = document.createElement('canvas'); c.width = 4; c.height = 64; const cg = c.getContext('2d'), gr = cg.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, '#000'); gr.addColorStop(0.75, '#777'); gr.addColorStop(1, '#fff'); cg.fillStyle = gr; cg.fillRect(0, 0, 4, 64);
    const cone = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), color: 0xfff6d8, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: glowTex, color: 0xfff6d8, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    cone.visible = disc.visible = false; cone.frustumCulled = false; disc.scale.set(12, 1, 12); scene.add(cone, disc);
    return { cone, disc, tx: 0, tz: 0, ty: 0, y: 45, rot: 0, lostT: 0 };
  })();
  // under a flyover, a bridge or a car wash roof the helicopter can't see you
  function heliCover(f){
    if (hideSpotAt(f.x, f.z)) return true;
    const y = f.y || 0; return groundAt(f.x, f.z, y + 80) > y + 3.5;
  }
  function heliStep(dt, f){
    const H = RX.heli;
    if (!heli.active){
      const a = Math.random() * Math.PI * 2; heli.active = true; heli.x = f.x + Math.sin(a) * 230; heli.z = f.z + Math.cos(a) * 230; heli.mesh.visible = true;
      H.tx = f.x; H.tz = f.z; H.ty = f.y || 0; H.y = Math.max(0, f.y || 0) + 45; RX.heliSaw = null;
    }
    const cov = heliCover(f);
    // the pilot flies just behind you (or round the search circle once the police have lost you)
    let ax, az;
    if (SLS.on){ const A = slHeliAim(f); ax = A.x; az = A.z; } else { ax = f.x - Math.sin(f.h) * 12 + (f.vx || 0) * 0.7; az = f.z - Math.cos(f.h) * 12 + (f.vz || 0) * 0.7; }
    const dx = ax - heli.x, dz = az - heli.z, d = Math.hypot(dx, dz), sp = Math.min(d * 1.2, SLS.on ? 24 : 42);
    if (d > 0.1){ heli.x += dx / d * sp * dt; heli.z += dz / d * sp * dt; }
    H.y += (Math.max(0, f.y || 0) + 44 - H.y) * Math.min(1, dt * 0.8);
    const face = d > 4 ? Math.atan2(dx, dz) : Math.atan2(f.x - heli.x, f.z - heli.z); H.rot += wrapA(face - H.rot) * Math.min(1, dt * 2);
    heli.mesh.position.set(heli.x, H.y + Math.sin(game.time * 1.3) * 0.8, heli.z); heli.mesh.rotation.y = H.rot; heli.mesh.rotation.x = clamp(sp / 42, 0, 1) * 0.18;
    heli.rotor.rotation.y += dt * 30; heli.tail.rotation.x += dt * 30; heli.light.visible = (game.time * 3 | 0) % 2 === 0;
    heli.light.material.color.setHex(SET.cb ? 0xffa000 : 0xff2040);
    // the searchlight swings onto you when you're close enough, otherwise it sweeps the ground
    const hd = Math.hypot(f.x - heli.x, f.z - heli.z), lock = !cov && hd < (SLS.on ? LG.AHP().heliS : 75);   // searching: it spots you if it flies close
    const wx = lock ? f.x : heli.x + Math.sin(game.time * 0.7) * 20, wz = lock ? f.z : heli.z + Math.cos(game.time * 0.9) * 20, k = Math.min(1, dt * (lock ? 6 : 2));
    H.tx += (wx - H.tx) * k; H.tz += (wz - H.tz) * k; H.ty += ((lock ? f.y || 0 : groundAt(H.tx, H.tz)) - H.ty) * k;
    const sees = !cov && hd < 75 && Math.hypot(f.x - H.tx, f.z - H.tz) < LG.AHP().heliR;
    if (RX.heliSaw !== null && sees !== RX.heliSaw && game.time > RX.heliMsgT){ RX.heliMsgT = game.time + 8; rxSay(rxPick(sees ? RX_LINES.heliSee : RX_LINES.heliLost)); }
    if (cov && RX.heliSaw && game.bannerT <= 0) banner('', 'Hidden from the helicopter!', 'var(--cyan)');
    RX.heliSaw = sees;
    // at night: a beam of light from the helicopter down to a bright spot on the ground
    const night = clamp((game.darkness - 0.12) / 0.3, 0, 1);
    heli.cone.visible = false;
    heli.spot.position.set(heli.x, heli.mesh.position.y - 2, heli.z); heli.spot.target.position.set(H.tx, H.ty, H.tz); heli.spot.intensity = 1.5 * night;
    const sx = heli.x, sy = H.y - 1.8, sz = heli.z, L = Math.hypot(H.tx - sx, H.ty - sy, H.tz - sz);
    H.cone.visible = H.disc.visible = night > 0.02;
    if (H.cone.visible){
      H.cone.position.set(sx, sy, sz); H.cone.lookAt(H.tx, H.ty, H.tz); H.cone.scale.set(5, 5, L);
      // fade the beam when the camera is inside it, so it doesn't wash over the whole screen
      const cp = camera.position, ux = (H.tx - sx) / L, uy = (H.ty - sy) / L, uz = (H.tz - sz) / L, t = clamp((cp.x - sx) * ux + (cp.y - sy) * uy + (cp.z - sz) * uz, 0, L);
      const dA = Math.hypot(cp.x - sx - ux * t, cp.y - sy - uy * t, cp.z - sz - uz * t), r = 5 * t / L;
      H.cone.material.opacity = 0.09 * night * clamp((dA - r) / 6, 0.12, 1);
      H.disc.position.set(H.tx, H.ty + 0.09, H.tz); H.disc.material.opacity = (sees ? 0.3 : 0.2) * night;
    }
    return sees;
  }
  function heliOff(){ heli.active = false; heli.mesh.visible = false; heli.spot.intensity = 0; RX.heli.cone.visible = RX.heli.disc.visible = false; }
  // rotor noise: filtered noise chopped by a slow beat (the blades), louder as it gets closer
  function heliSound(on, d){
    if (!game.actx) return;
    if (!RX.hs){
      if (!on) return;
      const A = game.actx, n = A.createBuffer(1, A.sampleRate, A.sampleRate), ch = n.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
      const src = A.createBufferSource(); src.buffer = n; src.loop = true;
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 320; lp.Q.value = 0.9;
      const am = A.createGain(); am.gain.value = 0.55; const lfo = A.createOscillator(); lfo.frequency.value = 11.5; const lfoG = A.createGain(); lfoG.gain.value = 0.55; lfo.connect(lfoG); lfoG.connect(am.gain);
      const hum = A.createOscillator(); hum.type = 'triangle'; hum.frequency.value = 46; const humG = A.createGain(); humG.gain.value = 0.35;
      const out = A.createGain(); out.gain.value = 0;
      src.connect(lp); lp.connect(am); hum.connect(humG); humG.connect(am); am.connect(out); toBus(out, 0.12);
      src.start(); lfo.start(); hum.start(); RX.hs = { out };
    }
    const v = on && !game.muted ? Math.pow(clamp(1 - d / 480, 0, 1), 1.6) * 0.55 : 0;
    RX.hs.out.gain.setTargetAtTime(v, game.actx.currentTime, 0.25);
  }
  onHook('frame', () => {
    const H = RX.heli;
    if (!heli.active){ if (H.cone.visible || H.disc.visible) H.cone.visible = H.disc.visible = false; if (RX.hsOn){ RX.hsOn = false; heliSound(false, 0); } return; }
    RX.hsOn = true;
    heliSound(game.state === 'play' && !game.inSpace, Math.hypot(heli.x - camera.position.x, H.y - camera.position.y, heli.z - camera.position.z));
  });
  // minimap: the helicopter (spinning rotor over a flashing dot) and the patch of ground its light is on
  function heliMini(mm, s){
    const k = 1 / s, H = RX.heli, red = SET.cb ? '#ffa000' : '#ff2040';
    mm.fillStyle = 'rgba(255,246,216,.28)'; mm.strokeStyle = 'rgba(255,246,216,.85)'; mm.lineWidth = 1.5 * k; mm.beginPath(); mm.arc(H.tx, H.tz, 11, 0, Math.PI * 2); mm.fill(); mm.stroke();
    mm.save(); mm.translate(heli.x, heli.z); mm.fillStyle = (performance.now() / 300 | 0) % 2 ? red : '#2f6bff'; mm.beginPath(); mm.arc(0, 0, 4.5 * k, 0, Math.PI * 2); mm.fill();
    mm.rotate(game.time * 9); mm.strokeStyle = '#f4f4f4'; mm.lineWidth = 2 * k; mm.beginPath(); mm.moveTo(-10 * k, 0); mm.lineTo(10 * k, 0); mm.moveTo(0, -10 * k); mm.lineTo(0, 10 * k); mm.stroke();
    mm.restore();
  }

  /* ================= drag races on the South Expressway ================= */
  // the long straight of the expressway's return leg: start near the city edge, race south, away from the city
  const DRAG = (() => {
    const R = LG.LX && LG.LX.roads.find(r => r.name === 'South Expressway'); if (!R) return null;
    const yAt = s => { const f = clamp(s, 0, R.len); let lo = 0, hi = R.n - 1; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (R.s[m] <= f) lo = m; else hi = m; } const k = (f - R.s[lo]) / ((R.s[hi] - R.s[lo]) || 1);
      return { i: lo, x: lerp(R.x[lo], R.x[hi], k), z: lerp(R.z[lo], R.z[hi], k), y: lerp(R.y[lo], R.y[hi], k), tx: R.tx[lo], tz: R.tz[lo] }; };
    const S0 = R.len - 80;
    // a point on the southbound carriageway: d metres down the strip, lat metres out from the median
    const at = (d, lat) => { const P = yAt(S0 - d); return { x: P.x - P.tz * lat, z: P.z + P.tx * lat, y: P.y, h: Math.atan2(P.tx, P.tz) + Math.PI, i: P.i }; };
    return { R, S0, at, lanes: [6.9, 3.3, 10.5, 13.9], gears: [0, 0.3, 0.5, 0.67, 0.83, 1.01] };
  })();
  const gearU = (v, vmax, g) => (v / vmax - DRAG.gears[g]) / (DRAG.gears[g + 1] * 0.995 - DRAG.gears[g]);   // 0 = bottom of this gear, 1 = rev limiter
  const DRAG_NAMES = ['Turbo Thambi', 'Vroom Vani', 'Kick-start Kumar', 'Nitro Nandini', 'Speedy Selvi', 'Rocket Raju', 'Zoom Zarina', 'Gear-shift Guru'];
  const DRAG_COLS = [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a, 0xff8a3a, 0xb48cff];
  const dragBest = () => game.save.drag || (game.save.drag = { b400: 0, b800: 0, react: 0, wins: 0 });
  const dSpd = v => SET.mph ? Math.round(v * 2.23694) + ' mph' : Math.round(v * 3.6) + ' km/h';
  const dSec = t => t.toFixed(3) + ' s';

  // ---- the strip: start line, finish lines, the start-light pole, a finish arch, the press-F spot ----
  if (DRAG){
    const parts = [], lines = [], ck = document.createElement('canvas'); ck.width = 256; ck.height = 32; const cg = ck.getContext('2d');
    for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++){ cg.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; cg.fillRect(i * 8, j * 8, 8, 8); }
    const ckTex = new THREE.CanvasTexture(ck);
    const lineAt = (d, mat) => { const P = DRAG.at(d, 8.5); const m = new THREE.Mesh(new THREE.PlaneGeometry(14, d ? 1.6 : 0.6).rotateX(-Math.PI / 2), mat); m.position.set(P.x, P.y + 0.06, P.z); m.rotation.y = P.h; m.receiveShadow = true; lines.push(m); return m; };
    const offs = { polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
    lineAt(0, new THREE.MeshLambertMaterial(Object.assign({ color: 0xf4f4f4 }, offs)));
    const ckMat = new THREE.MeshLambertMaterial(Object.assign({ map: ckTex }, offs)); lineAt(400, ckMat); lineAt(800, ckMat);
    // the start-light pole in the median, facing the cars
    const T = DRAG.at(-3, 0.75), G = (geo, x, y, z, c) => paintGeo(geo.translate(x, y, z), c);
    parts.push(G(new THREE.BoxGeometry(0.22, 4.6, 0.22), 0, 2.3, 0, 0x50545a), G(new THREE.BoxGeometry(0.7, 2.6, 0.3), 0, 3.6, 0, 0x15161a), G(new THREE.BoxGeometry(0.9, 0.12, 0.5), 0, 4.95, 0, 0xffd166));
    const pole = new THREE.Mesh(mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })); pole.position.set(T.x, T.y, T.z); pole.rotation.y = T.h + Math.PI;
    const lamps = new THREE.InstancedMesh(new THREE.CircleGeometry(0.17, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), 7), M = new THREE.Matrix4();
    for (let i = 0; i < 7; i++){ M.makeTranslation(0, 4.65 - i * 0.36, 0.16); lamps.setMatrixAt(i, M); lamps.setColorAt(i, new THREE.Color(0x222222)); }
    pole.add(lamps); lamps.frustumCulled = false;
    // the finish arch (moved to the finish line of the race you pick)
    const ap = [G(new THREE.BoxGeometry(0.5, 7, 0.5), -7.6, 3.5, 0, 0xf4f4f4), G(new THREE.BoxGeometry(0.5, 7, 0.5), 7.6, 3.5, 0, 0xf4f4f4), G(new THREE.BoxGeometry(15.7, 0.3, 0.6), 0, 7.1, 0, 0x2a1a3a)];
    const arch = new THREE.Mesh(mergeColored(ap), new THREE.MeshLambertMaterial({ vertexColors: true }));
    const bc = document.createElement('canvas'); bc.width = 512; bc.height = 64; const bg = bc.getContext('2d');
    for (let i = 0; i < 64; i++) for (let j = 0; j < 8; j++){ bg.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; bg.fillRect(i * 8, j * 8, 8, 8); }
    bg.fillStyle = '#ff4fa3'; bg.fillRect(150, 6, 212, 52); bg.fillStyle = '#fff'; bg.font = '700 44px Teko, "Arial Narrow", sans-serif'; bg.textAlign = 'center'; bg.textBaseline = 'middle'; bg.fillText('FINISH', 256, 34);
    const ban = new THREE.Mesh(new THREE.PlaneGeometry(15, 1.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(bc), side: THREE.DoubleSide })); ban.position.set(0, 6, 0); arch.add(ban);
    const lab = makeLabel('DRAG STRIP', '#ffd166', 12), l4 = makeLabel('400 m', '#ffd166', 8), l8 = makeLabel('800 m', '#ffd166', 8);
    const P0 = DRAG.at(-6, 15.2); lab.position.set(P0.x, P0.y + 7, P0.z);
    const P4 = DRAG.at(400, 15.2), P8 = DRAG.at(800, 15.2); l4.position.set(P4.x, P4.y + 4, P4.z); l8.position.set(P8.x, P8.y + 4, P8.z);
    const grp = new THREE.Group(); grp.add(pole, arch, lab, l4, l8, ...lines); grp.visible = false; scene.add(grp);
    const beacon = makeBeacon(0xffd166); const B = DRAG.at(-14, 6.9); beacon.position.set(B.x, B.y, B.z); beacon.visible = false;
    Object.assign(DRAG, { grp, lamps, arch, beacon, spot: B, mid: DRAG.at(400, 8), visT: 0 });
    DRAG.setArch = d => { const P = DRAG.at(d, 8.5); arch.position.set(P.x, P.y, P.z); arch.rotation.y = P.h; };
    DRAG.setArch(400);
  }
  // the start lights: 0-1 stage (white), 2-4 amber, 5 green, 6 red (jumped the start)
  function dragLamps(on){
    if (!DRAG) return; const C = new THREE.Color(), cb = SET.cb;
    const lit = [0xf4f4f4, 0xf4f4f4, 0xffb020, 0xffb020, 0xffb020, 0x3dff7a, cb ? 0xff8a00 : 0xff1f3d];
    for (let i = 0; i < 7; i++) DRAG.lamps.setColorAt(i, C.setHex(on[i] ? lit[i] : 0x241c28).multiplyScalar(on[i] ? HDR * 1.5 : 1));
    DRAG.lamps.instanceColor.needsUpdate = true;
  }
  // show the strip only when you're near it; F starts a drag race at the start line
  onHook('frame', realDt => {
    if (!DRAG || (DRAG.visT -= realDt) > 0) return; DRAG.visT = 0.4;
    const cp = camera.position, near = (game.mode === 'free' || !!RX.drag) && !game.inSpace && Math.hypot(cp.x - DRAG.mid.x, cp.z - DRAG.mid.z) < 1500;
    DRAG.grp.visible = near; DRAG.beacon.visible = near && !RX.drag && !game.mission && game.mode === 'free';
  });
  MARK_FINDERS.push((speed, f) => {
    if (!DRAG || RX.drag || game.onFoot || game.inPlane || Math.hypot(f.x - DRAG.spot.x, f.z - DRAG.spot.z) > 16) return null;
    if (game.heat > 0) return { label: 'Lose the police first', go: () => banner('', 'Lose the police first', 'var(--pink)') };
    return { label: 'Drag race · 400 m or 800 m', go: () => openDragPick('play') };
  });
  MAP_DRAWERS.push({
    mini(mm, s){ if (!DRAG || game.mode !== 'free' || RX.drag) return; mm.fillStyle = '#ffd166'; mm.beginPath(); mm.arc(DRAG.spot.x, DRAG.spot.z, 8 / s, 0, Math.PI * 2); mm.fill(); },
    world(g, X, Z, k, label, on){ if (!DRAG || game.mode !== 'free' || !on('fun')) return; const A = DRAG.at(0, 8), E = DRAG.at(800, 8); g.strokeStyle = '#ffd166'; g.lineWidth = Math.max(2.5, 12 * k); g.setLineDash([7, 5]); g.beginPath(); g.moveTo(X(A.x), Z(A.z)); g.lineTo(X(E.x), Z(E.z)); g.stroke(); g.setLineDash([]); },
    places(add){ if (DRAG && game.mode === 'free') add({ id: 'drag', kind: 'fun', ic: 'flag', col: '#ffd166', x: DRAG.spot.x, z: DRAG.spot.z, name: 'Drag strip', what: 'Drag races over 400 or 800 metres', imp: 58, lk: 0.12 }); }
  });

  // ---- picking a race ----
  const dragCfg = { dist: +(store.get('roadRiot.dragDist') || 400), n: +(store.get('roadRiot.dragN') || 3), from: 'menu' };
  function openDragPick(from){
    if (!DRAG) return;
    dragCfg.from = from;
    if (from === 'play'){ if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; } game.state = 'result'; $('touch').hidden = true; }
    else { $('menu').hidden = true; $('racePick').hidden = true; }
    renderDragPick(); $('dragPick').hidden = false;
  }
  function renderDragPick(){
    document.querySelectorAll('#dpDist button').forEach(b => b.classList.toggle('primary', +b.dataset.dd === dragCfg.dist));
    document.querySelectorAll('#dpRiv button').forEach(b => b.classList.toggle('primary', +b.dataset.dr === dragCfg.n));
    const B = dragBest(), pi = carPI(game.save.current), c = classOf(pi);
    $('dpBest').textContent = `Your car: class ${c[0]} ${pi} · rivals drive the same class · Best 400 m: ${B.b400 ? dSec(B.b400) : 'none yet'} · Best 800 m: ${B.b800 ? dSec(B.b800) : 'none yet'}` + (game.player && (game.player.dmg || 0) > 0.35 ? ' · Your car is damaged and slower: a mechanic 🔧 can fix it' : '');
    $('dpKeys').textContent = rxTouch() ? 'Press GAS when the light turns GREEN. Tap SHIFT when the shift light glows!' : `Press ${keyName('gas')} when the light turns GREEN. Press ${keyLabel(game.userKeys.gearup || 'KeyK')} to change gear when the shift light glows!`;
  }
  document.querySelectorAll('#dpDist button').forEach(b => b.onclick = () => { dragCfg.dist = +b.dataset.dd; store.set('roadRiot.dragDist', String(dragCfg.dist)); renderDragPick(); });
  document.querySelectorAll('#dpRiv button').forEach(b => b.onclick = () => { dragCfg.n = +b.dataset.dr; store.set('roadRiot.dragN', String(dragCfg.n)); renderDragPick(); });
  $('dpBack').onclick = () => { $('dragPick').hidden = true; if (dragCfg.from === 'play') resume(); else openMenu(); };
  $('dpGo').onclick = () => { $('dragPick').hidden = true; dragGo(); };
  $('mDrag').onclick = () => openDragPick('menu');
  function dragGo(){
    // from the menu: make sure we're driving a car in Free Roam first
    if (game.mode === 'free' && !game.inPlane && !game.inSpace && !game.inRocket && !game.inSurface){
      if (game.mission){ banner('', 'Finish the mission first (or press X)', 'var(--pink)'); openMenu(); return; }
      if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); if (dragCfg.from === 'play') resume(); else openMenu(); return; }
      if (game.onFoot){ if (dragCfg.from !== 'play'){ startMode('free'); } else { resume(); banner('', 'Get in a car first', 'var(--pink)'); return; } }
      else resume();
    } else startMode('free');
    dragBegin(dragCfg.dist, dragCfg.n);
  }
  // ---- the race itself ----
  function dragBegin(...a){ return api.dragBegin.apply(this, a); }   // wrappable: wrap('dragBegin', next => …)
  function dragBeginBase(dist, n){
    if (!DRAG || !game.player || game.onFoot) return;
    dragClear();
    const P = statsFor(game.player), pi = perfIndex(P), mine = game.save.current;
    // rivals: cars from the same class, as close to your car's performance number as possible
    const pool = CARS.filter(c => c.id !== mine && !c.plane && !c.monster && !c.bike && c.size && c.max).map(c => ({ c, d: Math.abs(carPI(c.id, false) - pi) })).sort((a, b) => a.d - b.d).slice(0, 14);
    for (let k = pool.length - 1; k > 0; k--){ const j = Math.floor(Math.random() * (k + 1)); [pool[k], pool[j]] = [pool[j], pool[k]]; }
    const names = DRAG_NAMES.slice().sort(() => Math.random() - 0.5), D = RX.drag = {
      dist, st: 'stage', t: 0, gear: 0, gears: DRAG.gears, vmax: Math.max(10, P.max * 1.05), u: 0, limT: 0, boostT: 0, bogT: 0, holdT: 0,
      react: null, jump: false, launch: '', shifts: [], t100: null, top: 0, fin: null, prog: 0, lat: DRAG.lanes[0], nosSave: game.nos, rivals: [], treeAt: 0, msg: '', rateT: 0, padB: false
    };
    for (let k = 0; k < n && k < pool.length; k++){
      const spec = pool[k].c, st = statsFor({ spec, owned: false }), car = newCar(makeCar(spec, DRAG_COLS[k % DRAG_COLS.length], 'player', null, { rim: [RIMS.black, RIMS.silver, RIMS.bronze][k % 3], glow: 0 }), spec);
      const label = makeLabel(names[k], '#ffffff', 3.6); label.userData.dy = k % 2 ? 3.3 : 4.1; scene.add(label);
      D.rivals.push({ car, label, name: names[k], spec, P: st, gk: 1.12 + (st.grip - 8) * 0.085, df: spec.size[1] <= 0.55 ? 0.00011 : 0.00003,
        lat: DRAG.lanes[k + 1], prog: 0, v: 0, gear: 0, cutT: 0, bogT: 0, react: 0.17 + Math.random() * 0.3, shiftAt: 0.86 + Math.random() * 0.12, fin: null });
    }
    DRAG.setArch(dist);
    const S = DRAG.at(0, D.lat); placePlayer(S.x, S.z, S.h); game.player.vx = game.player.vz = 0; game.player.burst = 0;
    game.nos = 0; setWaypoint(null); dragRivalsStep(0);
    $('dragHud').hidden = false; $('dragHud').classList.toggle('cb', !!SET.cb); $('dragShift').hidden = !rxTouch();
    $('dhDist').textContent = dist + ' m'; dragLamps([0, 0, 0, 0, 0, 0, 0]); dragTree([0, 0, 0, 0, 0, 0, 0], 'Line up…');
    banner('DRAG RACE · ' + dist + ' M', rxTouch() ? 'GAS on green · SHIFT at the glow' : `${keyName('gas')} on green · ${keyLabel(game.userKeys.gearup || 'KeyK')} to shift`, 'var(--gold)');
    ST.dragRaces = (ST.dragRaces || 0) + 1;
  }
  function dragClear(...a){ return api.dragClear.apply(this, a); }   // wrappable: wrap('dragClear', next => …)
  function dragClearBase(){
    const D = RX.drag; if (!D) return;
    for (const r of D.rivals) freeObj(r.car.mesh, r.label);
    RX.drag = null; game.nos = Math.max(game.nos, D.nosSave || 0);
    $('dragHud').hidden = true; $('dragShift').hidden = true;
  }
  function dragAbort(msg){ dragClear(); if (msg) banner('DRAG RACE OVER', msg, 'var(--pink)'); }
  onHook('start', () => { $('dragRes').hidden = true; $('dragPick').hidden = true; if (RX.drag) dragClear(); });
  // where a car is along the strip and how far it is from its lane
  function dragPos(c, lat){
    const A = DRAG.at(0, lat), fx = Math.sin(A.h), fz = Math.cos(A.h), prog = (c.x - A.x) * fx + (c.z - A.z) * fz;
    const L = DRAG.at(prog, lat), e = (c.x - L.x) * Math.cos(L.h) - (c.z - L.z) * Math.sin(L.h);
    return { prog, e, h: L.h };
  }
  // the rivals: one line of physics each (the same engine and tyre sums as your car, gear changes included)
  function rivalAcc(r, v){
    const arc = game.driveArcade, P = r.P, mu = 1 - game.rainI * 0.3, gripA = mu * game.GRAV * r.gk * (arc ? 1.9 : 1) * (1 + r.df * v * v);
    const a0 = Math.min(P.accel * (arc ? 0.85 : 0.45), gripA * (arc ? 1.6 : 1.05)), pw = a0 * P.max * (arc ? 0.75 : 0.4), roll = SURF.road.roll, drag = Math.max(0, pw / P.max - roll) / (P.max * P.max);
    return Math.min(a0, pw / Math.max(v, 1)) - drag * v * v - (v > 0.1 ? roll : 0);
  }
  function rivalTick(...a){ return api.rivalTick.apply(this, a); }   // wrappable: wrap('rivalTick', next => …)
  function rivalTickBase(r, dt, tt, dist){
    if (tt < r.react) return;
    const vmax = Math.max(10, r.P.max * 1.05), G = DRAG.gears, u = gearU(r.v, vmax, r.gear);
    if (r.gear < G.length - 2 && u >= r.shiftAt){ if (u < 0.86) r.bogT = 0.4; r.gear++; r.cutT = 0.12; r.shiftAt = 0.84 + Math.random() * 0.16; }
    let a = rivalAcc(r, r.v); if (a > 0){ if (u >= 1 && r.gear < G.length - 2) a = 0; if (r.cutT > 0) a *= 0.35; if (r.bogT > 0) a *= 0.7; }
    if (r.fin !== null) a = Math.min(a, -4);
    r.cutT -= dt; r.bogT -= dt; r.v = Math.max(0, r.v + a * dt); r.prog += r.v * dt;
    if (r.fin === null && r.prog >= dist) r.fin = tt - (r.prog - dist) / Math.max(r.v, 1);
  }
  function dragRivalsStep(dt){
    const D = RX.drag, tt = D.st === 'run' || D.st === 'done' ? D.tg : -1;
    for (const r of D.rivals){
      if (tt >= 0 && dt > 0) rivalTick(r, dt, tt, D.dist);
      const P = DRAG.at(r.prog, r.lat), c = r.car; c.x = P.x; c.z = P.z; c.y = c.gy = P.y; c.h = P.h; c.vx = Math.sin(P.h) * r.v; c.vz = Math.cos(P.h) * r.v;
      const Q = DRAG.at(r.prog + 3, r.lat); syncMesh(c, -Math.atan2(Q.y - P.y, 3)); r.label.position.set(c.x, c.y + r.label.userData.dy, c.z); r.label.visible = Math.abs(c.x - camera.position.x) + Math.abs(c.z - camera.position.z) > 14;
    }
  }
  function dragTree(on, txt){
    $('dragTree').querySelectorAll('i').forEach((el, i) => el.classList.toggle('on', !!on[i]));
    if (txt !== undefined && $('dhTreeTxt').textContent !== txt) $('dhTreeTxt').textContent = txt;
  }
  function dragRate(q, col){ const el = $('dhRate'); el.textContent = q; el.style.color = col; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
  const RATE_COL = { PERFECT: 'var(--gold)', GOOD: 'var(--cyan)', EARLY: 'var(--peach)', LATE: 'var(--pink)' };
  function dragShift(){
    const D = RX.drag; if (!D || D.st !== 'run' || D.react === null) return;
    if (D.gear >= D.gears.length - 2){ dragRate('TOP GEAR', 'var(--mute)'); return; }
    const q = D.limT > 0.45 ? 'LATE' : D.u >= 0.86 && D.limT <= 0.18 ? 'PERFECT' : D.u >= 0.7 ? 'GOOD' : 'EARLY';
    D.gear++; D.limT = 0; D.shifts.push(q); game.player.shiftCut = 0.12;
    const sh = Math.sin(game.player.h), ch = Math.cos(game.player.h), kick = q === 'PERFECT' ? 1.6 : q === 'GOOD' ? 0.6 : 0;
    game.player.vx += sh * kick; game.player.vz += ch * kick;
    if (q === 'PERFECT'){ D.boostT = 0.7; blip(1500, .07, 'triangle'); setTimeout(() => blip(1900, .09, 'triangle'), 70); }
    if (q === 'EARLY') D.bogT = 0.6;
    dragRate(q, RATE_COL[q]);
  }
  addEventListener('keydown', e => {
    if (game.rebinding || e.repeat || (e.target && e.target.id === 'adminIn')) return;
    if (keyCode(e.code) === 'KeyK' && game.state === 'play' && RX.drag){ e.preventDefault(); dragShift(); }
  });
  $('dragShift').addEventListener('pointerdown', e => { e.preventDefault(); dragShift(); });
  ACTIONS.push(['gearup', 'Gear up (drag race)', 'KeyK']); ACT_DEF.gearup = 'KeyK'; buildTR();
  // your car during a drag race: held at the line, the rev limiter, launch and shift boosts, a bog after an early shift
  wrap('mfxCarMods', _mods => (P, dt) => {
      _mods(P, dt);
      const D = RX.drag; if (!D || !game.player || game.onFoot) return;
      if (D.st === 'stage' || D.st === 'tree' || D.holdT > 0 || D.st === 'done'){ P.accel = 0; return; }
      if (gearU(vFr(game.player), D.vmax, D.gear) >= 1 && D.gear < D.gears.length - 2){ P.accel = 0; return; }   // the rev limiter: change up!
      if (D.boostT > 0) P.accel *= 1.15;
      if (D.bogT > 0) P.accel *= 0.55;
    });
  onHook('play', dt => {
    const D = RX.drag; if (!D) return;
    if (game.mode !== 'free' || !game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket){ dragAbort(''); return; }
    if (game.heat > 0) setHeat(0); game.nos = 0;
    // keep the strip clear of the expressway's own traffic going our way
    for (const c of LG.LX.cars) if (c.dir < 0 && c.s > DRAG.S0 - D.dist - 380 && c.s < DRAG.S0 + 160){ c.s = DRAG.S0 - D.dist - 520 - Math.random() * 300; c.mesh.visible = false; }
    const pos = dragPos(game.player, D.lat), vF = vFr(game.player); D.prog = pos.prog; if (D.st !== 'stage' || D.t > 0 || LG.ahGate(D, dt)) D.t += dt;   // staging waits for you (group AH)
    if (Math.abs(pos.e) > 24 || pos.prog < -40 || pos.prog > D.dist + 700){ dragAbort('You left the drag strip'); return; }
    // lane keeping: hands off the steering and the car stays in its lane
    if (!keys.left && !keys.right && !game.padSteer && (D.st === 'run' || D.st === 'done')){
      const k = Math.min(1, dt * 2.2); game.player.h += wrapA(pos.h - game.player.h) * Math.min(1, dt * 4);
      game.player.x -= Math.cos(pos.h) * pos.e * k; game.player.z += Math.sin(pos.h) * pos.e * k;
    }
    // rivals are solid
    for (const r of D.rivals){
      const dx = game.player.x - r.car.x, dz = game.player.z - r.car.z, al = dx * Math.sin(pos.h) + dz * Math.cos(pos.h), ac = dx * Math.cos(pos.h) - dz * Math.sin(pos.h);
      if (Math.abs(al) < 4.6 && Math.abs(ac) < 2.2){ const pu = (Math.sign(ac) || 1) * (2.2 - Math.abs(ac)); game.player.x += Math.cos(pos.h) * pu; game.player.z -= Math.sin(pos.h) * pu; game.player.vx *= 0.985; game.player.vz *= 0.985; }
    }
    const G = D.gears; D.u = gearU(vF, D.vmax, D.gear);
    if (D.st === 'stage' || D.st === 'tree'){
      const S = DRAG.at(0, D.lat); game.player.x = S.x; game.player.z = S.z; game.player.h = S.h; game.player.vx = game.player.vz = 0;
    }
    if (D.st === 'stage'){
      const pre = D.t > 0.5, stg = D.t > 1.0;
      if (keys.gas && stg){ D.t = 1.0; dragTree([1, 1, 0, 0, 0, 0, 0], 'Let go of ' + keyName('gas') + '!'); }
      else dragTree([pre, stg, 0, 0, 0, 0, 0], stg ? 'Staged · wait for green' : 'Line up…');
      dragLamps([pre, stg, 0, 0, 0, 0, 0]);
      if (D.t > 1.7 && !keys.gas){ D.st = 'tree'; D.t = 0; D.treeAt = 0.5 + Math.random() * 1.1; }
    } else if (D.st === 'tree'){
      const k = D.t < D.treeAt ? -1 : Math.floor((D.t - D.treeAt) / 0.5);
      if (keys.gas && !D.jump){ D.jump = true; blip(180, .4, 'sawtooth'); dragRate('TOO EARLY!', 'var(--pink)'); }
      const on = [1, 1, k >= 0, k >= 1, k >= 2, 0, D.jump ? 1 : 0];
      dragTree(on, D.jump ? 'RED LIGHT · too early!' : 'Wait for green…'); dragLamps(on);
      if (k >= 0 && k !== D.lastK && k < 3){ blip(620, .08, 'square'); } D.lastK = k;
      if (k >= 3){
        D.st = 'run'; D.t = 0; D.tg = 0; D.holdT = D.jump ? 0.6 : 0; blip(1250, .3, 'triangle');
        const g = [1, 1, 0, 0, 0, 1, D.jump ? 1 : 0]; dragTree(g, D.jump ? 'Penalty: wait…' : 'GO!'); dragLamps(g);
      }
    } else if (D.st === 'run' || D.st === 'done'){
      D.tg += dt; D.holdT -= dt; D.boostT -= dt; D.bogT -= dt;
      if (D.st === 'run'){
        if (D.react === null && keys.gas && D.holdT <= 0){
          D.react = D.tg; const r = D.react;
          if (D.jump){ D.launch = 'RED LIGHT'; dragRate('GO!', 'var(--mute)'); }
          else { D.launch = r < 0.2 ? 'PERFECT' : r < 0.4 ? 'GOOD' : 'SLOW';
            const kick = r < 0.2 ? 2.5 : r < 0.4 ? 1 : 0; game.player.vx += Math.sin(game.player.h) * kick; game.player.vz += Math.cos(game.player.h) * kick; if (r < 0.2) D.boostT = 0.8;
            dragRate(D.launch === 'SLOW' ? 'SLOW START' : D.launch + ' LAUNCH', D.launch === 'PERFECT' ? 'var(--gold)' : D.launch === 'GOOD' ? 'var(--cyan)' : 'var(--peach)'); }
          dragTree([0, 0, 0, 0, 0, 1, D.jump ? 1 : 0], 'Reaction ' + r.toFixed(3) + ' s');
        }
        if (D.react !== null && D.u >= 0.999 && D.gear < G.length - 2) D.limT += dt;
        if (D.t100 === null && vF >= (SET.mph ? 26.822 : 27.778)) D.t100 = D.tg;
        D.top = Math.max(D.top, vF);
        if (D.prog >= D.dist){ D.fin = D.tg - (D.prog - D.dist) / Math.max(vF, 1); D.st = 'done'; D.t = 0; dragTree([0, 0, 0, 0, 0, 0, 0], 'FINISH!'); dragLamps([0, 0, 0, 0, 0, 0, 0]); blip(990, .2, 'triangle'); setTimeout(() => blip(1320, .3, 'triangle'), 120); }
        if (D.tg > 40 && D.react === null){ dragAbort('You didn\'t start'); return; }
        if (D.tg > 90){ dragAbort('Too slow'); return; }
      } else {
        // over the line: ease off and slow down by yourself
        const k = Math.exp(-0.9 * dt); game.player.vx *= k; game.player.vz *= k;
        if (D.t > 2.4){ dragResults(); return; }
      }
    }
    dragRivalsStep(dt);
    // the dashboard: gear, revs, shift light, distance left and your place
    if (game.state !== 'play' || !RX.drag) return;
    const rpm = D.st === 'run' && D.react !== null ? clamp(0.2 + D.u * 0.78, 0, 1) : keys.gas && D.st !== 'done' ? 0.5 + Math.sin(game.time * 30) * 0.05 : 0.15;
    $('dhRpm').style.width = (rpm * 100).toFixed(1) + '%';
    const shiftNow = D.st === 'run' && D.react !== null && D.u >= 0.86 && D.gear < G.length - 2;
    $('dhLight').classList.toggle('on', shiftNow); $('dhLight').classList.toggle('lim', shiftNow && D.u >= 0.999 && (game.time * 10 | 0) % 2 === 0);
    $('dhGear').textContent = D.gear + 1;
    const left = Math.max(0, D.dist - D.prog); $('dhLeft').textContent = D.st === 'done' ? 'FINISHED' : Math.round(left) + ' m to go';
    let place = 1; for (const r of D.rivals) if (r.prog > D.prog + 0.5) place++;
    $('dhPlace').textContent = D.st === 'stage' || D.st === 'tree' ? '' : ord(place) + ' / ' + (D.rivals.length + 1);
    $('dhTime').textContent = D.st === 'run' ? D.tg.toFixed(2) + ' s' : D.st === 'done' && D.fin !== null ? D.fin.toFixed(3) + ' s' : '';
    $('dhHint').textContent = shiftNow ? (rxTouch() ? 'SHIFT!' : 'SHIFT! ' + keyLabel(game.userKeys.gearup || 'KeyK')) : '';
    // a game controller's right bumper changes gear too
    if (PAD.on && navigator.getGamepads){ const g = [...navigator.getGamepads()].find(p => p && p.connected), b = !!(g && g.buttons[5] && g.buttons[5].pressed); if (b && !D.padB) dragShift(); D.padB = b; }
  });
  function dragResults(...a){ return api.dragResults.apply(this, a); }   // wrappable: wrap('dragResults', next => …)
  function dragResultsBase(){
    const D = RX.drag; if (!D || D.fin === null) return;
    // rivals still racing: work out when they'll cross the line
    for (const r of D.rivals){ let tt = D.tg; const c = Object.assign({}, r); for (let i = 0; i < 4000 && c.fin === null; i++){ tt += 1 / 60; rivalTick(c, 1 / 60, tt, D.dist); } r.fin = c.fin === null ? 99 : c.fin; }
    const all = [{ name: 'You', t: D.fin, me: true }, ...D.rivals.map(r => ({ name: r.name, t: r.fin }))].sort((a, b) => a.t - b.t), place = all.findIndex(o => o.me) + 1;
    const B = dragBest(), key = 'b' + D.dist, nb = !B[key] || D.fin < B[key]; if (nb) B[key] = +D.fin.toFixed(3);
    if (D.react !== null && !D.jump && (!B.react || D.react < B.react)) B.react = +D.react.toFixed(3);
    const perf = D.shifts.filter(q => q === 'PERFECT').length, base = D.dist === 800 ? 9000 : 5000, n = D.rivals.length;
    const prize = Math.round(base * ([1, 0.45, 0.25, 0.1][place - 1] || 0.1) * (0.55 + 0.15 * n)) + perf * 250 + (D.launch === 'PERFECT' ? 500 : 0);
    const xp = (place === 1 ? 150 + n * 40 : 70) + perf * 20 + (D.dist === 800 ? 50 : 0);
    if (place === 1){ B.wins = (B.wins || 0) + 1; ST.dragWins = (ST.dragWins || 0) + 1; }
    addCash(prize); addXP(xp, 'Drag race'); persist();
    gameEvent('drag', { place, t: D.fin, dist: D.dist, react: D.react, perfect: perf });
    const cnt = q => D.shifts.filter(x => x === q).length;
    $('drKick').textContent = 'Drag race · ' + D.dist + ' m';
    $('drPlace').textContent = place === 1 ? 'YOU WIN!' : ord(place) + ' place'; $('drPlace').style.color = ['#ffd166', '#e6e6f0', '#e0a070'][place - 1] || '#d9b8d6';
    $('drTime').textContent = dSec(D.fin) + (nb ? ' · NEW BEST!' : '');
    const rows = [
      ['Reaction', D.jump ? 'Red light (too early)' : D.react !== null ? dSec(D.react) + ' · ' + (D.launch === 'SLOW' ? 'slow start' : D.launch.toLowerCase() + ' launch') : '—'],
      [SET.mph ? '0–60 mph' : '0–100 km/h', D.t100 !== null ? dSec(D.t100 - (D.react || 0)) : 'not reached'],
      ['Finish time', dSec(D.fin)], ['Top speed', dSpd(D.top)],
      ['Gear changes', D.shifts.length ? ['PERFECT', 'GOOD', 'EARLY', 'LATE'].map(q => cnt(q) ? cnt(q) + ' ' + q.toLowerCase() : '').filter(Boolean).join(' · ') : 'none'],
      ['Best ' + D.dist + ' m', dSec(B[key])]];
    $('drRows').replaceChildren(...rows.map(([a, b]) => { const r = document.createElement('div'); r.append(Object.assign(document.createElement('span'), { textContent: a }), Object.assign(document.createElement('b'), { textContent: b })); return r; }));
    $('drList').replaceChildren(...all.map((o, i) => { const r = document.createElement('div'); if (o.me) r.className = 'me'; r.textContent = `${ord(i + 1)} · ${o.name} · ${o.t >= 99 ? 'did not finish' : dSec(o.t)}`; return r; }));
    $('drCash').textContent = `+${fmtR(prize)} · +${xp} XP`;
    const dist = D.dist, n2 = D.rivals.length; dragClear(); RX.last = { dist, n: n2 };
    $('dragRes').hidden = false; $('touch').hidden = true; game.state = 'result';
  }
  $('drAgain').onclick = () => { $('dragRes').hidden = true; resume(); const L = RX.last || dragCfg; dragBegin(L.dist, L.n); };
  $('drOn').onclick = () => { $('dragRes').hidden = true; resume(); };
}
