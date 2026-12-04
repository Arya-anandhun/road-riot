// @ts-nocheck — converted from src/legacy/690-AQ-people-city-life.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, AREAS, TP, clamp, game, gameEvent, lerp, onHook, wrapA } from '@core';

/** boots exactly where src/legacy/690-AQ-people-city-life.js used to run (src/modules/index.ts) */
export const slot = '690-AQ-people-city-life';

export function init(): void {
  const { nearestRoad, GFX_HIGH, scene, camera, post, ROADS, refl, paintGeo, mergeColored, HUM, makePerson,
    animPerson, humPose, focus, peds, PED_PLACERS, isTouch, inBuilding, SL, RX, ABX } = LG;
  // ---
  /*@@JS_AQ@@*/
  //AQSTART
  /* ================= group AQ: real people and city life =================
     People: every person (street walkers, bus riders, crossing walkers, crowds, vendors, filmers, festival crowds, drivers,
     riders, the player on foot) is drawn by HUM (see "person" near the top): proper bodies with heads, hair, necks, elbows,
     hands, knees and feet, Indian clothes and a real walk, all in two instanced draw calls. T. Nagar's crowd (group AK) now
     uses the same people.
     City life follows the clock (dayT): office workers walk to bus stops in the morning rush, yellow school buses and kids in
     uniform at the school gates (7:30-9 and 15:30-17), vendors push their carts out at dawn and home at night, tea stalls
     are busy at dawn and in the evening, packs of street dogs nap in the shade at midday, chase two-wheelers and bark at
     night, crows and pigeons sit on the electricity wires and fly off when you come close, joggers run along the Marina at
     dawn, families crowd the beach in the evening, and late at night only a few people are about. Open shops light up after
     dark. Everything here is built and moved only near you, and hidden in races.
     Sound helpers (group AR): window.AQ_EVENTS is a short list of { kind, x, z, t } (kinds: 'bark', 'birds', 'school',
     'bell', 'tea', 'shutter', 'vendor', 'kids', 'crowd') and gameEvent('aqLife', same) fires for each one;
     window.AQ_LIFE() returns where the busy spots near you are right now (dogs, birds, tea stalls, the school gate, beach). */
  const AQ = (() => {
    const PI = Math.PI, TAU = PI * 2, HQ = GFX_HIGH && !isTouch;
    // ---- draw people once a frame, just before the road reflection and the main picture
    let filled = false;
    const pr0 = post.render; post.render = function(sc, cam){ if (!(filled && sc === scene)){ try { HUM.fill(sc, cam); } catch (e){ console.error(e); } } filled = false; return pr0.apply(this, arguments); };
    const ru0 = refl.update; refl.update = function(cam){ try { HUM.fill(scene, cam); filled = true; } catch (e){ console.error(e); } return ru0.apply(this, arguments); };

    // ---- sound events for group AR
    const EV = []; window.AQ_EVENTS = EV;
    function ev(kind, x, z, extra){ const o = Object.assign({ kind, x, z, t: game.time }, extra || {}); EV.push(o); if (EV.length > 24) EV.shift(); gameEvent('aqLife', o); }

    // ---- T. Nagar's shoppers (group AK) become real people
    const TNP = [], TNC = TP.tnagar ? TP.tnagar[1] + 4.5 : 0;
    if (typeof LG.AKX !== 'undefined' && LG.AKX.TNG && LG.AKX.TNG.crowd){
      const T = LG.AKX.TNG;
      for (const P of T.crowd){ const m = makePerson(0, null, { kind: Math.random() < 0.58 ? 'woman' : 'man' }); m.visible = false; TNP.push(m); if (Math.random() < 0.25) HUM.setFlag(m, HUM.FL.bag, true); }
    }
    function tnPeople(){
      const T = LG.AKX.TNG, on = T.im.visible; T.im.visible = T.hd.visible = false;
      T.crowd.forEach((P, i) => { const m = TNP[i]; if (!m) return; m.visible = on; if (!on) return;
        const still = P.stop > 0 && !(P.dv > 0); m.position.set(P.x, P.y, P.z);
        m.rotation.y = P.dv > 0 ? (P.dx > 0 ? 0 : PI) : still ? (P.z > TNC ? PI : 0) : P.dir > 0 ? PI / 2 : -PI / 2;
        animPerson(m, P.dv > 0 ? game.time * 14 : P.ph, P.dv > 0 ? 1.5 : still ? 0.03 : 0.72, false); });
    }

    /* =====================================================================================================
       CITY LIFE BY THE CLOCK
       ===================================================================================================== */
    const hr = () => game.dayT * 24;
    const inW = (h, a, b) => a <= b ? h >= a && h < b : h >= a || h < b;
    const rnd = (a, b) => a + Math.random() * (b - a), pickA = a => a[Math.floor(Math.random() * a.length)];
    const lifeOff = () => game.mode !== 'free' || game.state !== 'play' || game.inSpace || game.inPlane || game.inRocket || !!(RX && RX.drag) || !!game.sprint || !!(game.mission && /race|sprint|drag|rally|chase|crew/i.test(String(game.mission.type || '')));
    const inCity = (x, z) => x > -490 && x < 500 && z > -490 && z < 490;
    // how busy the streets are: very few people late at night, more in the rush hours
    function dens(h){ if (inW(h, 0.5, 4.5)) return 0.15; if (inW(h, 4.5, 6)) return 0.45; if (inW(h, 22.5, 0.5)) return 0.35; if (inW(h, 21, 22.5)) return 0.6; if (inW(h, 8, 10) || inW(h, 17, 20)) return 1.25; return 1; }
    // late at night most of the old street walkers stay home (they are just not placed)
    PED_PLACERS.unshift((p, f) => {
      if (!inCity(f.x, f.z)) return false;
      if (p._aqI === undefined) p._aqI = Math.random();
      if (p._aqI > dens(hr())){ p.on = false; return true; }
      return false;
    });
    // a person standing on the pavement of a road: axis 'z' roads run north-south at x = c
    const swXZ = (ax, c, lat, s) => ax === 'z' ? [c + lat, s] : [s, c + lat];
    const pool = [];
    function getP(kind){ let P = pool.find(p => !p.used && p.kind === kind); if (!P){ P = { m: makePerson(0, null, { kind }), kind, used: false }; P.m.visible = false; pool.push(P); } P.used = true; P.m.visible = true; P.m.rotation.set(0, 0, 0); P.m.position.set(0, 0, 0); return P; }
    function freeP(P){ if (!P) return; P.used = false; P.m.visible = false; P.m.rotation.set(0, 0, 0); HUM.setFlag(P.m, HUM.FL.umb, false); }

    /* ---------- walkers: office workers to the bus stops, kids to school, strollers ---------- */
    const WN = HQ ? 22 : 12, W = [];
    function walkerKind(h){
      if (inW(h, 7.5, 10) && Math.random() < 0.55) return pickA(['office', 'office', 'officew']);
      if ((inW(h, 7.3, 9) || inW(h, 15.5, 17)) && Math.random() < 0.35) return pickA(['schoolboy', 'schoolgirl']);
      if (inW(h, 17, 19.5) && Math.random() < 0.35) return pickA(['office', 'officew']);
      return pickA(['man', 'woman', 'man', 'woman', 'boy', 'girl']);
    }
    function placeWalker(w, f){
      const h = hr(); w.P = getP(walkerKind(h)); w.m = w.P.m; w.st = 'walk'; w.wait = 0; w.stop = null;
      const stops = typeof ABX !== 'undefined' ? ABX.STOPS : [];
      if ((w.P.kind === 'office' || w.P.kind === 'officew') && stops.length){
        const near = stops.filter(S => Math.hypot(S.x - f.x, S.z - f.z) < 120);
        if (near.length){ const S = pickA(near); w.stop = S; w.ax = S.ax; w.lat = S.ax === 'z' ? S.x - S.c : S.z - S.c; w.c = S.c; w.s = S.s + (Math.random() < 0.5 ? -1 : 1) * rnd(18, 55); w.dir = Math.sign(S.s - w.s); w.goal = S.s + rnd(-2.5, 2.5); w.sp = rnd(1.3, 1.7); return true; }
      }
      for (let k = 0; k < 8; k++){
        const ax = Math.random() < 0.5 ? 'z' : 'x', c = nearestRoad((ax === 'z' ? f.x : f.z) + rnd(-110, 110)), s = (ax === 'z' ? f.z : f.x) + rnd(-110, 110), lat = (Math.random() < 0.5 ? -1 : 1) * rnd(10.4, 11.9);
        if (ROADS.some(r => Math.abs(r - s) < 13)) continue;
        const [x, z] = swXZ(ax, c, lat, s), d = Math.hypot(x - f.x, z - f.z); if (d < 30 || d > 125 || !inCity(x, z) || inBuilding(x, z, 1)) continue;
        w.ax = ax; w.c = c; w.lat = lat; w.s = s; w.dir = Math.random() < 0.5 ? 1 : -1; w.goal = null; w.sp = /school|boy|girl/.test(w.P.kind) ? rnd(1.2, 1.9) : rnd(1.0, 1.5); return true;
      }
      freeP(w.P); w.P = null; return false;
    }
    function walkers(dt, f, on){
      const want = on ? Math.round(WN * Math.min(1, dens(hr()))) : 0;
      while (W.length < WN) W.push({ P: null, ph: Math.random() * 6 });
      W.forEach((w, i) => {
        if (i >= want){ if (w.P){ freeP(w.P); w.P = null; } return; }
        if (!w.P){ if (Math.random() < dt * 2) placeWalker(w, f); return; }
        const [x0, z0] = swXZ(w.ax, w.c, w.lat, w.s);
        if (Math.hypot(x0 - f.x, z0 - f.z) > 150){ freeP(w.P); w.P = null; return; }
        const m = w.m;
        if (w.st === 'walk'){
          w.s += w.dir * w.sp * dt; w.ph += dt * w.sp * 4.2;
          if (w.goal !== null && (w.s - w.goal) * w.dir > 0){ w.st = 'wait'; w.wait = rnd(30, 90); w.face = w.ax === 'z' ? (w.lat > 0 ? -PI / 2 : PI / 2) : (w.lat > 0 ? PI : 0); }
          if (w.goal === null && ROADS.some(r => Math.abs(r - w.s) < 12.6) && Math.random() < 0.5) w.dir = -w.dir;   // turn back at the corner
          m.rotation.y = w.ax === 'z' ? (w.dir > 0 ? 0 : PI) : (w.dir > 0 ? PI / 2 : -PI / 2);
          animPerson(m, w.ph, w.sp > 1.75 ? 1.2 : 0.75, false);
        } else if (w.st === 'wait'){
          w.wait -= dt; m.rotation.y = w.face; humPose(m, (i % 3) ? 'phone' : 'idle', game.time);
          // the bus is here: get on (walk into its door and go)
          const B = typeof ABX !== 'undefined' && ABX.buses.find(B => B.on && B.st === 'stop' && B.stop === w.stop);
          if (B || w.wait <= 0){ w.st = 'board'; w.bx = B ? B.x : x0; w.bz = B ? B.z : z0; w.bt = 2.5; }
        } else if (w.st === 'board'){
          w.bt -= dt; const dx = w.bx - m.position.x, dz = w.bz - m.position.z, d = Math.hypot(dx, dz);
          m.rotation.y = Math.atan2(dx, dz); m.position.x += dx / (d || 1) * Math.min(d, dt * 1.6); m.position.z += dz / (d || 1) * Math.min(d, dt * 1.6); w.ph += dt * 6.5; animPerson(m, w.ph, 0.8, false);
          if (w.bt <= 0 || d < 0.6){ freeP(w.P); w.P = null; }
          return;
        }
        const [x, z] = swXZ(w.ax, w.c, w.lat, w.s); m.position.set(x, 0, z);
      });
    }

    /* ---------- school gates, yellow school buses, kids in uniform ---------- */
    const SCHOOLS = [{ ax: 'z', c: -160, s: -200, side: 1, name: 'LITTLE LOTUS SCHOOL' }, { ax: 'x', c: 80, s: -280, side: -1, name: 'SUNRISE PUBLIC SCHOOL' }, { ax: 'z', c: 240, s: 120, side: -1, name: 'THAMARAI MATRIC SCHOOL' }];
    const busGeo = (() => {
      const P = [], b = (w, h, d, x, y, z, c) => P.push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c));
      b(2.4, 1.3, 9, 0, 1.15, 0, 0xf2b705); b(2.42, 0.95, 8.4, 0, 2.3, -0.2, 0x1a2a34); b(2.44, 0.12, 9.02, 0, 1.75, 0, 0x141414); b(2.3, 0.18, 8.8, 0, 2.86, 0, 0xf2b705);
      b(2.3, 0.9, 0.08, 0, 2.3, 4.47, 0x2a3a44); b(2.42, 0.25, 0.2, 0, 0.55, 4.55, 0x2a2a2a); b(2.42, 0.25, 0.2, 0, 0.55, -4.55, 0x2a2a2a);
      for (const sx of [-0.85, 0.85]){ b(0.3, 0.18, 0.06, sx, 1.0, 4.52, 0xfff6d0); b(0.3, 0.18, 0.06, sx, 1.0, -4.52, 0xd81818); }
      b(0.08, 1.9, 0.9, 1.21, 1.55, 3.2, 0x2a2420);   // the door
      const P2 = [...P]; for (const sx of [-1.05, 1.05]) for (const sz of [-2.9, 2.9]) P2.push(paintGeo(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 14).rotateZ(PI / 2).translate(sx, 0.5, sz), 0x161616));
      return mergeColored(P2);
    })();
    const signTex = (txt, w, h, bg, fg, sz) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = `700 ${sz}px Teko, "Arial Narrow", sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 2, w - 12); return new THREE.CanvasTexture(c); };
    const busSign = new THREE.MeshBasicMaterial({ map: signTex('SCHOOL BUS', 256, 48, '#f2b705', '#141414', 40) });
    for (const Sc of SCHOOLS){
      const [gx, gz] = swXZ(Sc.ax, Sc.c, Sc.side * 12.6, Sc.s), ry = Sc.ax === 'z' ? (Sc.side > 0 ? -PI / 2 : PI / 2) : (Sc.side > 0 ? PI : 0);
      Sc.gx = gx; Sc.gz = gz;
      const g = new THREE.Group(); g.position.set(gx, 0, gz); g.rotation.y = ry;
      const parts = [paintGeo(new THREE.BoxGeometry(0.6, 3.4, 0.6).translate(-2.6, 1.7, 0), 0xe8d8b8), paintGeo(new THREE.BoxGeometry(0.6, 3.4, 0.6).translate(2.6, 1.7, 0), 0xe8d8b8),
        paintGeo(new THREE.BoxGeometry(6, 0.9, 0.3).translate(0, 3.7, 0), 0x2a5a9a), paintGeo(new THREE.BoxGeometry(4.6, 1.6, 0.06).translate(0, 0.8, -0.2), 0x3a4a3a)];
      for (let k = -2; k <= 2; k++) parts.push(paintGeo(new THREE.BoxGeometry(0.05, 1.6, 0.05).translate(k * 0.45, 0.8, -0.15), 0x2a2a2a));
      g.add(new THREE.Mesh(mergeColored(parts), new THREE.MeshLambertMaterial({ vertexColors: true })));
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 0.8), new THREE.MeshBasicMaterial({ map: signTex(Sc.name, 512, 72, '#2a5a9a', '#fff6d0', 56) })); sign.position.set(0, 3.7, 0.16); g.add(sign);
      g.visible = false; scene.add(g); Sc.gate = g;
      // the bus parks at the kerb in front of the gate
      const bus = new THREE.Group(); bus.add(new THREE.Mesh(busGeo, new THREE.MeshLambertMaterial({ vertexColors: true })));
      for (const sx of [-1, 1]){ const p = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 0.6), busSign); p.position.set(sx * 1.225, 1.3, 0); p.rotation.y = sx * PI / 2; bus.add(p); }
      const pf = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 0.38), busSign); pf.position.set(0, 2.95, 4.52); bus.add(pf);
      bus.visible = false; scene.add(bus); Sc.bus = bus; Sc.kids = []; Sc.busS = 0; Sc.on = false;
      AREAS.push({ name: Sc.name.replace(' SCHOOL', '').replace(/\b(\w)(\w*)/g, (a, b, c) => b + c.toLowerCase()) + ' School', sub: 'Kids and school buses at 7:30 and 3:30', x: gx, z: gz, r: 30 });
    }
    function schoolStep(dt, f, on){
      const h = hr(), morn = inW(h, 7.4, 9), eve = inW(h, 15.4, 17);
      for (const Sc of SCHOOLS){
        const near = on && Math.hypot(Sc.gx - f.x, Sc.gz - f.z) < 260;
        Sc.gate.visible = !game.inSpace && Math.hypot(Sc.gx - camera.position.x, Sc.gz - camera.position.z) < 420;
        const act = near && (morn || eve), dirB = Sc.ax === 'z' ? 1 : 1;
        const lat = Sc.side * 6.9, bs0 = Sc.s - 4;
        if (act && !Sc.on){ Sc.on = true; Sc.busS = 0; Sc.leave = 0; ev('school', Sc.gx, Sc.gz); }
        // the bus drives away at the end, then everything packs up
        if (Sc.on && !act){ Sc.leave += dt; if (!near || Sc.leave > 14){ Sc.on = false; Sc.bus.visible = false; Sc.kids.forEach(k => freeP(k.P)); Sc.kids = []; } }
        if (!Sc.on) continue;
        const v = Sc.leave > 3 ? Math.min(12, (Sc.leave - 3) * 2.5) : 0; Sc.busS += v * dt;
        const [bx, bz] = swXZ(Sc.ax, Sc.c, lat, bs0 + Sc.busS * dirB * (Sc.side > 0 ? 1 : -1));
        Sc.bus.position.set(bx, 0, bz); Sc.bus.rotation.y = Sc.ax === 'z' ? (Sc.side > 0 ? 0 : PI) : (Sc.side > 0 ? PI / 2 : -PI / 2); Sc.bus.visible = Sc.busS < 120;
        // the bus door is on the kerb side; kids walk door <-> gate
        const [dx0, dz0] = swXZ(Sc.ax, Sc.c, Sc.side * 9.6, bs0 + (Sc.side > 0 ? 3.2 : -3.2) * (Sc.ax === 'z' ? 1 : -1) * (Sc.ax === 'z' ? 1 : -1));
        const want = Sc.leave > 0 ? 0 : HQ ? 12 : 7;
        if (Sc.kids.length < want && Math.random() < dt * 1.6){
          const P = getP(Math.random() < 0.5 ? 'schoolboy' : 'schoolgirl'), fromBus = morn, k = { P, t: 0, sp: rnd(1.0, 1.8), run: Math.random() < 0.3, ph: Math.random() * 6 };
          k.ax0 = fromBus ? dx0 : Sc.gx; k.az0 = fromBus ? dz0 : Sc.gz; k.ax1 = fromBus ? Sc.gx : dx0; k.az1 = fromBus ? Sc.gz : dz0;
          // some walk off down the pavement with a parent instead
          if (!fromBus && Math.random() < 0.3){ const [x1, z1] = swXZ(Sc.ax, Sc.c, Sc.side * 11, Sc.s + rnd(-40, 40)); k.ax1 = x1; k.az1 = z1; k.par = getP(Math.random() < 0.6 ? 'woman' : 'man'); }
          k.ax0 += rnd(-1.5, 1.5); k.az0 += rnd(-1.5, 1.5); Sc.kids.push(k); if (Math.random() < 0.3) ev('kids', Sc.gx, Sc.gz);
        }
        for (let i = Sc.kids.length - 1; i >= 0; i--){
          const k = Sc.kids[i], L = Math.hypot(k.ax1 - k.ax0, k.az1 - k.az0), sp = k.run ? 3.2 : k.sp;
          k.t += dt * sp / Math.max(1, L); k.ph += dt * sp * 4.6;
          const x = lerp(k.ax0, k.ax1, Math.min(1, k.t)), z = lerp(k.az0, k.az1, Math.min(1, k.t)), ry = Math.atan2(k.ax1 - k.ax0, k.az1 - k.az0);
          k.P.m.position.set(x, 0, z); k.P.m.rotation.y = ry; animPerson(k.P.m, k.ph, k.run ? 1.5 : 0.8, false);
          if (k.par){ k.par.m.position.set(x + Math.cos(ry) * 0.7, 0, z - Math.sin(ry) * 0.7); k.par.m.rotation.y = ry; animPerson(k.par.m, k.ph * 0.75, 0.7, false); k.par.m.userData.arms[0].rotation.z = -0.35; }
          if (k.t >= 1){ freeP(k.P); if (k.par) freeP(k.par); Sc.kids.splice(i, 1); }
        }
        // kids jump back if you drive at them
        if (game.player && !game.onFoot) for (const k of Sc.kids){ const m = k.P.m; if (Math.hypot(m.position.x - game.player.x, m.position.z - game.player.z) < 4 && Math.hypot(game.player.vx, game.player.vz) > 3){ k.run = true; } }
      }
    }

    /* ---------- vendor push carts and tea stalls ---------- */
    const cartGeo = (() => {
      const P = [], b = (w, h, d, x, y, z, c) => P.push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c));
      b(2.0, 0.1, 1.0, 0, 0.85, 0, 0x8a5a30); b(0.06, 0.06, 0.9, 1.25, 0.95, 0, 0x5a3a20); b(0.5, 0.06, 0.06, 1.05, 0.9, 0.42, 0x5a3a20); b(0.5, 0.06, 0.06, 1.05, 0.9, -0.42, 0x5a3a20);
      const heaps = [0xff3030, 0xffd166, 0x5ad18a, 0xff8a00, 0x7a2ac8, 0xfff2c8];
      for (let n = 0; n < 6; n++) P.push(paintGeo(new THREE.SphereGeometry(0.22, 8, 5, 0, TAU, 0, PI / 2).scale(1.2, 0.8, 1.3).translate(-0.7 + (n % 3) * 0.7, 0.9, n < 3 ? -0.24 : 0.24), heaps[n]));
      for (const sz of [-0.55, 0.55]) P.push(paintGeo(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 16).rotateX(PI / 2).translate(0.1, 0.4, sz), 0x2a2a2a));
      b(0.05, 1.5, 0.05, -0.8, 1.6, 0, 0x3a3a3a); P.push(paintGeo(new THREE.ConeGeometry(1.25, 0.45, 10).translate(-0.8, 2.55, 0), 0xd4145a));
      return mergeColored(P);
    })();
    const teaGeo = (() => {
      const P = [], b = (w, h, d, x, y, z, c) => P.push(paintGeo(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c));
      b(1.7, 0.95, 0.9, 0, 0.6, 0, 0x2a6aa8); b(1.8, 0.06, 1.0, 0, 1.1, 0, 0xd8c8a8);
      P.push(paintGeo(new THREE.CylinderGeometry(0.17, 0.2, 0.36, 12).translate(-0.45, 1.31, 0), 0xc8c8d0), paintGeo(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 6).translate(-0.2, 1.38, 0).rotateZ(0), 0xc8c8d0));
      for (let n = 0; n < 5; n++) P.push(paintGeo(new THREE.CylinderGeometry(0.035, 0.03, 0.09, 6).translate(0.2 + n * 0.11, 1.18, 0.2), 0xf4ecd8));
      for (const [x, z] of [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]]) b(0.05, 2.2, 0.05, x, 1.2, z, 0x5a4a3a);
      b(2.2, 0.06, 1.4, 0, 2.3, 0, 0xc83a2a); b(2.2, 0.07, 0.25, 0, 2.32, -0.35, 0xf4e8c8); b(2.2, 0.07, 0.25, 0, 2.32, 0.35, 0xf4e8c8);
      b(1.5, 0.08, 0.35, 0, 0.45, 1.25, 0x6a4a2a); b(0.08, 0.45, 0.3, -0.65, 0.22, 1.25, 0x4a3a2a); b(0.08, 0.45, 0.3, 0.65, 0.22, 1.25, 0x4a3a2a);   // bench
      return mergeColored(P);
    })();
    // spots: on the pavement a little way from the junctions, seeded so they stay put
    const SPOTS = [];
    { let sd = 0xA0C1; const r = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; };
      for (let n = 0; n < 90 && SPOTS.length < 46; n++){
        const ax = r() < 0.5 ? 'z' : 'x', c = ROADS[1 + Math.floor(r() * 11)], R = ROADS[Math.floor(r() * 12)], s = R + 18 + r() * 44, side = r() < 0.5 ? -1 : 1;
        const [x, z] = swXZ(ax, c, side * 11.0, s); if (!inCity(x, z) || inBuilding(x, z, 1) || x > 440) continue;
        if (SPOTS.some(o => Math.hypot(o.x - x, o.z - z) < 30)) continue;
        SPOTS.push({ x, z, ax, c, s, side, tea: SPOTS.length % 2 === 0, ry: ax === 'z' ? 0 : PI / 2, v: null, cust: [], P: null, prog: 0 });
      } }
    const cartIM = new THREE.InstancedMesh(cartGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), 24), teaIM = new THREE.InstancedMesh(teaGeo, new THREE.MeshLambertMaterial({ vertexColors: true }), 24);
    for (const im of [cartIM, teaIM]){ im.count = 0; im.frustumCulled = false; im.castShadow = HQ; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.userData.dynamic = im.userData.crowd = true; scene.add(im); }
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), V3 = new THREE.Vector3(), S1 = new THREE.Vector3(1, 1, 1), YA = new THREE.Vector3(0, 1, 0);
    // how many customers a tea stall has: busy at dawn and in the evening
    const teaBusy = h => inW(h, 5.5, 9.5) ? 6 : inW(h, 16, 20.5) ? 6 : inW(h, 9.5, 16) ? 2 : inW(h, 20.5, 22) ? 2 : 0;
    function stalls(dt, f, on){
      const h = hr(); let nc = 0, nt = 0;
      // carts come out at dawn (pushed along the pavement), go home at night
      const open = h >= 6.5 && h < 21, setup = inW(h, 5.8, 6.5), pack = inW(h, 21, 21.7);
      for (const S of SPOTS){
        const d = Math.hypot(S.x - f.x, S.z - f.z), near = on && d < (HQ ? 150 : 110);
        if (!near || !(open || setup || pack)){ if (S.P){ freeP(S.P); S.P = null; } S.cust.forEach(freeP); S.cust = []; continue; }
        // where the cart is: travelling in or out over the last 30 m
        const k = setup ? (h - 5.8) / 0.7 : pack ? 1 - (h - 21) / 0.7 : 1, moving = k < 1, off = (1 - k) * 30, s = S.s - off;
        const [x, z] = swXZ(S.ax, S.c, S.side * 10.6, s), ry = S.ax === 'z' ? PI / 2 : 0;
        const im = S.tea ? teaIM : cartIM, i = S.tea ? nt++ : nc++; if (i >= 24) continue;
        Q.setFromAxisAngle(YA, ry + (S.side > 0 ? PI : 0)); M4.compose(V3.set(x, 0, z), Q, S1); im.setMatrixAt(i, M4);
        if (!S.P){ S.P = getP(S.tea ? 'man' : Math.random() < 0.5 ? 'vendor' : 'woman'); if (Math.random() < 0.4 && !S.tea) ev('vendor', x, z); }
        const vm = S.P.m, [vx, vz] = swXZ(S.ax, S.c, S.side * 10.6, s - (moving ? 1.5 : 0)), [bx, bz] = swXZ(S.ax, S.c, S.side * 11.7, s);
        if (moving){ vm.position.set(vx, 0, vz); vm.rotation.y = S.ax === 'z' ? 0 : PI / 2; S.prog += dt * 3; animPerson(vm, S.prog, 0.55, false); vm.userData.arms.forEach(a => { a.rotation.x = -1.1; a.userData.knee.rotation.x = -0.5; }); }
        else { vm.position.set(bx, 0, bz); vm.rotation.y = Math.atan2(x - bx, z - bz); humPose(vm, S.tea ? 'talk' : ((S.x * 7 | 0) % 3 === 0 ? 'squat' : 'hips'), game.time); }
        // tea drinkers
        const want = S.tea && !moving ? Math.round(teaBusy(h) * Math.min(1.2, dens(h))) : 0;
        while (S.cust.length > want) freeP(S.cust.pop());
        if (S.cust.length < want && Math.random() < dt * 0.8){ const P = getP(Math.random() < 0.7 ? 'man' : Math.random() < 0.5 ? 'office' : 'woman'); P.a = Math.random() * TAU; P.r = rnd(1.4, 2.2); P.sit = Math.random() < 0.3; S.cust.push(P); if (S.cust.length === 3) ev('tea', x, z); }
        S.cust.forEach((P, n) => {
          const cm = P.m; if (P.sit){ const [qx, qz] = swXZ(S.ax, S.c, S.side * 10.6 - S.side * 1.25, s - 0.5 + n * 0.5); cm.position.set(qx, 0, qz); cm.rotation.y = Math.atan2(x - qx, z - qz) + PI; humPose(cm, 'sit', game.time); }
          else { const ax = S.ax === 'z' ? -S.side : 0, az = S.ax === 'x' ? -S.side : 0, px = x + Math.cos(P.a) * P.r * 0.6 + ax * 0.6, pz = z + Math.sin(P.a) * P.r * 0.6 + az * 0.6;
            cm.position.set(px, 0, pz); cm.rotation.y = Math.atan2(x - px, z - pz); humPose(cm, n % 2 ? 'drink' : 'talk', game.time); }
        });
      }
      cartIM.count = Math.min(24, nc); teaIM.count = Math.min(24, nt); cartIM.instanceMatrix.needsUpdate = teaIM.instanceMatrix.needsUpdate = true;
    }

    /* ---------- Marina: joggers at dawn, families on the sand in the evening ---------- */
    const BEACH = [];
    function beach(dt, f, on){
      const h = hr(), nearB = on && f.x > 430 && f.x < 640 && Math.abs(f.z) < 470;
      const jog = inW(h, 5.3, 8.5), eve = inW(h, 16.5, 21.5), day = inW(h, 8.5, 16.5);
      const want = !nearB ? 0 : (jog ? (HQ ? 10 : 6) : 0) + (eve ? (HQ ? 22 : 12) : day ? 5 : 0);
      while (BEACH.length > want) freeP(BEACH.pop().P);
      while (BEACH.length < want){
        const j = jog && BEACH.filter(b => b.jog).length < (HQ ? 10 : 6), P = getP(j ? (Math.random() < 0.6 ? 'jogger' : 'joggerw') : pickA(['man', 'woman', 'woman', 'boy', 'girl', 'man']));
        const b = { P, jog: j, x: j ? rnd(503, 509) : rnd(515, 552), z: f.z + rnd(-110, 110), dir: Math.random() < 0.5 ? 1 : -1, sp: j ? rnd(2.6, 3.6) : rnd(0.6, 1.1), ph: Math.random() * 6, pose: pickA(['sitfloor', 'sitfloor', 'idle', 'talk', 'walk', 'walk', 'run', 'cheer']) };
        if (!j && /boy|girl/.test(P.kind)) b.pose = pickA(['run', 'run', 'cheer']); BEACH.push(b); if (eve && Math.random() < 0.15) ev('crowd', b.x, b.z);
      }
      for (const b of BEACH){
        const m = b.P.m;
        if (Math.abs(b.z - f.z) > 160) b.z = f.z + (b.z < f.z ? 1 : -1) * rnd(90, 140);
        if (b.jog || b.pose === 'walk' || b.pose === 'run'){
          const sp = b.jog ? b.sp : b.pose === 'run' ? 2.6 : b.sp; b.z += b.dir * sp * dt; b.ph += dt * sp * (b.jog || b.pose === 'run' ? 3.2 : 4.2);
          if (b.pose === 'run' && !b.jog && Math.random() < dt * 0.4) b.dir = -b.dir;
          m.position.set(b.x, 0, b.z); m.rotation.y = b.dir > 0 ? 0 : PI; animPerson(m, b.ph, b.jog || b.pose === 'run' ? 1.45 : 0.7, false);
        } else { m.position.set(b.x, 0, b.z); m.rotation.y = PI / 2 + Math.sin(b.ph) * 0.6; humPose(m, b.pose === 'idle' ? 'idle' : b.pose, game.time); }
      }
    }

    /* ---------- street dogs: packs that nap in the shade, trot about, chase two-wheelers and bark ---------- */
    const dogGeo = (() => {
      const P = [], N = [], I = [], X = []; let base = 0;
      const add = (geo, bone, slot) => { const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index; for (let i = 0; i < p.count; i++){ P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); I.push(bone, slot, 0, 1); } if (ix) for (let i = 0; i < ix.count; i++) X.push(base + ix.getX(i)); base += p.count; };
      const sph = (r, x, y, z, sx, sy, sz) => new THREE.SphereGeometry(r, 10, 7).scale(sx, sy, sz).translate(x, y, z);
      add(sph(0.16, 0, 0.5, 0, 0.85, 0.9, 2.1), 0, 0); add(sph(0.12, 0, 0.47, 0.05, 0.75, 0.7, 1.9), 0, 1);
      add(new THREE.CylinderGeometry(0.075, 0.1, 0.26, 8).rotateX(-0.7).translate(0, 0.61, 0.33), 1, 0);
      add(sph(0.1, 0, 0.72, 0.43, 0.9, 0.95, 1.1), 1, 0); add(new THREE.ConeGeometry(0.06, 0.17, 8).rotateX(PI / 2).translate(0, 0.69, 0.56), 1, 1); add(sph(0.025, 0, 0.7, 0.645, 1, 1, 1), 1, 2);
      for (const sx of [-1, 1]){ add(new THREE.ConeGeometry(0.04, 0.12, 4).translate(sx * 0.055, 0.83, 0.4).rotateZ(0), 1, 0); add(sph(0.014, sx * 0.045, 0.75, 0.52, 1, 1, 1), 1, 2); }
      for (const [b, x, z] of [[2, -0.08, 0.22], [3, 0.08, 0.22], [4, -0.08, -0.24], [5, 0.08, -0.24]]){ add(new THREE.CylinderGeometry(0.035, 0.028, 0.46, 6).translate(x, 0.23, z), b, 0); add(sph(0.032, x, 0.02, z + 0.02, 1, 0.6, 1.4), b, 1); }
      add(new THREE.CylinderGeometry(0.025, 0.012, 0.32, 6).rotateX(-0.9).translate(0, 0.62, -0.42), 6, 0);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(I, 4)); g.setIndex(X); return g;
    })();
    const DOG_DECL = `attribute vec4 aInfo; attribute vec4 iD; attribute vec4 iDC; varying vec3 vDC;
mat3 dRX(float a){ float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 dRY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
void dXf(inout vec3 p, inout vec3 n){
  float b = aInfo.x, ph = iD.x, amt = iD.y, lie = iD.z, bark = iD.w; vec3 o; mat3 R;
  if (b > 1.5 && b < 5.5){
    bool front = b < 3.5; float off = (b > 1.5 && b < 2.5) || (b > 4.5) ? 0.0 : 3.14159;
    o = vec3(p.x < 0.0 ? -0.08 : 0.08, 0.44, front ? 0.22 : -0.24);
    R = dRX(sin(ph + off) * 0.6 * amt - lie * (front ? 1.45 : 1.25)); p = R * (p - o) + o; n = R * n;
  } else if (b > 0.5 && b < 1.5){ o = vec3(0.0, 0.56, 0.3); R = dRY(sin(ph * 0.31) * 0.25 * (1.0 - amt)) * dRX(lie * 0.35 - bark * 0.4 + sin(ph * 2.0) * 0.04 * amt); p = R * (p - o) + o; n = R * n; }
  else if (b > 5.5){ o = vec3(0.0, 0.52, -0.3); R = dRY(sin(iDC.y) * 0.7); p = R * (p - o) + o; n = R * n; }
  p.y -= lie * 0.3; p.y += abs(sin(ph)) * 0.025 * amt;
}
vec3 dCol(){ vec3 c = vec3(floor(iDC.x / 65536.0), mod(floor(iDC.x / 256.0), 256.0), mod(iDC.x, 256.0)) / 255.0; return aInfo.y < 0.5 ? c : aInfo.y < 1.5 ? mix(c, vec3(0.93, 0.86, 0.72), 0.55) : vec3(0.05); }
`;
    const dogMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    dogMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\n' + DOG_DECL).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); vec3 dP = position; dXf(dP, objectNormal); vDC = dCol();').replace('#include <begin_vertex>', 'vec3 transformed = dP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vDC;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vDC;'); };
    dogMat.customProgramCacheKey = () => 'aqDog';
    const ND = HQ ? 12 : 8, dogIM = new THREE.InstancedMesh(dogGeo, dogMat, ND);
    const dA = new THREE.InstancedBufferAttribute(new Float32Array(ND * 4), 4), dC = new THREE.InstancedBufferAttribute(new Float32Array(ND * 4), 4);
    dA.setUsage(THREE.DynamicDrawUsage); dC.setUsage(THREE.DynamicDrawUsage); dogGeo.setAttribute('iD', dA); dogGeo.setAttribute('iDC', dC);
    dogIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); dogIM.count = 0; dogIM.frustumCulled = false; dogIM.receiveShadow = true; dogIM.userData.dynamic = dogIM.userData.crowd = true; scene.add(dogIM);
    const DOG_COL = [0xb07a44, 0x8a5a30, 0xd8b080, 0x3a2a20, 0xc89a60, 0x6a4a30, 0xe8d8c0];
    const DOGS = [], PACKS = [];
    for (let i = 0; i < ND; i++) DOGS.push({ i, x: 0, z: 0, h: 0, ph: Math.random() * 6, amt: 0, lie: 0, bark: 0, wag: 0, col: pickA(DOG_COL), pack: Math.floor(i / 4), ox: rnd(-2.5, 2.5), oz: rnd(-2.5, 2.5), chase: 0, jump: 0, barkT: rnd(3, 12) });
    for (let k = 0; k < Math.ceil(ND / 4); k++) PACKS.push({ on: false, ax: 'z', c: 0, lat: 0, s: 0, dir: 1, sp: 0, t: 0 });
    function placePack(K, f){
      for (let n = 0; n < 10; n++){
        const ax = Math.random() < 0.5 ? 'z' : 'x', c = nearestRoad((ax === 'z' ? f.x : f.z) + rnd(-100, 100)), s = (ax === 'z' ? f.z : f.x) + rnd(-100, 100), side = Math.random() < 0.5 ? -1 : 1;
        if (ROADS.some(r => Math.abs(r - s) < 14)) continue;
        const [x, z] = swXZ(ax, c, side * 11.5, s), d = Math.hypot(x - f.x, z - f.z); if (d < 35 || d > 120 || !inCity(x, z)) continue;
        Object.assign(K, { on: true, ax, c, lat: side * 11.5, side, s, dir: Math.random() < 0.5 ? 1 : -1, t: rnd(5, 20) }); return;
      }
    }
    function dogsStep(dt, f, on){
      const h = hr(), nap = inW(h, 11, 16) || inW(h, 1, 5), night = game.darkness > 0.5; let n = 0;
      const bike = game.player && !game.onFoot && game.player.spec && (game.player.spec.bike || game.player.spec.auto), pv = game.player ? Math.hypot(game.player.vx || 0, game.player.vz || 0) : 0;
      PACKS.forEach((K, k) => {
        if (!on){ K.on = false; return; }
        if (!K.on){ placePack(K, f); return; }
        const [px, pz] = swXZ(K.ax, K.c, K.lat, K.s); if (Math.hypot(px - f.x, pz - f.z) > 160){ K.on = false; return; }
        // the pack leader point wanders along the pavement, stops for a while, turns round
        K.t -= dt; if (K.t <= 0){ K.t = rnd(4, 14); K.sp = nap && k !== 0 ? 0 : Math.random() < 0.5 ? 0 : rnd(0.6, 1.3); if (Math.random() < 0.3) K.dir = -K.dir; }
        K.s += K.dir * K.sp * dt; if (ROADS.some(r => Math.abs(r - K.s) < 13)) K.dir = -K.dir, K.s += K.dir * 0.5;
        // napping in the shade: right against the building side of the pavement
        const lat = nap && K.sp === 0 ? K.side * 12.2 : K.lat;
        for (const D of DOGS){ if (D.pack !== k) continue;
          const [tx, tz] = swXZ(K.ax, K.c, lat + D.oz * 0.25, K.s + D.ox);
          let gx = tx, gz = tz, run = 0;
          // chase a two-wheeler (or an auto) going past: run along behind it, barking, then give up
          if (bike && D.chase <= 0 && D.jump <= 0 && pv > 3 && pv < 26 && Math.hypot(game.player.x - D.x, game.player.z - D.z) < 14 && D.i % 2 === 0 && !(D.cool > 0)){ D.chase = rnd(3, 5); D.cool = 25; ev('bark', D.x, D.z, { chase: true }); }
          if (D.cool > 0) D.cool -= dt;
          if (D.chase > 0){ D.chase -= dt; gx = game.player.x - Math.sin(game.player.h) * 3 + Math.cos(game.player.h) * 1.5; gz = game.player.z - Math.cos(game.player.h) * 3 - Math.sin(game.player.h) * 1.5; run = 1; D.bark = Math.abs(Math.sin(game.time * 9)); if (Math.random() < dt * 2) ev('bark', D.x, D.z); }
          // a car comes at them: jump aside
          if (game.player && D.jump <= 0 && D.chase <= 0 && pv > 3 && Math.hypot(game.player.x - D.x, game.player.z - D.z) < 3.5){ D.jump = 0.7; D.jx = (D.x - game.player.x) || 1; D.jz = (D.z - game.player.z) || 1; const l = Math.hypot(D.jx, D.jz); D.jx /= l; D.jz /= l; ev('bark', D.x, D.z, { yelp: true }); }
          let sp = 0;
          if (D.jump > 0){ D.jump -= dt; D.x += D.jx * 6 * dt; D.z += D.jz * 6 * dt; sp = 6; D.h = Math.atan2(D.jx, D.jz); }
          else {
            const dx = gx - D.x, dz = gz - D.z, d = Math.hypot(dx, dz);
            if (!D.placed || d > 60){ D.x = gx; D.z = gz; D.placed = true; }
            else if (d > 0.4){ const v = run ? Math.min(9, pv + 1, d * 3) : Math.min(d * 1.5, K.sp > 0 ? K.sp + 0.4 : 1.2); sp = v; D.x += dx / d * v * dt; D.z += dz / d * v * dt; D.h += wrapA(Math.atan2(dx, dz) - D.h) * Math.min(1, dt * 6); }
          }
          D.amt += (clamp(sp / 2.5, 0, 1.3) - D.amt) * Math.min(1, dt * 5); D.ph += dt * (3 + sp * 3.2);
          const wantLie = nap && sp < 0.2 && D.chase <= 0 ? 1 : 0; D.lie += (wantLie - D.lie) * Math.min(1, dt * 1.5);
          if (D.chase <= 0){ D.bark *= Math.exp(-dt * 4); if (night && sp < 0.3 && (D.barkT -= dt) <= 0){ D.barkT = rnd(8, 25); D.bark = 1; ev('bark', D.x, D.z); } if (D.bark > 0.05) D.bark = Math.abs(Math.sin(game.time * 10)) * D.bark; }
          D.wag += dt * (D.lie > 0.5 ? 1 : 9);
          if (n < ND){ Q.setFromAxisAngle(YA, D.h); M4.compose(V3.set(D.x, 0, D.z), Q, S1); dogIM.setMatrixAt(n, M4); dA.array.set([D.ph, D.amt, D.lie, D.bark], n * 4); dC.array.set([D.col, D.wag, 0, 0], n * 4); n++; }
        }
      });
      dogIM.count = n; if (n){ dogIM.instanceMatrix.needsUpdate = true; dA.needsUpdate = dC.needsUpdate = true; }
    }

    /* ---------- crows and pigeons on the electricity wires ---------- */
    const birdGeo = (() => {
      const P = [], N = [], I = [], X = []; let base = 0;
      const add = (geo, bone, slot) => { const p = geo.attributes.position, n = geo.attributes.normal, ix = geo.index; for (let i = 0; i < p.count; i++){ P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); I.push(bone, slot, 0, 1); } if (ix) for (let i = 0; i < ix.count; i++) X.push(base + ix.getX(i)); base += p.count; };
      add(new THREE.SphereGeometry(0.09, 8, 6).scale(0.8, 0.85, 1.6).translate(0, 0.12, 0), 0, 0); add(new THREE.SphereGeometry(0.06, 8, 6).translate(0, 0.21, 0.12), 0, 0);
      add(new THREE.ConeGeometry(0.02, 0.07, 5).rotateX(PI / 2).translate(0, 0.2, 0.2), 0, 1); add(new THREE.BoxGeometry(0.1, 0.02, 0.14).translate(0, 0.1, -0.18), 0, 0);
      add(new THREE.BoxGeometry(0.26, 0.015, 0.13).translate(-0.15, 0.15, 0), 1, 0); add(new THREE.BoxGeometry(0.26, 0.015, 0.13).translate(0.15, 0.15, 0), 2, 0);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aInfo', new THREE.Float32BufferAttribute(I, 4)); g.setIndex(X); return g;
    })();
    const birdMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    birdMat.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
attribute vec4 aInfo; attribute vec4 iB; varying vec3 vBC;
mat3 bRZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }`)
      .replace('#include <beginnormal_vertex>', `vec3 objectNormal = vec3(normal); vec3 bP = position;
float bb = aInfo.x; if (bb > 0.5){ float sd = bb < 1.5 ? 1.0 : -1.0; float a = iB.y > 0.5 ? sin(iB.x) * 1.1 : 1.35; mat3 R = bRZ(sd * a); vec3 o = vec3(-sd * 0.05, 0.15, 0.0); bP = R * (bP - o) + o; objectNormal = R * objectNormal; }
vBC = aInfo.y > 0.5 ? vec3(0.6, 0.5, 0.2) : vec3(floor(iB.z / 65536.0), mod(floor(iB.z / 256.0), 256.0), mod(iB.z, 256.0)) / 255.0;`).replace('#include <begin_vertex>', 'vec3 transformed = bP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBC;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vBC;'); };
    birdMat.customProgramCacheKey = () => 'aqBird';
    const NB = HQ ? 28 : 16, birdIM = new THREE.InstancedMesh(birdGeo, birdMat, NB), bA = new THREE.InstancedBufferAttribute(new Float32Array(NB * 4), 4);
    bA.setUsage(THREE.DynamicDrawUsage); birdGeo.setAttribute('iB', bA); birdIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); birdIM.count = 0; birdIM.frustumCulled = false; birdIM.userData.dynamic = birdIM.userData.crowd = true; scene.add(birdIM);
    const BIRDS = []; for (let i = 0; i < NB; i++) BIRDS.push({ on: false, fly: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, h: 0, ph: Math.random() * 6, col: i % 3 === 0 ? 0x8a8e98 : i % 3 === 1 ? 0x18181c : 0x26262a });
    // a perch on a wire between two electricity poles: poles stand every 31 m on the +11.4 side of each road
    function perch(B, f){
      for (let n = 0; n < 8; n++){
        const ax = Math.random() < 0.5 ? 'z' : 'x', c = nearestRoad((ax === 'z' ? f.x : f.z) + rnd(-70, 70)), k = Math.floor(((ax === 'z' ? f.z : f.x) + rnd(-70, 70) + 470) / 31), s0 = -470 + k * 31, s1 = s0 + 31;
        if (ROADS.some(r => Math.abs(r - s0) < 13 || Math.abs(r - s1) < 13) || s1 > 470 || s0 < -470) continue;
        const t = rnd(0.12, 0.88), o = pickA([-0.85, 0, 0.85]), s = s0 + 31 * t, y = 8.4 - 1.1 * 4 * t * (1 - t) - 0.02, [x, z] = swXZ(ax, c, 11.4 + o, s);
        const d = Math.hypot(x - f.x, z - f.z); if (d < 25 || d > 90 || !inCity(x, z)) continue;
        // birds like company: sometimes sit next to another bird
        Object.assign(B, { on: true, fly: 0, x, y, z, h: (ax === 'z' ? PI / 2 : 0) + (Math.random() < 0.5 ? PI : 0), ax }); return;
      }
    }
    function birdsStep(dt, f, on){
      let n = 0; const pv = game.player ? Math.hypot(game.player.vx || 0, game.player.vz || 0) : 0, cam = camera.position;
      for (const B of BIRDS){
        if (!on){ B.on = false; continue; }
        if (!B.on){ if (Math.random() < dt * 0.5) perch(B, f); continue; }
        if (B.fly){
          B.x += B.vx * dt; B.y += B.vy * dt; B.z += B.vz * dt; B.vy = Math.min(B.vy + dt * 0.8, 3.5); B.ph += dt * 22; B.fly += dt;
          if (B.fly > 9){ B.on = false; continue; }
        } else {
          const d = Math.hypot(B.x - f.x, B.z - f.z), fy = (f.y || 0);
          // startled: a fast car passing under the wire, or you walking close (or a horn)
          if ((d < 12 && pv > 7 && fy < B.y) || (game.onFoot && d < 6) || (B.scare > 0)){ B.fly = 0.01; const a = Math.atan2(B.x - f.x, B.z - f.z) + rnd(-0.8, 0.8); B.vx = Math.sin(a) * rnd(6, 9); B.vz = Math.cos(a) * rnd(6, 9); B.vy = rnd(1.5, 3); B.h = a; if (!B.cd){ ev('birds', B.x, B.z); } for (const o of BIRDS) if (o.on && !o.fly && Math.hypot(o.x - B.x, o.z - B.z) < 15) o.scare = 0.2 + Math.random() * 0.4; B.scare = 0; }
          if (B.scare > 0) B.scare -= dt; B.ph += dt;
          if (Math.hypot(B.x - f.x, B.z - f.z) > 120){ B.on = false; continue; }
        }
        if ((B.x - cam.x) ** 2 + (B.z - cam.z) ** 2 > 140 * 140) continue;
        Q.setFromAxisAngle(YA, B.h + (B.fly ? 0 : Math.sin(B.ph * 0.7) * 0.15)); M4.compose(V3.set(B.x, B.y, B.z), Q, S1); birdIM.setMatrixAt(n, M4); bA.array.set([B.ph, B.fly ? 1 : 0, B.col, 0], n * 4); n++;
      }
      birdIM.count = n; if (n){ birdIM.instanceMatrix.needsUpdate = true; bA.needsUpdate = true; }
    }

    /* ---------- open shops glow warm after dark (group B rolls their shutters by the clock) ---------- */
    let glowIM = null, glowT = 0;
    const lastV = new Map();
    if (SL.shut){
      const N = SL.shut.list.length, c = document.createElement('canvas'); c.width = 32; c.height = 64; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
      gr.addColorStop(0, 'rgba(255,220,150,0.95)'); gr.addColorStop(0.7, 'rgba(255,190,110,0.55)'); gr.addColorStop(1, 'rgba(255,170,90,0.15)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 64);
      const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
      glowIM = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -2 }), N);
      glowIM.count = 0; glowIM.frustumCulled = false; glowIM.userData.dynamic = glowIM.userData.crowd = true; glowIM.renderOrder = 2; scene.add(glowIM);
    }
    function shopGlow(dt, f){
      if (!glowIM) return; glowT -= dt; if (glowT > 0) return; glowT = 0.4;
      const nk = clamp(game.darkness * 1.6 - 0.2, 0, 1); glowIM.material.opacity = 0.55 * nk; glowIM.visible = nk > 0.02 && !game.inSpace;
      let n = 0;
      for (const s of SL.shut.list){
        const d2 = (s.x - f.x) ** 2 + (s.z - f.z) ** 2;
        if (d2 < 3600){ const lv = lastV.get(s.i); if (lv !== undefined && lv !== s.v && (s.v > 0 && s.v < 1) && !(lv > 0 && lv < 1)) ev('shutter', s.x, s.z, { down: s.v > lv }); lastV.set(s.i, s.v); }
        if (!glowIM.visible || s.v > 0.6 || d2 > 260 * 260) continue;
        Q.setFromAxisAngle(YA, s.ry); M4.compose(V3.set(s.x + Math.sin(s.ry) * 0.06, 0.02, s.z + Math.cos(s.ry) * 0.06), Q, V3.clone().set(s.len * 0.96, 2.9 * (1 - s.v), 1)); glowIM.setMatrixAt(n++, M4);
      }
      glowIM.count = n; glowIM.instanceMatrix.needsUpdate = true;
    }

    /* ---------- rain: out come the umbrellas ---------- */
    let umbT = 0;
    function umbrellas(dt){
      if ((umbT -= dt) > 0) return; umbT = 1;
      const wet = game.rainI > 0.3;
      const set = m => { if (m && m.userData.dress) HUM.setFlag(m, HUM.FL.umb, wet && (m.userData.seed % 1) < 0.65 && !m.userData.kid); };
      for (const p of peds) if (p.on) set(p.m);
      for (const w of W) if (w.P) set(w.m);
    }

    let LIFE_MS = 0;
    onHook('play', (dt, speed) => {
      const f = focus(); if (!f) return; const t0 = performance.now();
      const on = !lifeOff() && inCity(f.x, f.z) || (!lifeOff() && f.x > 430 && f.x < 640 && Math.abs(f.z) < 470);
      const city = on && inCity(f.x, f.z);
      walkers(dt, f, city); schoolStep(dt, f, city); stalls(dt, f, city); dogsStep(dt, f, city); birdsStep(dt, f, city);
      beach(dt, f, on); shopGlow(dt, f); umbrellas(dt);
      if (!city){ dogIM.count = 0; birdIM.count = 0; cartIM.count = teaIM.count = 0; }
      LIFE_MS = LIFE_MS * 0.95 + (performance.now() - t0) * 0.05;
    });
    onHook('frame', () => {
      if (game.state !== 'play' || lifeOff()){
        if (game.state === 'play' || !game.mode){ for (const w of W) if (w.P){ freeP(w.P); w.P = null; } for (const S of SPOTS){ if (S.P){ freeP(S.P); S.P = null; } S.cust.forEach(freeP); S.cust = []; } while (BEACH.length) freeP(BEACH.pop().P);
          for (const Sc of SCHOOLS){ if (Sc.on){ Sc.on = false; Sc.bus.visible = false; Sc.kids.forEach(k => { freeP(k.P); if (k.par) freeP(k.par); }); Sc.kids = []; } }
          dogIM.count = 0; birdIM.count = 0; cartIM.count = teaIM.count = 0; for (const K of PACKS) K.on = false; for (const B of BIRDS) B.on = false; }
      }
    });
    window.AQ_LIFE = () => ({
      dogs: DOGS.filter(D => PACKS[D.pack] && PACKS[D.pack].on).map(D => ({ x: D.x, z: D.z, lie: +D.lie.toFixed(2), bark: +D.bark.toFixed(2), chase: D.chase > 0 })),
      birds: BIRDS.filter(B => B.on).map(B => ({ x: B.x, y: B.y, z: B.z, fly: !!B.fly })),
      tea: SPOTS.filter(S => S.tea && S.P).map(S => ({ x: S.x, z: S.z, people: S.cust.length })),
      carts: SPOTS.filter(S => !S.tea && S.P).map(S => ({ x: S.x, z: S.z })),
      schools: SCHOOLS.filter(S => S.on).map(S => ({ x: S.gx, z: S.gz, kids: S.kids.length })),
      beach: BEACH.length, walkers: W.filter(w => w.P).length, people: HUM.n, ms: +LIFE_MS.toFixed(3), fillMs: +HUM.ms.toFixed(3)
    });
    onHook('play', (dt, speed) => { if (TNP.length) tnPeople(); });
    return { EV, TNP };
  })();
  //AQEND
}
