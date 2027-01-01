// @ts-nocheck — converted from src/legacy/550-AC-airport-helicopters.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { paxWindow } from './pax-window';
import { reverseBlast } from '../../world/islands-planes/braking';
import { aircraftKit } from './aircraft';
import { linerGear } from './gear';
import { L as LG, provide, $, AREAS, MAP_DRAWERS, MARK_FINDERS, SET, ST, TP, clamp, fmtR, game, gameEvent, keys, lerp, onHook, raw, wrap, wrapA } from '@core';
import { pastEdge } from '../../world/world-size';

/** boots exactly where src/legacy/550-AC-airport-helicopters.js used to run (src/modules/index.ts) */
export const slot = '550-AC-airport-helicopters';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly AC: any;
    /** the airliners: a new model, its lights and moving parts (once per step), reverse-thrust dust, engine sound */
    acMakeLiner: any;
    acLinerLights: any;
    acRevBlast: any;
    acJetSound: any;
    /** what is under this point: { g (height), water, roof } */
    acSurf: any;
    /** a small note (shows on passenger flights) and the black fade: acFade(0..1, seconds) */
    acPaxNote: any;
    acFade: any;
    /** a flying airliner's model for this airline (kept and used again), and the end of a passenger flight without landing */
    acLinerMesh: any;
    acPaxClose: any;
  }
}

export function init(): void {
  const { hasGround, nearestRoad, GFX_HIGH, renderer, HDR, scene, camera, grid, buildings, HILL_TOP, inHillBox,
    hillH, groundAt, makeLabel, makeBeacon, blobTex, UP, makeCar, newCar, freeObj, CARS, paintGeo, mergeColored, mergeGeos,
    makePerson, animPerson, collideWorld, COLORS, persist, statsFor, nosCap, parked, focus, isTouch, toBus, blip,
    banner, addCash, setHeat, setPrompt, wobble, camPos, camLook, inBuilding, placePlayer, startMode, openMenu,
    resume, ISLANDS, islandBoxes, skyCones, AIRPORTS, onLand, planes, setWaypoint, emitSparks, ACTIONS, ACT_DEF,
    buildTR, keyCode, keyLabel, PAD, keyName, addXP, FLOOD_SPOTS, RX, rxTouch, DRAG, dragBest, dSec, dragBegin,
    dragClear, dragAbort, rivalTick } = LG;
  provide({ get AC(){ return AC; }, acTicketOpen, acPaxSkip, acPaxStart, acHeliPlace, acHeliEnter,
    acMakeLiner, acLinerLights, acRevBlast, acSurf, acJetSound, acPaxNote, acFade, acLinerMesh, acPaxClose });   // the functions: for the tests (__ev)
  // ---
  /*@@JS_AC@@*/
  // ===== group AC: Chennai International Airport, passenger flights, runway races, helicopters and rescue missions =====
  // The airport pier gets a grand terminal hall, a gate concourse with jet bridges, a tall control tower, a big hangar,
  // taxiways with blue and green lights, approach lights that glow (and run like a rabbit) at night, parked airliners,
  // baggage trains and fuel trucks, and two AI airliners that land, park, push back and take off on a loop.
  // Ticket desks (the terminal and every island airstrip) fly you to another island as a passenger: window seat or chase
  // camera (C), skippable. Runway races reuse group R's drag race on the runway (and once more against a jet taking off).
  // Helipads (airport, the city hospital roof, two towers, every island) lend you a helicopter; the hospital pad starts
  // rescue missions (people waving on roofs, flooded streets and the beach) and photo rings float over the sights.
  const AC = { rwy: null, visT: 0, near: false, nearT: 0, pads: [], desks: [], heli: null, pax: null, rr: { swapped: null, last: null, wasRunway: false }, res: null, sights: [], snaps: {}, vehicles: [], ai: [], parked: [], glow: null };   // parked: the airliners standing still, { mesh, box, li, x, z, h, kind: 'gate' | 'hangar', taken }
  const AC_PIER = { x0: 620, x1: 766, z0: -480, z1: 480, cx: 693, cz: 0 };
  const _acE = new THREE.Euler(0, 0, 0, 'YXZ'), _acQ = new THREE.Quaternion(), _acS = new THREE.Vector3(), _acV = new THREE.Vector3(), _acM = new THREE.Matrix4(), _acC = new THREE.Color();
  // a painted, moved, turned and scaled copy of a geometry, ready for mergeColored
  function acG(geo, hex, x, y, z, rx, ry, rz, sx, sy, sz){
    _acE.set(rx || 0, ry || 0, rz || 0); _acQ.setFromEuler(_acE); _acS.set(sx || 1, sy || 1, sz || 1);
    _acM.compose(_acV.set(x || 0, y || 0, z || 0), _acQ, _acS); const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(_acM);
    return paintGeo(g, hex);
  }
  const acBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const acCyl = (rt, rb, h, n, open) => new THREE.CylinderGeometry(rt, rb, h, n || 12, 1, !!open);
  const acVC = new THREE.MeshLambertMaterial({ vertexColors: true });
  const acVCs = new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0.35, roughness: 0.42, envMap: game.envMap, envMapIntensity: 1.1 });
  // light thrown back up from the ground: without it a plane's belly and wheels are almost black against the sky
  const acDay = { value: 1 }, acBounce = m => { m.onBeforeCompile = s => { s.uniforms.acDay = acDay; s.fragmentShader = 'uniform float acDay;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float k = 0.5 - 0.5 * dot(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz); totalEmissiveRadiance += diffuseColor.rgb * k * k * acDay; }'); }; m.customProgramCacheKey = () => 'acBounce'; return m; };
  acBounce(acVCs); const acVCsD = acBounce(acVCs.clone()); acVCsD.side = THREE.DoubleSide;
  const acLit = new THREE.MeshBasicMaterial({ vertexColors: true });
  const acMesh = (list, mat, shadow) => { const m = new THREE.Mesh(mergeColored(list), mat || acVC); if (shadow){ m.castShadow = true; m.receiveShadow = true; } return m; };
  function acCanvas(w, h, draw){ const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return t; }
  // a flat shape (x = across, y = along) pulled out into a thin plate
  function acPlate(pts, depth){ const s = new THREE.Shape(); pts.forEach(([a, b], i) => i ? s.lineTo(a, b) : s.moveTo(a, b)); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); }
  // paths: polylines with rounded corners that things drive or taxi along
  function acRound(pts, r, closed){
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++){
      const p = pts[i]; if (!closed && (i === 0 || i === n - 1)){ out.push(p); continue; }
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n], l1 = Math.hypot(p[0] - a[0], p[1] - a[1]), l2 = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(r, l1 * 0.45, l2 * 0.45);
      const s = [p[0] - (p[0] - a[0]) / l1 * rr, p[1] - (p[1] - a[1]) / l1 * rr], e = [p[0] + (b[0] - p[0]) / l2 * rr, p[1] + (b[1] - p[1]) / l2 * rr];
      for (let k = 0; k <= 6; k++){ const t = k / 6, u = 1 - t; out.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]); }
    }
    return out;
  }
  function acPath(pts, closed){
    const P = pts.map(p => ({ x: p[0], z: p[1] })); if (closed) P.push({ x: P[0].x, z: P[0].z });
    const S = [0]; for (let i = 1; i < P.length; i++) S.push(S[i - 1] + Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z));
    const len = S[S.length - 1];
    return { len, closed, at(s, o){
      s = closed ? ((s % len) + len) % len : clamp(s, 0, len); let lo = 0, hi = S.length - 1; while (hi - lo > 1){ const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
      const a = P[lo], b = P[hi], k = (s - S[lo]) / ((S[hi] - S[lo]) || 1); o = o || {}; o.x = a.x + (b.x - a.x) * k; o.z = a.z + (b.z - a.z) * k; o.h = Math.atan2(b.x - a.x, b.z - a.z); return o; } };
  }
  const acNight = () => clamp((game.darkness - 0.25) / 0.5, 0, 1);

  /* ---------- airliners: an original twin-jet with a peacock-feather tail. Four made-up airlines ---------- */
  const AC_LIVERIES = [
    { name: 'MAYIL AIR', code: 'MY', body: 0xf4f6f8, main: 0x0f8f8a, acc: 0xffc23d, dark: 0x153a6b },
    { name: 'KURUVI EXPRESS', code: 'KV', body: 0xf6f2ee, main: 0xff6a1a, acc: 0xfff3e0, dark: 0x5a2a14 },
    { name: 'THENDRAL AIRWAYS', code: 'TH', body: 0xf5f2fa, main: 0x7a3cff, acc: 0xff7ac8, dark: 0x2a1458 },
    { name: 'KADAL AIR', code: 'KD', body: 0xf2f6fa, main: 0x1f6fd8, acc: 0x5ef2ff, dark: 0x0d2850 },
  ];
  const acHex = h => '#' + new THREE.Color(h).getHexString();
  const AC_LINER = (() => {
    const prof = [[0.02, -15.6], [0.5, -15.1], [0.95, -13.6], [1.38, -11.6], [1.68, -9.6], [1.8, -8], [1.8, 9], [1.76, 10.4], [1.62, 11.9], [1.34, 13.2], [0.95, 14.2], [0.5, 14.85], [0.02, 15.15]];
    const fuse = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), GFX_HIGH ? 44 : 20); fuse.rotateX(Math.PI / 2);
    const P = fuse.attributes.position, UV = fuse.attributes.uv;
    const lift = z => z < -8 ? Math.pow((-8 - z) / 7.6, 1.6) * 1.25 : z > 11 ? -Math.pow((z - 11) / 4.15, 2) * 0.5 : 0;   // the tail sweeps up, the nose dips a little
    for (let i = 0; i < P.count; i++){ const z = P.getZ(i); P.setY(i, P.getY(i) + lift(z) + 3.3); UV.setY(i, (z + 15.6) / 30.8); }
    fuse.computeVertexNormals();
    return { fuse, lift };
  })();
  const acKit = aircraftKit({ GFX_HIGH, game, acG, acMesh, acVC, acVCs, mergeGeos, mergeColored });
  // the wheels (./gear.ts): the doors are cut from the plane's own skin, so the kit gets the body, the belly and the wing
  const acGear = linerGear({ GFX_HIGH, acG, acMesh, mat: acVCs, mergeColored, paintGeo, bounce: acBounce, camera, skins: [[AC_LINER.fuse, new THREE.Color(0xc9ccd2).multiply(new THREE.Color(0xdcdfe4)).getHex()], [acKit.belly, 0xc9ccd2], [acKit.put(acKit.wingL, 0, 2.3, -1.2), 0x949ba6]] }); AC.gearKit = acGear;
  function acFuseTex(L, glow){
    const K = GFX_HIGH && !glow ? 2 : 1;   // the painted skin is twice as sharp on High
    return acCanvas(512 * K, 1024 * K, (g) => {
      const W = 512, H = 1024; g.scale(K, K);
      const Y = z => (1 - (z + 15.6) / 30.8) * H, U = u => u * W;
      if (glow){ g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
      else {
        g.fillStyle = acHex(L.body); g.fillRect(0, 0, W, H);
        g.fillStyle = '#c9ccd2'; g.fillRect(0, 0, U(0.13), H); g.fillRect(U(0.87), 0, U(0.13), H);
        // a sweep of the airline's colour climbing up the back of the plane, and a stripe along each side
        g.fillStyle = acHex(L.main);
        for (let z = -15.6; z < -2; z += 0.1){ const w = clamp((-2 - z) / 13, 0, 1) ** 1.4 * 0.27; g.fillRect(U(0.5 - w), Y(z + 0.1), U(w * 2) + 1, Y(z) - Y(z + 0.1) + 1); }
        for (const [a, b] of [[0.236, 0.258], [0.742, 0.764]]){ g.fillStyle = acHex(L.main); g.fillRect(U(a), Y(14), U(b - a), Y(-12) - Y(14)); g.fillStyle = acHex(L.acc); g.fillRect(U(a - 0.012), Y(13), U(0.006), Y(-11) - Y(13)); }
        // doors
        g.strokeStyle = 'rgba(60,64,74,.65)'; g.lineWidth = 2;
        for (const z of [10.7, -7.6]) for (const u of [0.25, 0.75]) g.strokeRect(U(u - 0.012), Y(z + 0.5), U(0.11) * (u < 0.5 ? 1 : -1), Y(z - 0.5) - Y(z + 0.5));
        // the airline's name, reading nose to tail on both sides
        g.font = '700 30px Teko, "Arial Narrow", sans-serif'; g.fillStyle = acHex(L.dark); g.textBaseline = 'middle';
        g.save(); g.translate(U(0.335), Y(8.6)); g.rotate(Math.PI / 2); g.fillText(L.name, 0, 0); g.restore();
        g.save(); g.translate(U(0.665), Y(8.6)); g.rotate(-Math.PI / 2); g.textAlign = 'right'; g.fillText(L.name, 0, 0); g.restore();
      }
      if (!glow) acKit.fuseDetail(g, U, Y);
      // passenger windows (they glow warm at night) and the cockpit windows
      g.fillStyle = glow ? '#ffd9a0' : '#1d2836';
      for (let z = -8.6; z < 9.6; z += 0.95) for (const u of [0.283, 0.717]){ if (Math.abs(z + 7.6) < 0.7) continue; const y = Y(z); if (!glow){ g.fillStyle = '#c4c9d1'; g.beginPath(); g.roundRect ? g.roundRect(U(u - 0.021), y - 6.6, U(0.042), 13.2, 5) : g.rect(U(u - 0.021), y - 6.6, U(0.042), 13.2); g.fill(); g.fillStyle = '#1d2836'; } g.beginPath(); g.roundRect ? g.roundRect(U(u - 0.016), y - 5, U(0.032), 10, 4) : g.rect(U(u - 0.016), y - 5, U(0.032), 10); g.fill(); }
      if (!glow){ g.fillStyle = '#16202c'; g.beginPath(); g.moveTo(U(0.36), Y(12.3)); g.lineTo(U(0.64), Y(12.3)); g.lineTo(U(0.6), Y(13.25)); g.lineTo(U(0.4), Y(13.25)); g.closePath(); g.fill();
        g.strokeStyle = acHex(L.body); g.lineWidth = 3; for (const u of [0.43, 0.5, 0.57]){ g.beginPath(); g.moveTo(U(u), Y(12.3)); g.lineTo(U(u), Y(13.25)); g.stroke(); } }
    });
  }
  const AC_LMAT = AC_LIVERIES.map(L => {
    const map = acFuseTex(L, false), em = acFuseTex(L, true);
    return acBounce(new THREE.MeshStandardMaterial({ map, color: 0xdcdfe4, emissive: 0xffffff, emissiveMap: em, emissiveIntensity: 0, metalness: 0.25, roughness: 0.32, envMap: game.envMap, envMapIntensity: 1.1 }));
  });
  // opts: { gear: true if the wheels can fold away, lights: true for blinking beacons and strobes }
  function acMakeLiner(li, opts){
    opts = opts || {}; const L = AC_LIVERIES[li % AC_LIVERIES.length], A = AC_LINER, grp = new THREE.Group(); grp.rotation.order = 'YXZ';
    const fuse = new THREE.Mesh(A.fuse, AC_LMAT[li % AC_LIVERIES.length]); fuse.castShadow = true; grp.add(fuse);
    fuse.receiveShadow = true;
    const parts = acKit.linerParts(L), gm = opts.gear ? acGear.make() : null, fans = [], flaps = [];
    parts.push(...acGear.lines); if (!gm) parts.push(...acGear.baked());   // parked planes: legs baked in
    const sleeve = opts.lights ? acMesh(acKit.sleeves(L.body), acVCs, true) : null; if (sleeve) grp.add(sleeve); else parts.push(...acKit.sleeves(L.body));   // it only slides on planes that fly
    const body = acMesh(parts, acVCs, true); grp.add(body); if (gm) grp.add(gm);
    for (const s of [-1, 1]){ const f = new THREE.Mesh(acKit.FAN, acVC); f.position.set(s * 5.2, 1.55, 3.3); grp.add(f); fans.push(f); }
    if (opts.lights) for (const s of [-1, 1]){ const m = acMesh(acKit.flapG.map(q => acG(q, 0xc3c8d0, 0, 0, 0, 0, 0, 0, s < 0 ? -1 : 1)), acVCsD, true); m.position.set(0, 2.3, -1.2); grp.add(m); flaps.push(m); }
    // lights: red on the left wing tip, green on the right, white on the tail; a red beacon and white strobes that blink
    const nav = [acG(new THREE.SphereGeometry(0.16, 8, 6), 0xff2a2a, 13.62, 3.2, -5.0), acG(new THREE.SphereGeometry(0.16, 8, 6), 0x2aff6a, -13.62, 3.2, -5.0), acG(new THREE.SphereGeometry(0.16, 8, 6), 0xffffff, 0, 4.42, -15.72)];
    if (opts.lights) grp.add(acMesh(nav, acLit));
    const ud = grp.userData; Object.assign(ud, { body, gear: gm && gm.userData.G, livery: L, li, fans, flaps, sleeve, revT: 0, flapT: 0 });
    if (opts.lights){
      const bm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2030).multiplyScalar(HDR * 1.4) });
      const beacon = new THREE.Mesh(mergeColored([acG(new THREE.SphereGeometry(0.22, 8, 6), 0xffffff, 0, 5.2, 1), acG(new THREE.SphereGeometry(0.22, 8, 6), 0xffffff, 0, 1.12, 1)]), bm); grp.add(beacon);
      const strobe = new THREE.Mesh(mergeColored([acG(new THREE.SphereGeometry(0.2, 8, 6), 0xffffff, 13.66, 3.2, -5.3), acG(new THREE.SphereGeometry(0.2, 8, 6), 0xffffff, -13.66, 3.2, -5.3), acG(new THREE.SphereGeometry(0.2, 8, 6), 0xffffff, 0, 4.55, -15.7)]), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 1, 1).multiplyScalar(HDR * 2) }));
      grp.add(strobe); Object.assign(ud, { beacon, strobe });
      // a landing light glow on the nose gear (a sprite: no extra real light)
      const ll = new THREE.Sprite(new THREE.SpriteMaterial({ map: acDotTex, color: 0xfff4d8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 })); ll.position.set(0, 2.2, 13.5); ll.scale.set(9, 9, 1); grp.add(ll); ud.land = ll;
    }
    grp.scale.setScalar(0.92); scene.add(grp); return grp;
  }
  // a soft round dot, used for glows
  const acDotTex = acCanvas(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  // blink beacons and strobes, show the landing light and turn on the window glow at night
  function acLinerLights(m, landK, rev, up){
    const ud = m.userData, y = m.position.y, dt = game.gdt || 0;
    // moving parts: the fans turn, the wheels fold away after take-off (up: they should be up now), the flaps slide out low down
    for (const f of ud.fans) f.rotation.z -= dt * 22;
    if (ud.gear) acGear.step(m, up, dt);
    ud.flapT += clamp((y < 130 ? 1 : 0) - ud.flapT, -dt * 0.25, dt * 0.25);
    for (const f of ud.flaps){ f.position.set(0, 2.3 - ud.flapT * 0.16, -1.2 - ud.flapT * 0.7); }
    if (ud.sleeve){ ud.revT = clamp(ud.revT + (rev ? dt : -dt) * 1.1, 0, 1); ud.sleeve.position.z = -0.66 * ud.revT * ud.revT * (3 - 2 * ud.revT); }   // reverse thrust
    if (ud.beacon) ud.beacon.visible = (game.time * 1.1 + ud.li * 0.3) % 1 < 0.45;
    if (ud.strobe) ud.strobe.visible = (game.time * 1.3 + ud.li * 0.17) % 1 < 0.07;
    if (ud.land){ const dx = camera.position.x - m.position.x, dz = camera.position.z - m.position.z, f = clamp((dx * Math.sin(m.rotation.y) + dz * Math.cos(m.rotation.y)) / (Math.hypot(dx, dz) || 1) * 6 - 5, 0, 1);   // it shines straight ahead: no glow from the side
      ud.land.material.opacity = (landK || 0) * f * (0.35 + 0.65 * acNight()); ud.land.visible = ud.land.material.opacity > 0.01; }
  }

  // reverse thrust: on from just after touchdown until the plane has slowed down. Dust or spray blows forwards from both engines
  const acRevOn = P => P.t > 0.7 && P.v > 22;
  function acRevBlast(P, m, dt){ const k = m.userData.revT; if (k > 0.5 && (P.x - camera.position.x) ** 2 + (P.z - camera.position.z) ** 2 < 4e5) reverseBlast(P, [[-4.8, 1.5], [4.8, 1.5]], P.v, k, dt); }

  /* ---------- helicopters: the Kuruvi K-2 (sparrow), an original little four-blade chopper ---------- */
  const AC_HELI_COLS = { civil: { a: 0xff7a1a, b: 0xfff3e8, c: 0x1c2a3a }, rescue: { a: 0xd4d7dc, b: 0xd8282c, c: 0x0f8f8a } };
  function acMakeHeli(kind){
    const C = AC_HELI_COLS[kind] || AC_HELI_COLS.civil, g = new THREE.Group(); g.rotation.order = 'YXZ';
    // the shape is in ./aircraft.ts
    const { body, glass, pilot, decal, blades, tail, inner, scr } = acKit.heli(C, kind === 'rescue' ? 'RESCUE' : 'KURUVI K-2'); g.add(body, glass, pilot, decal, inner);
    // the main rotor: four blades (they blur into a see-through disc as they speed up) and a little fan in the tail ring
    const rotor = new THREE.Group(); rotor.position.set(0, 3.62, 0); g.add(rotor); rotor.add(blades);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(5.7, 40), new THREE.MeshBasicMaterial({ color: 0x20232a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })); disc.rotation.x = -Math.PI / 2; disc.position.y = 3.63; g.add(disc);
    tail.position.set(0, 2.3, -7.05); g.add(tail);
    const nav = acMesh([acG(new THREE.SphereGeometry(0.1, 6, 5), 0xff2a2a, 1.2, 2.32, -5.6), acG(new THREE.SphereGeometry(0.1, 6, 5), 0x2aff6a, -1.2, 2.32, -5.6)], acLit); g.add(nav);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2030).multiplyScalar(HDR * 1.5) })); beacon.position.set(0, 4.16, -7.2); g.add(beacon);
    Object.assign(g.userData, { body, glass, pilot, decal, inner, scr, rotor, blades, disc, tail, beacon, kind });
    scene.add(g); return g;
  }

  /* ---------- the airport, built once: everything still is welded into a few meshes per material ---------- */
  const AC_GATES = [{ z: 160, ai: 0 }, { z: 200, ai: 1 }, { z: 405 }, { z: 445 }], AC_GATE_X = 655;
  const AC_KIOSK = { x: 633, z: 16 }, AC_HPAD = { x: 742, z: -255 }, AC_RACE = { x: 676, z: -410 };
  const AC_GLOW = [];   // [x, y, z, colour, size, seq]: little glowing lights, drawn as one set of points
  const acGlowAdd = (x, y, z, c, s, q) => AC_GLOW.push([x, y, z, c, s || 1.2, q || 0]);
  const acGrp = new THREE.Group(); scene.add(acGrp);   // airport detail: hidden when you are far away
  const acFar = new THREE.Group(); scene.add(acFar);   // big things seen from far (tower, hall, hangar)
  function acSignTex(text, bg, fg, w, h, font){ return acCanvas(w || 512, h || 96, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = Math.round(H * 0.72); const set = () => g.font = font || `700 ${fs}px Teko, "Arial Narrow", sans-serif`; set(); while (fs > 10 && g.measureText(text).width > W * 0.92){ fs -= 2; set(); } g.fillText(text, W / 2, H * 0.56); }); }
  function acSign(text, w, h, bg, fg, glowK){
    const key = [text, w, h, bg, fg].join('|'); if (acSignCache[key]) return new THREE.Mesh(acSignCache[key].geometry, acSignCache[key].material);
    const mat = new THREE.MeshLambertMaterial({ map: acSignTex(text, bg, fg, 1024, Math.round(1024 * h / w)), emissive: 0xffffff, emissiveMap: null, side: THREE.DoubleSide });
    mat.emissiveMap = mat.map; mat.emissiveIntensity = glowK || 0.35; mat.userData.signK = glowK || 0.35; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); AC_SIGNS.push(mat); acSignCache[key] = m; return m;
  }
  const AC_SIGNS = [], AC_NEAR = [], acSignCache = {};
  // glass walls with a lit hall behind them (the lights glow at night)
  const acGlassTex = acCanvas(256, 128, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#a8c8dc'); gr.addColorStop(1, '#40627e'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    for (let n = 0; n < 50; n++){ g.fillStyle = `rgba(255,236,190,${0.2 + Math.random() * 0.5})`; g.fillRect(Math.random() * W, 56 + Math.random() * 60, 6 + Math.random() * 14, 3); }
    for (let n = 0; n < 26; n++){ g.fillStyle = 'rgba(30,26,40,.55)'; const x = Math.random() * W; g.fillRect(x, 92 + Math.random() * 14, 3, 18); g.beginPath(); g.arc(x + 1.5, 90 + Math.random() * 12, 2.4, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,255,255,.8)'; for (let x = 0; x < W; x += 32) g.fillRect(x, 0, 3, H); g.fillRect(0, 0, W, 4); g.fillRect(0, 62, W, 3); g.fillRect(0, H - 4, W, 4);
  });
  acGlassTex.wrapS = THREE.RepeatWrapping;
  const acGlassMats = [];
  function acGlass(rep){ const t = acGlassTex.clone(); t.needsUpdate = true; t.repeat.set(rep, 1); const m = new THREE.MeshLambertMaterial({ map: t, emissive: 0xffe2b0, emissiveMap: t, emissiveIntensity: 0.12 }); acGlassMats.push(m); return m; }
  function acConcreteTex(withTaxi){
    return acCanvas(256, 512, (g, W, H) => {
      g.fillStyle = '#76747c'; g.fillRect(0, 0, W, H);
      for (let n = 0; n < 900; n++){ g.fillStyle = `rgba(${Math.random() < 0.5 ? '40,38,44' : '255,255,255'},${Math.random() * 0.06})`; g.fillRect(Math.random() * W, Math.random() * H, 2 + Math.random() * 12, 2 + Math.random() * 12); }
      for (let n = 0; n < 14; n++){ g.fillStyle = `rgba(30,28,30,${0.05 + Math.random() * 0.08})`; g.beginPath(); g.ellipse(Math.random() * W, Math.random() * H, 6 + Math.random() * 20, 4 + Math.random() * 10, Math.random() * 3, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(60,58,64,.45)'; g.lineWidth = 1.5; for (let y = 0; y <= H; y += 26){ g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = 0; x <= W; x += 26){ g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
      if (withTaxi){   // the taxiway band (x 652..666 of the 49 m strip), dark asphalt with a yellow centre line and edge lines
        const X = m => (m - 620.5) / 49 * W; g.fillStyle = '#3a383e'; g.fillRect(X(652), 0, X(666) - X(652), H);
        for (let n = 0; n < 300; n++){ g.fillStyle = `rgba(255,255,255,${Math.random() * 0.05})`; g.fillRect(X(652) + Math.random() * (X(666) - X(652)), Math.random() * H, 2, 6); }
        g.fillStyle = '#f2c14e'; g.fillRect(X(659) - 1.5, 0, 3, H); g.fillRect(X(652.4), 0, 1.5, H); g.fillRect(X(665.4), 0, 1.5, H);
      }
    });
  }
  function acBuildAirport(){
    const L = [], S = [];   // L: plain vertex-coloured parts, S: shiny ones
    // concrete over the bare pier, with the parallel taxiway on the west side
    const west = acConcreteTex(true); const wz1 = GFX_HIGH ? 119 : 479; west.wrapT = THREE.RepeatWrapping; west.repeat.set(1, (wz1 + 479) / 100);
    const wm = new THREE.Mesh(new THREE.PlaneGeometry(49, wz1 + 479), new THREE.MeshLambertMaterial({ map: west, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    wm.rotation.x = -Math.PI / 2; wm.position.set(645, 0.028, (wz1 - 479) / 2); wm.receiveShadow = true; acFar.add(wm);
    const east = acConcreteTex(false); east.wrapT = THREE.RepeatWrapping; east.repeat.set(1, 9.6);
    const em = new THREE.Mesh(new THREE.PlaneGeometry(55, 958), new THREE.MeshLambertMaterial({ map: east, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    em.rotation.x = -Math.PI / 2; em.position.set(738, 0.028, 0); em.receiveShadow = true; acFar.add(em);
    // taxiway lights: blue edges, green centre
    for (let z = -430; z <= 110; z += 20){ acGlowAdd(652, 0.35, z, 0x3a6bff, 1.0); acGlowAdd(666, 0.35, z, 0x3a6bff, 1.0); L.push(acG(acCyl(0.12, 0.12, 0.35, 6), 0x2f5bff, 652, 0.18, z), acG(acCyl(0.12, 0.12, 0.35, 6), 0x2f5bff, 666, 0.18, z)); }
    for (let z = -425; z <= 110; z += 15) acGlowAdd(659, 0.08, z, 0x2aff7a, 0.8);
    // runway: edge lights, centre line lights, green threshold, red ends, approach lights (the rabbit runs toward the runway), PAPI
    for (let z = -460; z <= 460; z += 30) for (const x of [669, 711]) acGlowAdd(x, 0.4, z, 0xfff0c0, 1.4);
    for (let z = -440; z <= 440; z += 15) acGlowAdd(690, 0.06, z, 0xffffff, 0.7);
    for (let x = 671; x <= 709; x += 3.8){ acGlowAdd(x, 0.3, -461, 0x2aff6a, 1.1); acGlowAdd(x, 0.3, 461, 0xff2a2a, 1.1); }
    for (const [z0, d] of [[-460, -1], [460, 1]]) for (let k = 1; k <= 10; k++){ const z = z0 + d * k * 12; for (let x = -6; x <= 6; x += 2) acGlowAdd(690 + x, 0.45, z, k <= 2 ? 0xff3030 : 0xfff6e0, 1.3, (10 - k) / 10 + 0.02); }
    for (const z of [-380, 380]) for (let k = 0; k < 4; k++) acGlowAdd(668 - k * 2.2, 0.45, z, k < 2 ? 0xffffff : 0xff2a2a, 1.4);
    // ---- the grand terminal hall: glass all round, a white wave roof, the entrance canopy and big signs ----
    const GW = [];   // glass walls: [x0, z0, x1, z1, height], all welded into one mesh further down
    GW.push([644, 25, 644, 110, 14], [622, 110, 622, 25, 14], [622, 25, 644, 25, 14]);
    S.push(acG(acBox(22, 0.4, 85), 0xe4e6ec, 633, 13.9, 67.5), acG(acBox(22, 14, 0.4), 0xd8dce4, 633, 7, 109.8));
    islandBoxes.push({ x0: 622, x1: 644, z0: 25, z1: 110, h: 14 });
    const roofG = new THREE.PlaneGeometry(31, 95, 8, 30), rp = roofG.attributes.position; for (let i = 0; i < rp.count; i++) rp.setZ(i, Math.sin(rp.getY(i) * 0.09) * 1.1 + Math.cos(rp.getX(i) * 0.22) * 0.5); roofG.computeVertexNormals();
    const roof = new THREE.Mesh(roofG, new THREE.MeshLambertMaterial({ color: 0xf8f9fb, side: THREE.DoubleSide })); roof.rotation.x = -Math.PI / 2; roof.position.set(633, 14.9, 66); roof.castShadow = true; acFar.add(roof);
    for (let z = 22; z <= 112; z += 15) for (const x of [619, 647]) L.push(acG(acCyl(0.3, 0.3, 15, 8), 0xe8eaf0, x, 7.4, z));
    S.push(acG(acBox(26, 0.45, 9), 0xf0f2f6, 633, 6.2, 19.5)); for (const x of [622, 644]) S.push(acG(acCyl(0.25, 0.25, 6.2, 8), 0xc8ccd4, x, 3.1, 16));
    const s1 = acSign('CHENNAI INTERNATIONAL', 20, 2.6, '#1b2340', '#5ef2ff', 0.6); s1.position.set(633, 11.2, 24.85); s1.rotation.y = Math.PI; acFar.add(s1);
    const s2 = acSign('CHENNAI INTERNATIONAL', 26, 3.2, '#1b2340', '#ffd166', 0.6); s2.position.set(644.1, 11.2, 67.5); s2.rotation.y = Math.PI / 2; acFar.add(s2);
    for (let x = 621; x <= 645; x += 3) acGlowAdd(x, 15.2, 21.6, 0xfff4e0, 0.9);
    // ---- the gate concourse: long low glass building (the old one stands in the middle on High graphics) ----
    const conc = (z0, z1) => { const len = z1 - z0; GW.push([634, z0, 634, z1, 9], [620, z1, 620, z0, 9]); islandBoxes.push({ x0: 620, x1: 634, z0, z1, h: 9 });
      S.push(acG(acBox(16, 0.5, len + 2), 0xf6f8fb, 627, 9.25, (z0 + z1) / 2)); for (let z = z0 + 4; z < z1; z += 12) acGlowAdd(634.6, 8.8, z, 0xfff1d8, 1.0); };
    conc(110, 224); conc(376, 472); if (!GFX_HIGH) conc(224, 376);
    S.push(acG(acBox(14, 9, 0.4), 0xd8dce4, 627, 4.5, 471.8));
    { const pos = [], uv = [], nor = [];
      for (const [x0, z0, x1, z1, h] of GW){ const L = Math.hypot(x1 - x0, z1 - z0), u = L / 24, nx = (z1 - z0) / L, nz = -(x1 - x0) / L;
        const q = [[x0, 0, z0, 0, 0], [x1, 0, z1, u, 0], [x1, h, z1, u, 1], [x0, 0, z0, 0, 0], [x1, h, z1, u, 1], [x0, h, z0, 0, 1]];
        for (const [x, y, z, a, b] of q){ pos.push(x, y, z); uv.push(a, b); nor.push(-nx, 0, -nz); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      const gm = new THREE.Mesh(g, acGlass(1)); gm.material.side = THREE.DoubleSide; gm.receiveShadow = true; acFar.add(gm); }
    for (const G of AC_GATES){   // jet bridges up to the front door of each gate
      S.push(acG(acBox(10, 2.6, 2.6), 0xc4c8d0, 639.5, 4.0, G.z + 4.2), acG(acBox(2.6, 3.0, 3.4), 0x9aa0aa, 645.6, 3.9, G.z + 3.6));
      for (const x of [637, 643]) L.push(acG(acCyl(0.18, 0.18, 2.8, 6), 0x9aa0aa, x, 1.4, G.z + 4.2));
      L.push(acG(new THREE.PlaneGeometry(1.2, 22), 0xf2c14e, AC_GATE_X + 4, 0.06, G.z, -Math.PI / 2, 0, Math.PI / 2));   // lead-in line
      L.push(acG(acBox(0.3, 2.2, 0.3), 0x2a2d34, 641, 1.1, G.z - 5), acG(acBox(1.6, 1.0, 0.2), 0x1a1d24, 641, 2.6, G.z - 5));   // docking guide
      acGlowAdd(641, 2.6, G.z - 4.85, 0xffd166, 1.0);
      const n = makeLabel('GATE ' + (AC_GATES.indexOf(G) + 1), '#ffd166', 5); n.position.set(634.8, 10.5, G.z); acGrp.add(n); AC_NEAR.push([n, 320]);
    }
    // ---- the control tower: a slim shaft, a glass cab that glows green at night, a mast with a red light ----
    S.push(acG(acBox(10, 5, 10), 0xd8dce4, 748, 2.5, 30), acG(acCyl(2.3, 2.9, 34, 16), 0xe8ebf0, 748, 22, 30), acG(acCyl(5.6, 5.6, 0.7, 14), 0x2a2238, 748, 42.9, 30),
      acG(acCyl(4.4, 3.4, 1.2, 14), 0xc8ccd4, 748, 38.2, 30), acG(acCyl(0.16, 0.2, 6, 6), 0xd0d0d8, 748, 46.2, 30), acG(acCyl(1.6, 1.6, 0.6, 12), 0xe8ebf0, 748, 43.5, 30));
    const cabM = new THREE.MeshLambertMaterial({ color: 0x20425a, emissive: 0x3affc0, emissiveIntensity: 0.05, transparent: true, opacity: 0.92 }); acGlassMats.push(cabM); cabM.userData.night = 0.7;
    const cab = new THREE.Mesh(acCyl(5.3, 4.3, 3.6, 14), cabM); cab.position.set(748, 40.6, 30); acFar.add(cab);
    islandBoxes.push({ x0: 743, x1: 753, z0: 25, z1: 35, h: 43 }); acGlowAdd(748, 49.3, 30, 0xff2030, 3.2);
    const tl = makeLabel('TOWER', '#5ef2ff', 8); tl.position.set(748, 52, 30); acGrp.add(tl); AC_NEAR.push([tl, 700]);
    // ---- the big hangar: an arched roof, open doors toward the runway, a plane inside being looked after ----
    const arch = new THREE.CylinderGeometry(36, 36, 48, 28, 1, true, 0, Math.PI); arch.rotateZ(Math.PI / 2); arch.scale(1, 20 / 36, 1);
    const hg = new THREE.Mesh(arch, new THREE.MeshLambertMaterial({ color: 0x969db0, side: THREE.DoubleSide })); hg.position.set(740, 0, 298); hg.castShadow = hg.receiveShadow = true; acFar.add(hg);
    const backPts = []; for (let k = 0; k <= 20; k++){ const a = k / 20 * Math.PI; backPts.push([Math.cos(a) * 36, Math.sin(a) * 20]); }
    const back = acPlate(backPts, 0.5); back.rotateY(Math.PI / 2); S.push(acG(back, 0x8a8ea0, 764, 0, 298));
    for (let k = 0; k < 8; k++){ const a = k / 7 * Math.PI; S.push(acG(acBox(0.8, 0.8, 0.8), 0x3a3d48, 716, Math.sin(a) * 20, 298 + Math.cos(a) * 36)); }
    S.push(acG(acBox(1, 1.2, 73), 0x3a3d48, 716, 19.6, 298));
    const hs = acSign('HANGAR 2', 14, 2.4, '#2a1a3a', '#ffd166', 0.5); hs.position.set(715.6, 17.2, 298); hs.rotation.y = -Math.PI / 2; acFar.add(hs);
    const warm = new THREE.Mesh(new THREE.PlaneGeometry(60, 16), new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); warm.rotation.y = -Math.PI / 2; warm.position.set(763, 8, 298); acGrp.add(warm); AC.hangarWarm = warm;
    for (let x = 722; x <= 758; x += 9) for (const z of [278, 318]) acGlowAdd(x, 17, z, 0xfff4e0, 1.6);
    islandBoxes.push({ x0: 762, x1: 766, z0: 262, z1: 334, h: 20 }, { x0: 716, x1: 766, z0: 259, z1: 264, h: 10 }, { x0: 716, x1: 766, z0: 332, z1: 337, h: 10 });
    const inside = acMakeLiner(1); inside.position.set(744, 0, 298); inside.rotation.y = Math.PI / 2; acGrp.add(inside);
    for (const s of [-1, 1]) L.push(acG(acBox(3, 4, 2), 0xffd166, 744 + s * 3, 2, 298 + s * 10), acG(acBox(0.5, 5, 0.5), 0x3a3d48, 744 + s * 3, 2.5, 298 + s * 10 + 1.3));   // work stands
    // ---- parked airliners at the north gates ----
    for (const [i, G] of AC_GATES.entries()) if (G.ai === undefined){ const p = acMakeLiner(i); p.position.set(AC_GATE_X, 0, G.z); p.rotation.y = -Math.PI / 2; acGrp.add(p); const box = { x0: 641, x1: 669, z0: G.z - 2, z1: G.z + 2, h: 5 }; islandBoxes.push(box); AC.parked.push({ mesh: p, box, li: i, x: AC_GATE_X, z: G.z, h: -Math.PI / 2, kind: 'gate', taken: false }); }
    AC.parked.push({ mesh: inside, box: null, li: 1, x: 744, z: 298, h: Math.PI / 2, kind: 'hangar', taken: false });   // the one in the hangar has no box of its own
    // ---- fuel farm ----
    for (const [x, z] of [[630, -310], [630, -285], [643, -298]]){ S.push(acG(acCyl(5.2, 5.2, 9, 20), 0xf2f4f6, x, 4.5, z), acG(acCyl(5.25, 5.25, 1.2, 20), 0x0f8f8a, x, 6.5, z), acG(acCyl(5.4, 5.4, 0.4, 20), 0x9aa0aa, x, 9.1, z)); islandBoxes.push({ x0: x - 5, x1: x + 5, z0: z - 5, z1: z + 5, h: 9 }); }
    // ---- floodlight masts over the aprons (and a warm pool of light under each at night) ----
    AC.pools = [];
    for (const [x, z, dx] of [[637, 182, 1], [637, 425, 1], [725, 240, -1], [725, -210, 1]]){
      S.push(acG(acCyl(0.35, 0.5, 22, 8), 0x9aa0aa, x, 11, z), acG(acBox(3.6, 1.2, 1.2), 0x3a3d48, x + dx * 0.6, 22, z));
      for (let k = -1; k <= 1; k++) acGlowAdd(x + dx * 1.3, 21.6, z + k * 1.1, 0xfff1d0, 3.0);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(17, 28), new THREE.MeshBasicMaterial({ map: acDotTex, color: 0xffd9a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }));
      pool.rotation.x = -Math.PI / 2; pool.position.set(x + dx * 9, 0.09, z); acGrp.add(pool); AC.pools.push(pool);
    }
    // ---- the airport helipad ----
    acHelipad(AC_HPAD.x, AC_HPAD.z, 0.05, 'AIRPORT HELIPAD', L);
    // ---- the ticket desk under the hall's entrance canopy ----
    acKiosk(AC_KIOSK.x, AC_KIOSK.z, Math.PI, L);
    // ---- runway races: a start-light pole, start and finish lines, a gold marker ----
    acRaceProps(L);
    acGrp.add(acMesh(L, acVC, true)); acFar.add(acMesh(S, acVCs, true));
  }
  // helipads: a dark disc with a white H in a circle, a yellow edge and lights round it
  const acPadTex = acCanvas(256, 256, (g, W) => {
    g.fillStyle = '#3a3c44'; g.beginPath(); g.arc(128, 128, 127, 0, 7); g.fill();
    g.strokeStyle = '#ffd166'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.stroke();
    g.strokeStyle = '#ffffff'; g.lineWidth = 9; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.stroke();
    g.fillStyle = '#ffffff'; g.fillRect(92, 80, 18, 96); g.fillRect(146, 80, 18, 96); g.fillRect(92, 119, 72, 18);
  });
  const AC_PADGEO = [];
  // several textured geometries (position, normal, uv) welded into one
  function acJoin(list){ const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) g.setAttribute(k, new THREE.Float32BufferAttribute(list.flatMap(q => [...q.attributes[k].array]), k === 'uv' ? 2 : 3)); return g; }
  const acPadMat = new THREE.MeshLambertMaterial({ map: acPadTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  function acHelipad(x, z, y, name, L, opts){
    const m = new THREE.CircleGeometry(9.5, 40).toNonIndexed(); m.rotateX(-Math.PI / 2); m.translate(x, y + 0.03, z); AC_PADGEO.push(m);
    for (let k = 0; k < 12; k++){ const a = k / 12 * Math.PI * 2; acGlowAdd(x + Math.cos(a) * 9.8, y + 0.25, z + Math.sin(a) * 9.8, k % 2 ? 0x2aff6a : 0xffc23d, 1.1); if (L) L.push(acG(acCyl(0.14, 0.14, 0.2, 6), k % 2 ? 0x2aff6a : 0xffc23d, x + Math.cos(a) * 9.8, y + 0.1, z + Math.sin(a) * 9.8)); }
    const pad = Object.assign({ x, z, y, name }, opts || {}); AC.pads.push(pad); return pad;
  }
  function acKiosk(x, z, ry, L, name, par){
    par = par || acGrp;
    const c = Math.cos(ry), s = Math.sin(ry), P = (dx, dz) => [x + dx * c + dz * s, z - dx * s + dz * c];
    const add = (geo, col, dx, y, dz) => { const [px, pz] = P(dx, dz); L.push(acG(geo, col, px, y, pz, 0, ry, 0)); };
    add(acBox(4.4, 1.1, 1.1), 0x1b2340, 0, 0.55, 0); add(acBox(4.6, 0.1, 1.3), 0xffd166, 0, 1.15, 0); add(acBox(4.4, 2.6, 0.2), 0x2a3256, 0, 1.3, 0.9);
    for (const dx of [-2.3, 2.3]) add(acBox(0.16, 3.4, 0.16), 0xd0d0d8, dx, 1.7, -0.6);
    add(acBox(5.4, 0.16, 2.6), 0xf4f4f8, 0, 3.45, 0.1);
    const sg = acSign('✈ FLIGHTS', 4.2, 0.9, '#0f8f8a', '#ffffff', 0.45); const [sx, sz] = P(0, -0.55); sg.position.set(sx, 3.0, sz); sg.rotation.y = ry + Math.PI; par.add(sg); if (par !== acGrp) AC_NEAR.push([sg, 700]);
    const lab = makeLabel(name || '✈ FLIGHTS', '#5ef2ff', 6); const [lx, lz] = P(0, 0); lab.position.set(lx, 6.2, lz); par.add(lab);
    const [gx, gz] = P(0, -0.6); acGlowAdd(gx, 3.1, gz, 0x5ef2ff, 2.2);
    const desk = { x: P(0, -2.6)[0], z: P(0, -2.6)[1], A: null, lab }; AC.desks.push(desk); return desk;
  }
  function acRaceProps(L){
    // start line, 400 m and 700 m finish lines (chequered), the start lights, and the finish arch (shown in a race)
    const ck = acCanvas(256, 32, (g) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++){ g.fillStyle = (i + j) % 2 ? '#111' : '#f4f4f4'; g.fillRect(i * 8, j * 8, 8, 8); } });
    const lines = new THREE.Group(); acGrp.add(lines);
    const st = new THREE.Mesh(new THREE.PlaneGeometry(38, 0.7), new THREE.MeshLambertMaterial({ color: 0xf4f4f4, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); st.rotation.x = -Math.PI / 2; st.position.set(690, 0.07, -400); lines.add(st);
    { const fg = [400, 700].map(d => { const g = new THREE.PlaneGeometry(38, 1.8).toNonIndexed(); g.rotateX(-Math.PI / 2); g.translate(690, 0.07, -400 + d); return g; });
      lines.add(new THREE.Mesh(acJoin(fg), new THREE.MeshLambertMaterial({ map: ck, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
      for (const d of [400, 700]){ const l = makeLabel(d + ' m', '#ffd166', 7); l.position.set(666, 4, -400 + d); acGrp.add(l); AC_NEAR.push([l, 400]); } }
    const pole = new THREE.Group(); pole.position.set(668.5, 0, -397); pole.rotation.y = Math.PI; acGrp.add(pole);
    pole.add(acMesh([acG(acBox(0.24, 4.6, 0.24), 0x50545a, 0, 2.3, 0), acG(acBox(0.7, 2.6, 0.3), 0x15161a, 0, 3.6, 0), acG(acBox(0.9, 0.12, 0.5), 0xffd166, 0, 4.95, 0)]));
    const lamps = new THREE.InstancedMesh(new THREE.CircleGeometry(0.17, 12), new THREE.MeshBasicMaterial({ color: 0xffffff }), 7), M = new THREE.Matrix4();
    for (let i = 0; i < 7; i++){ M.makeTranslation(0, 4.65 - i * 0.36, 0.16); lamps.setMatrixAt(i, M); lamps.setColorAt(i, new THREE.Color(0x222222)); }
    lamps.frustumCulled = false; pole.add(lamps);
    const arch = new THREE.Group(); arch.visible = false; acGrp.add(arch);
    arch.add(acMesh([acG(acBox(0.6, 8, 0.6), 0xf4f4f4, -19.5, 4, 0), acG(acBox(0.6, 8, 0.6), 0xf4f4f4, 19.5, 4, 0), acG(acBox(39.6, 0.4, 0.7), 0x2a1a3a, 0, 8.1, 0)]));
    const ban = acSign('RUNWAY FINISH', 26, 2.2, '#ff4fa3', '#ffffff', 0.7); ban.position.set(0, 6.6, 0); arch.add(ban);
    const beacon = makeBeacon(0xffd166); beacon.position.set(AC_RACE.x, 0, AC_RACE.z); acGrp.add(beacon);
    const lab = makeLabel('RUNWAY RACES', '#ffd166', 12); lab.position.set(AC_RACE.x - 6, 9, AC_RACE.z); acGrp.add(lab);
    AC.race = { lamps, arch, beacon, lab };
  }

  /* ---------- island airstrips: a ticket desk and a resort helipad beside each one ---------- */
  function acBuildIslands(){
    const L = [];
    for (const A of AIRPORTS){
      if (A === AIRPORTS[0]) continue;
      const I = ISLANDS.find(I => I.name === A.name); if (!I) continue;
      const d = acKiosk(A.rx + 34, I.z - 168, 0, L, '✈ ' + A.name.toUpperCase() + ' FLIGHTS', scene); d.A = A; d.I = I;
      acHelipad(A.rx + 66, I.z - 150, 0.02, I.name + ' resort helipad', L, { I });
      islandBoxes.push({ x0: A.rx + 31.5, x1: A.rx + 36.5, z0: I.z - 169, z1: I.z - 166, h: 3.4 });
    }
    AC.desks[0].A = AIRPORTS[0];
    const m = acMesh(L, acVC, true); scene.add(m);
  }
  /* ---------- the city hospital (a real building gets a helipad on its roof) and two tall towers with pads ---------- */
  function acBuildCityPads(){
    const ok = b => !b.sak && b.x1 - b.x0 >= 24 && b.z1 - b.z0 >= 24;
    let hosp = null, bd = 1e12;
    for (const b of buildings) if (ok(b) && b.h > 18 && b.h < 48){ const d = Math.hypot((b.x0 + b.x1) / 2 - 210, (b.z0 + b.z1) / 2 - 260); if (d < bd){ bd = d; hosp = b; } }
    const tall = buildings.filter(b => ok(b) && b !== hosp && b.h < 130).sort((a, b) => b.h - a.h).slice(0, 2);
    const L = [];
    const roofPad = (b, name, kind) => { const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2; return acHelipad(x, z, b.h + 0.06, name, L, { roof: b, kind }); };
    if (hosp){
      AC.hosp = roofPad(hosp, 'City Hospital helipad', 'hospital'); const x = AC.hosp.x, z = AC.hosp.z;
      // big signs on two sides: a white plus on green, and HOSPITAL in big letters, lit at night
      { const s0 = acSign('✚ CITY HOSPITAL', 16, 2.6, '#0f7a55', '#ffffff', 0.8), parts = [];
        for (const [dx, dz, ry] of [[0, (hosp.z1 - hosp.z0) / 2 + 0.12, 0], [(hosp.x1 - hosp.x0) / 2 + 0.12, 0, Math.PI / 2], [0, -(hosp.z1 - hosp.z0) / 2 - 0.12, Math.PI], [-(hosp.x1 - hosp.x0) / 2 - 0.12, 0, -Math.PI / 2]]){
          const g = new THREE.PlaneGeometry(16, 2.6).toNonIndexed(); g.rotateY(ry); g.translate(x + dx, hosp.h - 2.2, z + dz); parts.push(g); }
        const hs = new THREE.Mesh(acJoin(parts), s0.material); scene.add(hs); AC_NEAR.push([hs, 1500]); }
      for (let k = 0; k < 4; k++) L.push(acG(acBox(0.4, 1.6, 0.4), 0xd0d0d8, x + (k < 2 ? -1 : 1) * 10.5, hosp.h + 0.8, z + (k % 2 ? -1 : 1) * 10.5));
      const lab = makeLabel('✚ HOSPITAL', '#7dffb0', 16); lab.position.set(x, hosp.h + 14, z); scene.add(lab); AC_NEAR.push([lab, 900]);
      AREAS.push({ name: 'City Hospital', sub: 'Rescue helicopter pad on the roof', x, z, r: 40 });
      TP.hospital = [nearestRoad(x) + 4.5, z, 0];
    }
    tall.forEach((b, i) => roofPad(b, ['Sky Tower helipad', 'Marina Heights helipad'][i], 'tower'));
    if (L.length) scene.add(acMesh(L, acVC));
  }
  /* ---------- glowing lights: one set of points for the whole airport and the island airstrips ---------- */
  function acBuildGlow(){
    for (const A of AIRPORTS){ if (A === AIRPORTS[0]) continue; for (let z = A.rz0; z <= A.rz1; z += 30) for (const x of [A.rx - 21, A.rx + 21]) acGlowAdd(x, 0.4, z, 0xfff0c0, 1.3); for (let x = A.rx - 19; x <= A.rx + 19; x += 4.75){ acGlowAdd(x, 0.3, A.rz0 - 1, 0x2aff6a, 1.1); acGlowAdd(x, 0.3, A.rz1 + 1, 0xff2a2a, 1.1); } }
    const n = AC_GLOW.length, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), siz = new Float32Array(n), seq = new Float32Array(n);
    AC_GLOW.forEach(([x, y, z, c, s, q], i) => { pos.set([x, y, z], i * 3); _acC.setHex(c); col.set([_acC.r, _acC.g, _acC.b], i * 3); siz[i] = s; seq[i] = q; });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('acol', new THREE.BufferAttribute(col, 3)); g.setAttribute('asize', new THREE.BufferAttribute(siz, 1)); g.setAttribute('aseq', new THREE.BufferAttribute(seq, 1));
    const mat = new THREE.ShaderMaterial({
      uniforms: { uK: { value: 0.2 }, uT: { value: 0 }, uScale: { value: 600 }, uHDR: { value: HDR } },
      vertexShader: `attribute vec3 acol; attribute float asize; attribute float aseq; uniform float uK, uT, uScale; varying vec3 vC; varying float vA;
      void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float rab = aseq > 0.0 ? step(abs(fract(uT * 1.6) - aseq), 0.05) * 3.0 : 0.0;
        float d = -mv.z; vA = uK * (1.0 + rab) * clamp(1.6 - d / 2600.0, 0.0, 1.0); vC = acol;
        gl_PointSize = clamp(asize * (1.0 + rab * 0.5) * uScale / max(d, 1.0), 1.2, 48.0); }`,
      fragmentShader: `varying vec3 vC; varying float vA; uniform float uHDR; void main(){ vec2 d = gl_PointCoord - 0.5; float r = dot(d, d) * 4.0; float a = exp(-r * 5.0) * (1.0 - r); if (a <= 0.004) discard; gl_FragColor = vec4(vC * a * vA * uHDR, 1.0); }`,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
    const pts = new THREE.Points(g, mat); pts.frustumCulled = false; pts.renderOrder = 3; scene.add(pts); AC.glow = pts;
  }
  /* ---------- baggage trains and fuel trucks driving round the aprons ---------- */
  function acBuildVehicles(){
    const tugG = mergeColored([acG(acBox(1.7, 0.9, 2.6), 0xffc23d, 0, 0.75, 0), acG(acBox(1.5, 0.9, 1.1), 0x2a2d34, 0, 1.65, -0.5), acG(acBox(1.6, 0.08, 1.2), 0xffc23d, 0, 2.12, -0.5),
      ...[[-0.8, 0.9], [0.8, 0.9], [-0.8, -0.8], [0.8, -0.8]].map(([x, z]) => acG(acCyl(0.32, 0.32, 0.3, 10), 0x1a1a1e, x, 0.32, z, 0, 0, Math.PI / 2))]);
    const cartG = mergeColored([acG(acBox(1.6, 0.18, 2.4), 0x6a6e78, 0, 0.55, 0), acG(acBox(1.4, 0.55, 0.6), 0xff4fa3, -0.05, 0.92, 0.7), acG(acBox(1.2, 0.5, 0.7), 0x5ef2ff, 0.05, 0.9, -0.1), acG(acBox(1.3, 0.45, 0.6), 0x9dff6a, 0, 0.87, -0.8),
      acG(acBox(0.9, 0.4, 0.5), 0xffd166, 0.1, 1.38, 0.2), ...[[-0.75, 0.8], [0.75, 0.8], [-0.75, -0.8], [0.75, -0.8]].map(([x, z]) => acG(acCyl(0.22, 0.22, 0.2, 8), 0x1a1a1e, x, 0.22, z, 0, 0, Math.PI / 2))]);
    const truckG = mergeColored([acG(acBox(2.3, 1.9, 2.0), 0xf4f4f6, 0, 1.45, 3.0), acG(acBox(2.2, 0.8, 1.9), 0x1d2836, 0, 2.0, 3.1), acG(acBox(2.3, 0.5, 7.6), 0x3a3d48, 0, 0.75, 0.6),
      acG(acCyl(1.15, 1.15, 5.6, 16), 0xe8ebf0, 0, 2.1, -0.4, Math.PI / 2, 0, 0), acG(acCyl(1.17, 1.17, 0.8, 16), 0x0f8f8a, 0, 2.1, -0.4, Math.PI / 2, 0, 0), acG(acBox(2.5, 0.3, 0.3), 0xffc23d, 0, 0.9, -3.3),
      ...[[-1.05, 3.0], [1.05, 3.0], [-1.05, -1.2], [1.05, -1.2], [-1.05, -2.6], [1.05, -2.6]].map(([x, z]) => acG(acCyl(0.5, 0.5, 0.4, 12), 0x1a1a1e, x, 0.5, z, 0, 0, Math.PI / 2))]);
    const trains = [acRound([[637, 176], [637, 184], [667, 184], [667, 176]], 3.5, true), acRound([[637, 421], [637, 429], [667, 429], [667, 421]], 3.5, true)].map(p => acPath(p, true));
    const trucks = [acRound([[648, -262], [648, 132], [662, 132], [662, -262]], 6, true), acRound([[716, -215], [716, 245], [724, 245], [724, -215]], 4, true)].map(p => acPath(p, true));
    const tugIM = new THREE.InstancedMesh(tugG, acVC, trains.length), cartIM = new THREE.InstancedMesh(cartG, acVC, trains.length * 3), trIM = new THREE.InstancedMesh(truckG, acVC, trucks.length);
    for (const im of [tugIM, cartIM, trIM]){ im.castShadow = true; im.userData.dynamic = true; acGrp.add(im); }
    trains.forEach((P, i) => AC.vehicles.push({ P, s: i * 20, v: 0, top: 5, im: tugIM, i, carts: [0, 1, 2].map(k => i * 3 + k), gap: 3.1 }));
    trucks.forEach((P, i) => AC.vehicles.push({ P, s: i * 300, v: 0, top: 8, im: trIM, i, len: 4.5 }));
    AC.cartIM = cartIM;
  }
  const _acO = {}, _acO2 = {};
  function acVehiclesStep(dt){
    const f = game.state === 'play' ? focus() : null;
    for (const V of AC.vehicles){
      const p = V.P.at(V.s, _acO);
      // stop for you (or anything you drive) right in front
      let block = false; if (f){ const dx = f.x - p.x, dz = f.z - p.z, al = dx * Math.sin(p.h) + dz * Math.cos(p.h), ac = dx * Math.cos(p.h) - dz * Math.sin(p.h); block = al > 0 && al < 9 && Math.abs(ac) < 2.6 && (f.y || 0) < 4; }
      V.v += ((block ? 0 : V.top) - V.v) * Math.min(1, dt * (block ? 4 : 0.8)); V.s += V.v * dt;
      _acM.compose(_acV.set(p.x, 0.03, p.z), _acQ.setFromAxisAngle(UP, p.h), _acS.set(1, 1, 1)); V.im.setMatrixAt(V.i, _acM); V.im.instanceMatrix.needsUpdate = true;
      if (V.carts) V.carts.forEach((ci, k) => { const q = V.P.at(V.s - 2.8 - (k + 1) * V.gap, _acO2); _acM.compose(_acV.set(q.x, 0.03, q.z), _acQ.setFromAxisAngle(UP, q.h), _acS.set(1, 1, 1)); AC.cartIM.setMatrixAt(ci, _acM); });
    }
    AC.cartIM.instanceMatrix.needsUpdate = true;
  }
  /* ---------- AI airliners: land, roll out, taxi to the gate, wait, push back, backtrack the runway, take off, fly away ---------- */
  function acAiMake(k){
    const g = AC_GATES.find(G => G.ai === k), m = acMakeLiner(k, { gear: true, lights: true });
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.5 })); sh.rotation.x = -Math.PI / 2; scene.add(sh);
    const P = { k, m, sh, gate: g.z, ph: k ? 'away' : 'gate', t: k ? 8 : 20, x: AC_GATE_X, y: 0, z: g.z, h: -Math.PI / 2, p: 0, r: 0, v: 0, thr: 0.1, path: null, s: 0, rev: false, gearT: 0, snd: null, land: 0 };
    if (k){ m.visible = false; sh.visible = false; }
    AC.ai.push(P); acAiPose(P); return P;
  }
  function acAiPose(P){
    P.m.position.set(P.x, P.y, P.z); P.m.rotation.set(-P.p, P.h, -P.r);
    P.sh.visible = P.m.visible && P.y < 120; P.sh.position.set(P.x, 0.08, P.z); P.sh.rotation.z = P.h; P.sh.material.opacity = 0.5 * (1 - P.y / 120);
    acLinerLights(P.m, P.land, P.ph === 'roll' && acRevOn(P), P.ph === 'app' ? P.y > 72 : P.y > 11);
  }
  const acRwyFree = P => AC.rwy === null || AC.rwy === P;
  function acAiFollow(P, dt, top, endV){
    // move along the path, slowing to endV at the end; turn smoothly; stop for you if you stand in front
    const left = P.path.len - P.s, want = Math.min(top, Math.sqrt(Math.max(0, endV * endV + 2 * 1.2 * left)));
    let block = false; const f = game.state === 'play' ? focus() : null;
    if (f && (f.y || 0) < 8){ const fh = P.h, dx = f.x - P.x, dz = f.z - P.z, al = dx * Math.sin(fh) + dz * Math.cos(fh), ac = dx * Math.cos(fh) - dz * Math.sin(fh); block = (P.rev ? -al : al) > 0 && Math.abs(P.rev ? -al : al) < 34 && Math.abs(ac) < 13; }
    const tgt = block ? 0 : want; P.v += clamp(tgt - P.v, -4 * dt, 1.4 * dt); P.s = Math.min(P.path.len, P.s + P.v * dt);
    const o = P.path.at(P.s, _acO); P.x = o.x; P.z = o.z; const hh = o.h + (P.rev ? Math.PI : 0); P.h += wrapA(hh - P.h) * Math.min(1, dt * 3);
    return P.s >= P.path.len - 0.05;
  }
  function acAiStep(P, dt){
    if (P.held){ P.v = 0; P.thr = 0; acAiPose(P); return; }   // everyone is getting off (src/features/airliner)
    const N = (pts, r) => acPath(acRound(pts, r || 12), false);
    switch (P.ph){
      case 'away': P.t -= dt; if (P.t <= 0 && acRwyFree(P) && !AC.rr.swapped){ AC.rwy = P; Object.assign(P, { ph: 'app', x: 690, z: -3300, y: 172, h: 0, v: 76, p: 0.04, r: 0 }); P.m.visible = true; } break;
      case 'app': {   // a 3 degree glide down onto the runway, a little flare, touch down
        P.v += (68 - P.v) * dt * 0.3; P.z += P.v * dt; const TD = -300; P.y = Math.max(0, (TD - P.z) * 0.0524); P.thr = 0.35; P.land = 1;
        P.p += ((P.y < 9 ? 0.095 : 0.045) - P.p) * Math.min(1, dt * 1.3); P.x += (690 - P.x) * dt;
        if (P.z >= TD){ P.y = 0; P.ph = 'roll'; P.t = 0; } break; }
      case 'roll': P.t += dt; if (P.t > 0.7) P.p = Math.max(0, P.p - dt * 0.05); P.v = Math.max(9, P.v - 6.2 * dt); P.z += P.v * dt; P.thr = acRevOn(P) ? 0.85 : 0.2; P.land = P.t < 6 ? 1 : 0; acRevBlast(P, P.m, dt);
        if (P.v <= 9.01){ P.ph = 'vacate'; P.path = N([[690, P.z], [690, P.gate - 12], [664, P.gate], [AC_GATE_X, P.gate]], 14); P.s = 0; P.rev = false; } break;
      case 'vacate': P.thr = 0.18; if (P.x < 668 && AC.rwy === P) AC.rwy = null; if (acAiFollow(P, dt, 9, 0)){ P.ph = 'gate'; P.t = 28 + Math.random() * 22; P.v = 0; P.h = -Math.PI / 2; if (AC.rwy === P) AC.rwy = null; } break;
      case 'gate': P.thr = 0; P.t -= dt; if (P.t <= 0 && acRwyFree(P) && !AC.rr.swapped){ AC.rwy = P; P.ph = 'push'; P.path = N([[AC_GATE_X, P.gate], [664, P.gate + 2], [667, P.gate + 15]], 8); P.s = 0; P.rev = true; P.v = 0; } break;
      case 'push': P.thr = 0.12; if (acAiFollow(P, dt, 2.2, 0)){ P.ph = 'taxi'; P.rev = false; P.path = N([[667, P.gate + 15], [668, P.gate - 4], [690, P.gate - 30], [690, -360]], 16); P.s = 0; } break;
      case 'taxi': P.thr = 0.25; if (acAiFollow(P, dt, 13, 0)){ P.ph = 'pivot'; P.t = 0; } break;
      case 'pivot': P.thr = 0.3; P.h += wrapA(0 - P.h) > 0 ? Math.min(wrapA(0 - P.h), dt * 0.5) : Math.max(wrapA(0 - P.h), -dt * 0.5); if (Math.abs(wrapA(P.h)) < 0.01){ P.h = 0; P.ph = 'to'; P.v = 0; P.t = 0; } break;
      case 'to': {   // take-off roll: full power, rotate at 68 m/s, climb out to the south and turn east over the sea
        P.thr = 1; P.land = 1; let block = false; const f = game.state === 'play' ? focus() : null; if (f && (f.y || 0) < 6 && Math.abs(f.x - 690) < 16 && f.z > P.z && f.z - P.z < 90) block = true;
        P.v = block ? Math.max(0, P.v - 6 * dt) : P.v + 4.7 * dt; P.z += P.v * dt;
        if (P.v > 66){ P.p = Math.min(0.17, P.p + dt * 0.12); P.y += Math.sin(P.p) * P.v * dt * 0.8; }
        if (P.y > 4){ P.ph = 'climb'; P.t = 0; } break; }
      case 'climb': P.t += dt; P.thr = 0.85; P.land = P.y < 250 ? 1 : 0; P.v += (105 - P.v) * dt * 0.08;
        if (P.y > 40 && AC.rwy === P) AC.rwy = null;
        if (P.y > 140){ const dh = wrapA(Math.PI / 2 - P.h); P.h += clamp(dh, -0.06 * dt * 8, 0.06 * dt * 8) * 0.6; P.r += (clamp(dh * 0.8, -0.38, 0.38) - P.r) * dt; } else P.r *= 1 - dt;
        P.p += ((P.y > 600 ? 0.02 : 0.13) - P.p) * dt * 0.5; P.x += Math.sin(P.h) * Math.cos(P.p) * P.v * dt; P.z += Math.cos(P.h) * Math.cos(P.p) * P.v * dt; P.y += Math.sin(P.p) * P.v * dt;
        if (Math.hypot(P.x - 690, P.z) > 5200){ P.ph = 'away'; P.t = 20 + Math.random() * 30; P.m.visible = false; P.sh.visible = false; P.land = 0; P.r = P.p = 0; } break;
    }
    if (P.m.visible){ acAiPose(P); }
  }
  // clear the runway for a race: planes on it or coming in are sent away; planes at the gates wait
  function acAiClearRunway(){
    LG.liner.remove();   // your own airliner too
    for (const P of AC.ai) if (['app', 'roll', 'vacate', 'push', 'taxi', 'pivot', 'to', 'climb'].includes(P.ph)){
      if (P.ph === 'push' || P.ph === 'taxi' || P.ph === 'vacate'){ Object.assign(P, { ph: 'gate', t: 40, x: AC_GATE_X, z: P.gate, y: 0, h: -Math.PI / 2, v: 0, p: 0, r: 0 }); P.m.visible = true; acAiPose(P); }
      else { P.ph = 'away'; P.t = 30; P.m.visible = false; P.sh.visible = false; }
    }
    AC.rwy = null;
  }
  /* ---------- jet engine sound for the AI planes: a roar and a turbine whine, louder when they're close ---------- */
  const acNoise = () => { const A = game.actx, b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++){ const w = Math.random() * 2 - 1; l = l * 0.96 + w * 0.04; d[i] = w * 0.5 + l * 3; } return b; };
  function acJetSound(P){
    if (!game.actx) return null;
    const A = game.actx, src = A.createBufferSource(); src.buffer = AC.noiseBuf || (AC.noiseBuf = acNoise()); src.loop = true;
    const bp = A.createBiquadFilter(); bp.type = 'lowpass'; bp.frequency.value = 700; const ng = A.createGain(); ng.gain.value = 0.6;
    const wh = A.createOscillator(); wh.type = 'sawtooth'; wh.frequency.value = 2400; const wlp = A.createBiquadFilter(); wlp.type = 'bandpass'; wlp.frequency.value = 2600; wlp.Q.value = 6; const wg = A.createGain(); wg.gain.value = 0.05;
    const out = A.createGain(); out.gain.value = 0;
    src.connect(bp); bp.connect(ng); ng.connect(out); wh.connect(wlp); wlp.connect(wg); wg.connect(out); toBus(out, 0.15); src.start(); wh.start();
    return { out, bp, wh, wlp };
  }
  function acAiSound(P){
    if (!game.actx) return;
    const d = Math.hypot(P.x - camera.position.x, P.y - camera.position.y, P.z - camera.position.z), on = P.m.visible && game.state === 'play' && !game.muted && !game.inSpace && d < 2200;
    if (!P.snd){ if (!on) return; P.snd = acJetSound(P); if (!P.snd) return; }
    const t = game.actx.currentTime, k = on ? Math.pow(clamp(1 - d / 2200, 0, 1), 2.2) * (0.12 + P.thr * 0.6) * 0.5 : 0;
    P.snd.out.gain.setTargetAtTime(k, t, 0.3); P.snd.bp.frequency.setTargetAtTime(300 + P.thr * 900, t, 0.4); P.snd.wh.frequency.setTargetAtTime(1600 + P.thr * 1700, t, 0.6); P.snd.wlp.frequency.setTargetAtTime(1700 + P.thr * 1800, t, 0.6);
  }

  /* ---------- runway races: group R's drag race, moved onto the runway (lanes across it, start at the north end) ---------- */
  // The drag race reads the strip from DRAG (where the lanes are, the start lights, the finish arch). For a runway race
  // those few fields point at the runway for a while and go back when the race is cleared.
  const AC_RW = { at: (d, lat) => ({ x: 690 + lat, z: -400 + d, y: 0, h: 0, i: 0 }), S0: -1e9 };
  function acRwSwap(on, lanes){
    if (!DRAG) return;
    if (on && !AC.rr.swapped){ AC.rr.swapped = { at: DRAG.at, S0: DRAG.S0, lanes: DRAG.lanes, setArch: DRAG.setArch, lamps: DRAG.lamps };
      Object.assign(DRAG, { at: AC_RW.at, S0: AC_RW.S0, lanes, lamps: AC.race.lamps, setArch: d => { AC.race.arch.position.set(690, 0, -400 + d); AC.race.arch.visible = true; } }); }
    else if (!on && AC.rr.swapped){ Object.assign(DRAG, AC.rr.swapped); AC.rr.swapped = null; AC.race.arch.visible = false; }
  }
  wrap('dragClear', _clr => function(){ const D = RX.drag; if (D && D.acJet) D.acJet.visible = false; _clr.apply(this, arguments); if (!AC.rr.starting) acRwSwap(false); });
  wrap('dragBegin', _db => function(dist, n){ if (!AC.rr.swapped) AC.rr.wasRunway = false; return _db.apply(this, arguments); });
  // the jet as a drag-race rival: spools up, rolls, lifts off at 70 m/s and keeps climbing over the finish line
  wrap('rivalTick', _rt => function(r, dt, tt, dist){
      if (!r.acJet) return _rt.apply(this, arguments);
      if (tt < r.react) return; const a = r.v < 12 ? 5 : 7.2; r.v = Math.min(100, r.v + a * dt); r.prog += r.v * dt;
      if (r.fin === null && r.prog >= dist) r.fin = tt - (r.prog - dist) / Math.max(r.v, 1);
    });
  wrap('dragResults', _dr => function(){
      const D = RX.drag, rw = !!(D && AC.rr.swapped), jet = rw && D.rivals.some(r => r.acJet);
      let mine = null; if (jet){ const r = D.rivals.find(r => r.acJet); let tt = D.tg; const c = Object.assign({}, r); for (let i = 0; i < 4000 && c.fin === null; i++){ tt += 1 / 60; rivalTick(c, 1 / 60, tt, D.dist); } mine = D.fin !== null && D.fin < (c.fin === null ? 99 : c.fin); }
      const last = rw ? AC.rr.last : null; _dr.apply(this, arguments);
      if (!rw) return; AC.rr.wasRunway = true; AC.rr.last = last;
      $('drKick').textContent = jet ? 'Runway race · you vs a jet!' : 'Runway race · ' + (last ? last.dist : '') + ' m';
      ST.acRunwayRaces = (ST.acRunwayRaces || 0) + 1;
      if (jet && mine){ addCash(4000); addXP(120, 'Beat a jet'); ST.acJetWins = (ST.acJetWins || 0) + 1; $('drPlace').textContent = 'YOU BEAT THE JET!'; $('drCash').textContent += ' · +' + fmtR(4000) + ' jet bonus'; gameEvent('acJetWin', {}); }
      else if (jet) $('drPlace').textContent = 'THE JET WON!';
    });
  { const _ag = $('drAgain').onclick; $('drAgain').onclick = () => { if (AC.rr.wasRunway && AC.rr.last){ $('dragRes').hidden = true; resume(); acRunwayRace(AC.rr.last); } else _ag(); }; }
  // start a runway race. cfg: { dist, n, jet }
  function acRunwayRace(cfg){
    if (!DRAG || !game.player) return;
    if (game.mode !== 'free' || game.inPlane || game.inSpace || game.inRocket || game.inSurface) startMode('free');
    if (game.mission){ banner('', 'Finish the mission first (or press X)', 'var(--pink)'); return; }
    if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; }
    if (game.onFoot){ banner('', 'Get in a car first', 'var(--pink)'); return; }
    acAiClearRunway(); if (RX.drag) dragClear(); AC.rr.last = cfg;
    acRwSwap(true, cfg.jet ? [-14, 8] : [-4, -12, 4, 12]);
    AC.rr.starting = true; try { dragBegin(cfg.dist, cfg.jet ? 0 : cfg.n); } finally { AC.rr.starting = false; }
    const D = RX.drag; if (!D){ acRwSwap(false); return; }
    if (cfg.jet){
      const spec = CARS.find(c => c.id === 'rally') || CARS[0], car = newCar(makeCar(spec, 0xffffff, 'player'), spec); car.mesh.visible = false;
      const label = makeLabel('Mayil Air jet', '#5ef2ff', 6); label.userData.dy = 9; scene.add(label);
      const jet = AC.raceJet || (AC.raceJet = acMakeLiner(0, { gear: true, lights: true })); jet.visible = true; D.acJet = jet;
      D.rivals.push({ car, label, name: 'Mayil Air jet ✈', spec, P: statsFor({ spec, owned: false }), gk: 1, df: 0, lat: 8, prog: 0, v: 0, gear: 0, cutT: 0, bogT: 0, react: 0.9, shiftAt: 9, fin: null, acJet: true });
      banner('RACE THE JET!', 'Beat the plane to the 700 m line before it takes off!', 'var(--cyan)');
    } else banner('RUNWAY RACE · ' + cfg.dist + ' M', rxTouch() ? 'GAS on green · SHIFT at the glow' : `${keyName('gas')} on green · ${keyLabel(game.userKeys.gearup || 'KeyK')} to shift`, 'var(--gold)');
  }
  onHook('play', () => {
    const D = RX.drag; if (!D || !D.acJet) return;
    const r = D.rivals.find(r => r.acJet); if (!r) return; const J = D.acJet, lift = Math.max(0, r.prog - 470);
    r.car.mesh.visible = false; const y = Math.min(60, lift * lift * 0.0009 + lift * 0.05);
    J.position.set(698, y, -400 + r.prog); J.rotation.set(-(r.v > 66 ? Math.min(0.17, (r.v - 66) * 0.02) : 0), 0, 0);
    r.label.position.set(698, y + 12, -400 + r.prog);
    acLinerLights(J, 1, false, y > 9); D.acThr = r.prog > 0 ? 1 : 0.3;
    if (AC.jetSnd === undefined && game.actx) AC.jetSnd = acJetSound();
    if (AC.jetSnd){ const d = Math.hypot(J.position.x - camera.position.x, J.position.z - camera.position.z); AC.jetSnd.out.gain.setTargetAtTime(game.muted ? 0 : 0.6 * Math.pow(clamp(1 - d / 900, 0, 1), 1.6), game.actx.currentTime, 0.2); AC.jetSnd.bp.frequency.setTargetAtTime(1200, game.actx.currentTime, 0.5); AC.jetSnd.wh.frequency.setTargetAtTime(3300, game.actx.currentTime, 0.8); }
  });
  onHook('frame', () => { if (AC.jetSnd && !(RX.drag && RX.drag.acJet) && game.actx) AC.jetSnd.out.gain.setTargetAtTime(0, game.actx.currentTime, 0.4); });
  // the picker
  function acRacePick(from){
    AC.rpFrom = from;
    if (from === 'play'){ game.state = 'result'; $('touch').hidden = true; } else $('menu').hidden = true;
    const B = dragBest(); $('acRpBest').textContent = `Your best · 400 m: ${B.b400 ? dSec(B.b400) : 'none yet'} · 700 m: ${B.b700 ? dSec(B.b700) : 'none yet'} · jets beaten: ${ST.acJetWins || 0}`;
    $('acRacePick').hidden = false; setTimeout(() => { const b = $('acRacePick').querySelector('.btn.primary'); if (b) b.focus(); }, 30);
  }
  function acRacePickClose(go){
    $('acRacePick').hidden = true;
    if (go){ if (AC.rpFrom === 'play') resume(); else { if (game.mode !== 'free' || game.onFoot || game.inPlane) startMode('free'); resume(); } acRunwayRace(go); }
    else if (AC.rpFrom === 'play') resume(); else openMenu();
  }
  MARK_FINDERS.push((speed, f) => {
    if (RX.drag || game.onFoot || game.inPlane || Math.hypot(f.x - AC_RACE.x, f.z - AC_RACE.z) > 14) return null;
    if (game.heat > 0) return { label: 'Lose the police first', go: () => banner('', 'Lose the police first', 'var(--pink)') };
    return { label: 'Runway races', go: () => { game.player.vx = game.player.vz = 0; acRacePick('play'); } };
  });

  /* ---------- passenger flights: buy a ticket, sit back, look out of the window (or watch from outside) ---------- */
  const acFare = (A, B) => 120 + Math.round(Math.hypot(A.rx - B.rx, (A.rz0 + A.rz1) / 2 - (B.rz0 + B.rz1) / 2) / 120) * 10;
  const acDeskOf = A => AC.desks.find(d => d.A === A);
  const acTk = { desk: null, to: null, hire: false, from: 'play' };
  function acTicketOpen(desk){
    if (game.mission){ banner('', 'Finish the mission first (or press X)', 'var(--pink)'); return; }
    if (game.heat > 0){ banner('', 'Lose the police first', 'var(--pink)'); return; }
    acTk.desk = desk; acTk.to = null; game.state = 'result'; $('touch').hidden = true; for (const k in keys) keys[k] = false;
    $('acTkFrom').textContent = desk.A.name + ' · ticket desk';
    const list = $('acTkList'); list.textContent = '';
    for (const A of AIRPORTS){
      if (A === desk.A) continue;
      const b = document.createElement('button'); b.className = 'btn acDest'; const f = acFare(desk.A, A), secs = Math.round(25 + Math.hypot(A.rx - desk.A.rx, A.rz0 - desk.A.rz0) / 160);
      const I = ISLANDS.find(I => I.name === A.name);
      b.innerHTML = `<i style="background:${I ? I.hex : '#5ef2ff'}"></i><b></b><span>${fmtR(f)} · about ${secs} s</span>`; b.querySelector('b').textContent = A.name;
      b.onclick = () => { acTk.to = A; acTkRender(); }; b.dataset.name = A.name; list.append(b);
      if (!acTk.to) acTk.to = A;
    }
    acTkRender(); $('acTicket').hidden = false; setTimeout(() => $('acTkGo').focus(), 30);
  }
  function acTkRender(){
    document.querySelectorAll('#acTkList .acDest').forEach(b => b.classList.toggle('on', b.dataset.name === (acTk.to && acTk.to.name)));
    document.querySelectorAll('[data-acarr]').forEach(b => b.classList.toggle('primary', (b.dataset.acarr === 'car') === acTk.hire));
    const f = acTk.to ? acFare(acTk.desk.A, acTk.to) + (acTk.hire ? 250 : 0) : 0, can = game.infMoney || game.cash >= f;
    $('acTkNote').textContent = acTk.to ? `${acTk.desk.A.name} → ${acTk.to.name} · ${fmtR(f)}${acTk.hire ? ' with a hire car' : ''}` + (can ? '' : ' · not enough rupees!') : 'Pick a place to fly to';
    $('acTkGo').disabled = !acTk.to || !can; $('acTkGo').style.opacity = $('acTkGo').disabled ? 0.45 : 1;
  }
  document.querySelectorAll('[data-acarr]').forEach(b => b.onclick = () => { acTk.hire = b.dataset.acarr === 'car'; acTkRender(); });
  $('acTkBack').onclick = () => { $('acTicket').hidden = true; resume(); };
  $('acTkGo').onclick = () => { if ($('acTkGo').disabled || !acTk.desk || !acTk.to) return; $('acTicket').hidden = true; resume(); acPaxStart(acTk.desk.A, acTk.to, acTk.hire); };
  // the window seat: the cabin, the glass, the wing's moving parts, clouds and airport signs (./pax-window.ts)
  const PXW = paxWindow({ AC, acCanvas, acG, acCyl, acMesh, acVCs, acVC, acDotTex, acNight, acNoise, renderer, scene, camera, GFX_HIGH, toBus, blip, AIRPORTS, note: t => acPaxNote(t), gearDrag: acGear.drag });
  // the route: taxi onto the runway, take-off roll, a smooth curve through the sky (over the city when leaving Chennai), landing
  function acPaxRoute(F, T){
    const home = F === AIRPORTS[0], side = home ? 1 : -1, c = F.rz0 + 68;
    const taxi = acPath(acRound([[F.rx + side * 45, c], [F.rx, c], [F.rx, c + 26]], 14), false);
    const z0 = c + 26, lift = z0 + 445, pts = [];
    const V = (x, y, z) => pts.push(new THREE.Vector3(x, y, z));
    V(F.rx, 0, lift); V(F.rx, 22, lift + 380); V(F.rx, 85, lift + 1050);
    if (home){ V(420, 210, 760); V(60, 290, 170); }
    // land from whichever end faces where we come from (no long detours)
    const last = pts[pts.length - 1], dir = last.z < (T.rz0 + T.rz1) / 2 ? 1 : -1, td = dir > 0 ? T.rz0 + 160 : T.rz1 - 160, F2 = [T.rx, 220, td - dir * 2600];
    V((last.x + F2[0]) / 2, 380, (last.z + F2[2]) / 2); V(...F2); V(T.rx, 110, td - dir * 1700); V(T.rx, 44, td - dir * 800); V(T.rx, 0, td);
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); curve.arcLengthDivisions = 1200;
    return { taxi, z0, curve, L: curve.getLength(), td, dir };
  }
  // passenger flights and the airliner you fly yourself share these: never more than one of each airline
  function acLinerMesh(li){ li %= AC_LIVERIES.length; const M = AC.paxMeshes || (AC.paxMeshes = []); return M[li] || (M[li] = acMakeLiner(li, { gear: true, lights: true })); }
  function acPaxStart(F, T, hire){
    const fare = acFare(F, T) + (hire ? 250 : 0);
    if (!game.infMoney && game.cash < fare){ banner('', 'Not enough rupees', 'var(--pink)'); return; }
    addCash(-fare);
    if (!game.onFoot && game.player){ game.player.vx = game.player.vz = 0; if (!parked.includes(game.player)) parked.push(game.player); }
    game.ped.mesh.visible = false; game.onFoot = false; setWaypoint(null);
    LG.liner.remove();   // one of your own still standing somewhere goes back: it uses the same models
    const li = Math.floor(Math.random() * AC_LIVERIES.length), mesh = acLinerMesh(li);
    const R = acPaxRoute(F, T), o = R.taxi.at(0, {});
    const P = AC.pax = { acKind: 'pax', mesh, from: F, to: T, hire, R, ph: 'board', t: 0, s: 0, u: 0, x: o.x, y: 0, z: o.z, h: o.h, p: 0, r: 0, v: 0, thr: 0.15, crash: 0, out: false,
      view: 'window', no: AC_LIVERIES[li].code + ' ' + (100 + Math.floor(Math.random() * 899)), cp: new THREE.Vector3(), cl: new THREE.Vector3(), fadeT: 0, skip: false, land: 0 };
    mesh.visible = true; game.inPlane = P; document.body.classList.add('acPax');
    $('acPaxRoute').textContent = `${AC_LIVERIES[li].name} ${P.no} · ${F.name} → ${T.name}`;
    $('acPaxHud').hidden = false; $('acWin').hidden = false; acFade(1, 0); setTimeout(() => acFade(0, 0.8), 60);
    P.cp.set(P.x - 40, 14, P.z - 40); acPaxPose(P); PXW.start(P);
    blip(660, .12, 'triangle'); setTimeout(() => blip(880, .18, 'triangle'), 140);   // the cabin chime
  }
  function acFade(k, secs){ const el = $('acFade'); el.style.transition = `opacity ${secs || 0}s`; el.style.opacity = k; }
  function acPaxPose(P){ P.mesh.position.set(P.x, P.y, P.z); P.mesh.rotation.set(-P.p, P.h, -P.r); const G = P.mesh.userData.gear, up = P.ph === 'air' && (P.u < P.R.L * 0.5 ? P.y > 12 : P.y > 125);
    G.cabin = P.view === 'window'; acLinerLights(P.mesh, P.land, P.ph === 'land' && acRevOn(P), up);
    if (up !== P.wUp){ if (P.wUp !== undefined) acPaxNote(up ? 'Wheels up' : 'Wheels down'); P.wUp = up; } }
  const _acT = new THREE.Vector3();
  function acPaxStep(dt){
    const P = AC.pax; if (!P) return 0;
    P.t += dt;
    if (P.ph === 'board'){ P.thr = 0.2 + P.t * 0.05; if (P.t > 2.2){ P.ph = 'taxi'; P.t = 0; } }
    else if (P.ph === 'taxi'){ P.thr = 0.3; P.v += (Math.min(11, Math.sqrt(2 * 1.5 * (P.R.taxi.len - P.s)) + 2) - P.v) * Math.min(1, dt * 2); P.s += P.v * dt; const o = P.R.taxi.at(P.s, _acO); P.x = o.x; P.z = o.z; P.h += wrapA(o.h - P.h) * Math.min(1, dt * 4); if (P.s >= P.R.taxi.len){ P.ph = 'roll'; P.t = 0; P.h = 0; } }
    else if (P.ph === 'roll'){ P.thr = 1; P.land = 1; P.v += 5.5 * dt; P.z += P.v * dt; P.x = P.from.rx; if (P.v > 60) P.p = Math.min(0.12, P.p + dt * 0.12); game.shake = Math.max(game.shake, 0.05); if (P.z >= P.R.z0 + 445){ P.ph = 'air'; P.u = 0; P.t = 0; } }
    else if (P.ph === 'air'){
      const L = P.R.L, s = P.u, v = clamp(Math.min(70 + s * 0.07, 70 + (L - s) * 0.055), 66, 300); P.v += (v - P.v) * Math.min(1, dt * 1.5); P.u = Math.min(L, P.u + P.v * dt);
      const k = P.u / L, pt = P.R.curve.getPointAt(k, _acV), tg = P.R.curve.getTangentAt(k, _acT);
      const h0 = P.h; P.x = pt.x; P.y = Math.max(0, pt.y); P.z = pt.z; P.h = Math.atan2(tg.x, tg.z); P.p += (Math.asin(clamp(tg.y, -1, 1)) + (P.y < 12 && k > 0.5 ? 0.12 : 0.02) - P.p) * Math.min(1, dt * 2);
      const w = wrapA(P.h - h0) / Math.max(dt, 1e-3); P.r += (clamp(Math.atan(w * P.v / 9.81), -0.55, 0.55) - P.r) * Math.min(1, dt * 1.5);
      P.thr = k < 0.25 ? 0.9 : k > 0.75 ? 0.3 : 0.6; P.land = P.y < 300 ? 1 : 0;
      if (P.u >= L - 0.01){ P.ph = 'land'; P.t = 0; P.y = 0; P.h = P.R.dir > 0 ? 0 : Math.PI; P.r = 0; game.shake = Math.max(game.shake, 0.25); blip(120, .15, 'sawtooth'); }
    } else if (P.ph === 'land'){ if (P.t > 0.6) P.p = Math.max(0, P.p - dt * 0.05); P.r = 0; P.v = Math.max(7, P.v - 5.5 * dt); P.z += P.R.dir * P.v * dt; { const on = acRevOn(P); P.thr = on ? 0.85 : 0.2; if (on && !P.revSaid){ P.revSaid = true; acPaxNote('Reverse thrust!'); } acRevBlast(P, P.mesh, dt); } P.land = 1; if (P.v <= 7.01 && !P.fadeT){ P.fadeT = 1.4; acFade(1, 0.6); } }
    if (P.fadeT > 0){ P.fadeT -= dt; if (P.fadeT <= 0){ acPaxArrive(); return 0; } }
    P.mesh.updateMatrixWorld(); acPaxPose(P); PXW.step(P, dt);
    // the flight bar
    const prog = P.ph === 'board' ? 0 : P.ph === 'taxi' ? 0.04 * P.s / P.R.taxi.len : P.ph === 'roll' ? 0.04 + 0.04 * clamp((P.z - P.R.z0) / 445, 0, 1) : P.ph === 'air' ? 0.08 + 0.87 * P.u / P.R.L : 0.97;
    $('acPaxBar').style.width = (prog * 100).toFixed(1) + '%';
    const alt = Math.round(P.y), kmh = Math.round(P.v * (SET.mph ? 2.23694 : 3.6));
    const st = P.ph === 'board' ? 'Boarding · seat belts on!' : P.ph === 'taxi' ? 'Taxiing to the runway' : P.ph === 'roll' ? 'Take-off!' : P.ph === 'land' ? 'Landed · welcome to ' + P.to.name : P.u / P.R.L > 0.8 ? 'Coming in to land' : P.y > 200 ? 'Cruising' : 'Climbing';
    // a short note (shades up, window seat…) shows in place of the status for a moment
    if (P.noteT > 0) P.noteT -= dt; const txt = P.noteT > 0 ? P.note : `${st} · ${kmh} ${SET.mph ? 'mph' : 'km/h'} · ${alt} m`; if ($('acPaxSt').textContent !== txt) $('acPaxSt').textContent = txt;
    { const can = acPaxCan(P); if ($('acPaxTake').hidden === can){ $('acPaxTake').hidden = !can; if (can && !P.takeSaid){ P.takeSaid = true; acPaxNote(document.body.classList.contains('touch') ? 'Tap COCKPIT to fly it yourself' : keyName('use') + ' · Go to the cockpit'); P.noteT = 4; } } }
    setPrompt('');
    return Math.min(P.v, 40);
  }
  const _acQ2 = new THREE.Quaternion(), _acV1 = new THREE.Vector3(), _acV0 = new THREE.Vector3();
  function acPaxCam(dt){
    const P = AC.pax, M = P.mesh; M.updateMatrixWorld();
    if (P.view === 'window'){ PXW.cam(P, dt); return; }
    const fx = Math.sin(P.h), fz = Math.cos(P.h);
    // while the wheels move and when they touch the runway, the camera comes closer, down and to the side, so you can watch them
    const watch = M.userData.gear.moving || (P.ph === 'air' ? P.u > P.R.L * 0.5 && P.y < 48 : P.ph === 'land' && P.t < 3.6), gk = P.gk = (P.gk || 0) + ((watch ? 1 : 0) - (P.gk || 0)) * Math.min(1, dt * 1.1), back = 62 - 50 * gk - P.v / (2.5 + 5 * gk) * gk, side = 19 * gk, ahead = 20 - 18 * gk + P.v / 5 * gk;   // (the speed part: a fast plane would run out of the picture)
    _acT.set(P.x - fx * back + fz * side, P.y + 15 - 17 * gk, P.z - fz * back - fx * side); if (_acT.y < 2) _acT.y = 2;
    P.cp.lerp(_acT, 1 - Math.exp(-(2.5 + 5 * gk) * dt)); P.cl.lerp(_acV.set(P.x + fx * ahead, P.y + 4 + 0.6 * gk, P.z + fz * ahead), 1 - Math.exp(-5 * dt));
    camera.position.copy(P.cp); camera.lookAt(P.cl); camera.rotateZ(-P.r * 0.25); camPos.copy(P.cp);
  }
  function acPaxSkip(){ const P = AC.pax; if (!P || P.fadeT > 0) return; P.fadeT = 0.7; acFade(1, 0.5); }
  function acPaxView(){ const P = AC.pax; if (!P) return; P.view = P.view === 'window' ? 'chase' : 'window'; $('acWin').hidden = P.view !== 'window'; PXW.view(P.view === 'window'); P.cp.copy(camera.position); P.cl.set(P.x, P.y, P.z); acPaxNote(P.view === 'window' ? 'Window seat' : 'Outside view'); }
  function acPaxNote(t){ const P = AC.pax || (LG.liner.active ? LG.liner.pl : null); if (P){ P.note = t; P.noteT = AC.pax ? 2.2 : 3; } }
  // the flight is over, or you go to the cockpit: the cabin and the flight panel go away
  function acPaxClose(){ PXW.end(); AC.pax = null; document.body.classList.remove('acPax'); $('acPaxHud').hidden = true; $('acWin').hidden = true; }
  function acPaxArrive(){
    const P = AC.pax; if (!P) return;
    const T = P.to, d = acDeskOf(T), I = ISLANDS.find(I => I.name === T.name);
    acPaxClose(); game.inPlane = null; P.mesh.visible = false;
    const sx = d ? d.x : T.rx + 30, sz = d ? d.z - 3 : T.rz0 + 100;
    if (P.hire){
      const pool = CARS.filter(c => !c.plane && !c.monster && !c.bike && !c.swat && c.size && c.max && (c.price || 0) <= 70000 && (c.price || 0) >= 6000);
      const spec = pool[Math.floor(Math.random() * pool.length)] || CARS[0], c = newCar(makeCar(spec, COLORS[Math.floor(Math.random() * COLORS.length)], 'traffic'), spec);
      c.owned = false; game.player = c; game.onFoot = false; game.ped.mesh.visible = false; placePlayer(sx + 7, sz, Math.PI); game.nos = Math.min(game.nos, nosCap());
    } else {
      Object.assign(game.ped, { x: sx, z: sz, h: 0, y: 0, vy: 0, vx: 0, vz: 0 }); game.onFoot = true; game.ped.mesh.visible = true;
      camPos.set(sx, 3, sz - 7); camLook.set(sx, 1, sz); game.camH = 0;
    }
    acFade(0, 0.8);
    banner('WELCOME TO ' + T.name.toUpperCase(), P.hire ? 'Your hire car is ready · drive safe!' : (I ? 'Explore the island · the desk flies you back' : 'Welcome home to Chennai'), 'var(--cyan)');
    addXP(25, 'Flight'); ST.acFlights = (ST.acFlights || 0) + 1; gameEvent('acFlight', { to: T.name }); persist();
  }
  // C switches the view and Space skips during a flight (caught before the game's own keys)
  addEventListener('keydown', e => {
    if (!AC.pax || game.state !== 'play' || e.repeat || game.rebinding) return;
    const code = keyCode(e.code);
    if (code === 'KeyC'){ e.preventDefault(); e.stopImmediatePropagation(); acPaxView(); }
    else if (code === 'Space' || code === 'Enter'){ e.preventDefault(); e.stopImmediatePropagation(); acPaxSkip(); }
    else if (code === 'KeyB'){ e.preventDefault(); e.stopImmediatePropagation(); PXW.shadeToggle(); }
    else if (code === 'KeyF' || code === 'KeyE'){ e.preventDefault(); e.stopImmediatePropagation(); acPaxTake(); }
    else if (code === 'KeyR' || code === 'KeyV'){ e.stopImmediatePropagation(); }
  }, true);
  // high enough and not about to land: you may fly the plane yourself
  const acPaxCan = P => !!P && P.ph === 'air' && P.y > 90 && P.fadeT <= 0, acPaxTake = () => { if (acPaxCan(AC.pax)) LG.liner.take('pax', AC.pax); };
  $('acPaxTake').onclick = acPaxTake;
  $('acPaxSkip').onclick = () => acPaxSkip(); $('acPaxCam').onclick = () => acPaxView(); $('acPaxShade').onclick = () => PXW.shadeToggle();

  /* ---------- the helicopter you fly: easy keys, hover-hold, land on roofs and pads, gentle bumps, no crashes to death ---------- */
  ACTIONS.push(['heliDown', 'Helicopter down', 'KeyG']); ACT_DEF.heliDown = 'KeyG'; buildTR();
  function acSurf(x, z, y){
    // the highest thing under (x, z): ground, a roof, a pad, a mountain. water = open sea here
    let g = hasGround(x, z) ? groundAt(x, z, y === undefined ? 999 : y) : 0, water = !onLand(x, z), roof = null;
    const i = Math.floor((x + 480) / 80), j = Math.floor((z + 480) / 80);
    if (i >= 0 && j >= 0 && i < 12 && j < 12) for (const B of grid[i][j]) if (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1 && B.h > g){ g = B.h; roof = B; water = false; }
    for (const B of islandBoxes) if (x > B.x0 && x < B.x1 && z > B.z0 && z < B.z1 && B.h > g){ g = B.h; roof = B; water = false; }
    for (const c of skyCones){ const d = Math.hypot(x - c.x, z - c.z); if (d < c.R){ const hh = c.H * (1 - d / c.R) - 2; if (hh > g){ g = hh; water = false; } } }
    if (inHillBox(x, z)){ const hh = hillH(x, z); if (hh > g){ g = hh; water = false; } }
    if (water) g = 0.4;
    return { g, water, roof };
  }
  function acHeliMake(){
    const mesh = acMakeHeli('rescue');
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.6 })); sh.rotation.x = -Math.PI / 2; scene.add(sh);
    const ringTex = acCanvas(128, 128, g => { const r = g.createRadialGradient(64, 64, 30, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(0.6, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const rings = []; for (let k = 0; k < 5; k++){ const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, opacity: 0, color: 0xd8c8a8 })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({ m, t: 1 }); }
    const rope = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, -5, 0)]), new THREE.LineBasicMaterial({ color: 0xffd166 })); rope.visible = false; rope.frustumCulled = false; scene.add(rope);
    const H = AC.heli = { acKind: 'heli', mesh, sh, rings, ringT: 0, rope, x: 0, y: 0, z: 0, h: 0, vx: 0, vy: 0, vz: 0, yawV: 0, p: 0, r: 0, v: 0, thr: 0, crash: 0, out: true, rotorK: 0, landed: true, inside: false, pad: null, safe: null, bumpT: 0, resetT: 0, fleeT: 0, snd: null, surf: 0 };
    mesh.visible = false; sh.visible = false; return H;
  }
  function acHeliPlace(pad){
    const H = AC.heli || acHeliMake();
    Object.assign(H, { x: pad.x, z: pad.z, y: pad.y + 0.02, h: pad.h || 0, vx: 0, vy: 0, vz: 0, yawV: 0, p: 0, r: 0, v: 0, landed: true, pad, safe: { x: pad.x, y: pad.y + 30, z: pad.z } });
    H.mesh.visible = true; acHeliPose(H, 0); return H;
  }
  function acHeliPose(H, dt){
    const M = H.mesh, ud = M.userData; M.position.set(H.x, H.y, H.z); M.rotation.set(H.p, H.h, H.r);
    ud.rotor.rotation.y += H.rotorK * 34 * dt; ud.tail.rotation.x += H.rotorK * 60 * dt;
    ud.disc.material.opacity = clamp((H.rotorK - 0.4) * 0.5, 0, 0.28); ud.blades.visible = H.rotorK < 0.95 || (game.time * 30 % 1) < 0.5;
    ud.pilot.visible = H.inside && game.camMode !== 3;
    ud.beacon.visible = H.rotorK > 0.1 && (game.time * 1.2 % 1) < 0.4;
    const S = acSurf(H.x, H.z, H.y + 1), alt = H.y - S.g; H.surf = S.g; H.water = S.water;
    H.sh.visible = M.visible && alt < 120; H.sh.position.set(H.x, S.g + 0.08, H.z); H.sh.rotation.z = H.h; const k = clamp(1 - alt / 120, 0, 1); H.sh.material.opacity = 0.55 * k; H.sh.scale.setScalar(1 + alt * 0.02);
    return alt;
  }
  function acHeliEnter(pad){
    if (game.inPlane || game.inSpace || game.inRocket || game.inSurface) return;
    if (game.mode !== 'free'){ startMode('free'); }
    if (RX.drag) dragAbort('');
    const H = AC.heli && AC.heli.mesh.visible && pad && Math.hypot(AC.heli.x - pad.x, AC.heli.z - pad.z) < 25 ? AC.heli : acHeliPlace(pad || AC.pads[0]);
    if (!game.onFoot && game.player){ game.player.vx = game.player.vz = 0; if (!parked.includes(game.player)) parked.push(game.player); }
    game.inPlane = H; game.onFoot = false; game.ped.mesh.visible = false; H.inside = true; H.fleeT = 0; H.landed = H.y - acSurf(H.x, H.z, H.y + 1).g < 0.3;
    document.body.classList.add('flying', 'acHeli'); $('acHeliHud').hidden = false; acHeliKeys();
    banner('KURUVI K-2', isTouch ? '▲ up · ▼ down · GAS forward · ◀ ▶ turn · NOS boost' : `${keyLabel(game.userKeys.hand || 'Space')} up · ${keyLabel(game.userKeys.heliDown || 'KeyG')} down · W forward · A/D turn · Shift boost`, 'var(--cyan)'); game.bannerT = 4;
    blip(500, .15, 'triangle'); ST.acHeliFlights = (ST.acHeliFlights || 0) + 1;
  }
  function acHeliKeys(){
    const el = $('acHeliKeys'); if (!el) return; el.textContent = '';
    const parts = isTouch ? [['▲', 'up'], ['▼', 'down'], ['GAS', 'forward'], ['BRAKE', 'back'], ['◀ ▶', 'turn'], ['NOS', 'boost'], ['F', 'get out (landed)']]
      : [[keyLabel(game.userKeys.hand || 'Space') + ' / ↑', 'up'], [keyLabel(game.userKeys.heliDown || 'KeyG') + ' / ↓', 'down'], ['W / S', 'forward / back'], ['A / D', 'turn'], ['Shift', 'boost'], ['F', 'get out'], ['C', 'camera'], ['R', 'safe hover']];
    parts.forEach(([k, w], i) => { const b = document.createElement('kbd'); b.textContent = k; el.append(...(i ? [' · '] : []), b, ' ' + w); });
  }
  function acHeliOut(){
    const H = AC.heli; game.inPlane = null; H.inside = false; document.body.classList.remove('flying', 'acHeli'); $('acHeliHud').hidden = true; H.rope.visible = false;
    if (AC.res) acRescueEnd(false, 'You left the helicopter');
  }
  function acHeliExit(){
    const H = AC.heli; if (!H) return;
    if (!H.landed){ banner('', 'Land first to get out', 'var(--peach)'); return; }
    const pad = AC.pads.find(p => Math.hypot(p.x - H.x, p.z - H.z) < 11 && Math.abs(H.y - p.y) < 1.5), S = acSurf(H.x, H.z, H.y + 1);
    if (!pad && (S.roof || (H.y > 3 && !inHillBox(H.x, H.z)))){ banner('', 'Land on a helipad or the ground to get out', 'var(--peach)'); return; }
    acHeliOut(); H.vx = H.vz = H.vy = 0;
    if (pad && pad.street){ Object.assign(game.ped, { x: pad.street.x, z: pad.street.z, h: pad.street.h || 0, y: 0, vy: 0, vx: 0, vz: 0 }); banner('', 'You took the lift down to the street', 'var(--cyan)'); }
    else Object.assign(game.ped, { x: H.x + Math.cos(H.h) * 4.2, z: H.z - Math.sin(H.h) * 4.2, h: H.h, y: H.y, vy: 0, vx: 0, vz: 0 });
    game.onFoot = true; game.ped.mesh.visible = true; collideWorld(game.ped, 0.6); game.ped.y = game.ped.gy || game.ped.y;
    camPos.set(game.ped.x - Math.sin(game.ped.h) * 7, game.ped.y + 4, game.ped.z - Math.cos(game.ped.h) * 7); blip(300, .08, 'triangle');
  }
  function acHeliReset(){
    const H = AC.heli; if (!H || H.landed) return; const s = H.safe || { x: H.x, y: H.surf + 30, z: H.z };
    Object.assign(H, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, p: 0, r: 0 }); banner('', 'Back to a safe hover', 'var(--cyan)');
  }
  function acBump(H, k, msg){
    if (H.bumpT > 0) return; H.bumpT = 0.6; game.shake = Math.max(game.shake, 0.3 + k * 0.4);
    emitSparks(H.x, H.y + 2, H.z, 10); blip(110, .18, 'sawtooth'); try { LG.HFX.sfx(k > 0.6 ? 'crash_big' : 'crash_small', 0.5, 0.4); } catch (e){}
    if (k > 0.6){ H.resetT = 1.3; banner('BUMP!', msg || 'Ouch! Back to a safe hover…', 'var(--pink)'); game.bannerT = 2; acFade(0.85, 0.6); }
    else banner('', msg || 'Bump! Careful', 'var(--peach)');
  }
  function acHeliStep(dt){
    const H = AC.heli; if (!H) return 0;
    H.bumpT -= dt;
    if (H.resetT > 0){ H.resetT -= dt; H.vx *= 0.9; H.vz *= 0.9; H.vy = 0; if (H.resetT <= 0){ const s = H.safe || { x: H.x, y: H.surf + 30, z: H.z }; Object.assign(H, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, p: 0, r: 0, landed: false }); acFade(0, 0.6); } acHeliPose(H, dt); return 0; }
    let pu = 0, pd = 0; if (PAD.on && navigator.getGamepads){ const g = [...navigator.getGamepads()].find(p => p && p.connected); if (g){ const ay = g.axes[1] || 0; if (ay < -0.5) pu = 1; if (ay > 0.5) pd = 1; } }
    const fwd = (raw.KeyW || (keys.gas && !raw.ArrowUp) ? 1 : 0) - (raw.KeyS || (keys.brake && !raw.ArrowDown) ? 1 : 0);
    const turn = clamp((keys.left ? 1 : 0) - (keys.right ? 1 : 0) + (game.padSteer || 0), -1, 1), up = raw.ArrowUp || keys.up || keys.hand || pu, dn = raw.ArrowDown || keys.down || raw.KeyG || pd, boost = !!keys.nos;
    H.rotorK = Math.min(1, H.rotorK + dt / 2.4);
    if (H.landed){
      H.vx *= Math.exp(-6 * dt); H.vz *= Math.exp(-6 * dt); H.vy = 0; H.yawV *= Math.exp(-6 * dt);
      if (up && H.rotorK > 0.8){ H.landed = false; H.vy = 2; }
      else if (up && game.bannerT <= 0) banner('', 'Rotor spinning up…', 'var(--cyan)');
    }
    if (!H.landed){
      H.yawV += (turn * 1.5 - H.yawV) * Math.min(1, dt * 4); H.h += H.yawV * dt;
      const sh = Math.sin(H.h), ch = Math.cos(H.h); let vf = H.vx * sh + H.vz * ch, vs = H.vx * ch - H.vz * sh;
      const tf = fwd > 0 ? (boost ? 64 : 40) : fwd < 0 ? -12 : 0;
      vf += (tf - vf) * (1 - Math.exp(-(fwd ? 0.8 : 1.3) * dt)); vs *= Math.exp(-2.2 * dt);
      H.vx = sh * vf + ch * vs; H.vz = ch * vf - sh * vs;
      const tvy = up ? (boost ? 15 : 9) : dn ? -9 : 0; H.vy += (tvy - H.vy) * (1 - Math.exp(-2.5 * dt));
      H.p += (clamp(vf / 64, -0.25, 1) * 0.24 + (tf - vf) / 64 * 0.12 - H.p) * Math.min(1, dt * 3);
      H.r += (clamp(-H.yawV * Math.max(vf, 6) * 0.012, -0.4, 0.4) - H.r) * Math.min(1, dt * 3);
      const ox = H.x, oz = H.z; H.x += H.vx * dt; H.z += H.vz * dt; H.y += H.vy * dt + Math.sin(game.time * 1.7) * 0.01;
      if (H.y > 650){ H.y = 650; H.vy = Math.min(0, H.vy); if (game.bannerT <= 0) banner('', 'The air is too thin up here', 'var(--peach)'); }
      if (pastEdge(H.x, H.z, 500)){ H.x = ox; H.z = oz; H.vx *= -0.5; H.vz *= -0.5; if (game.bannerT <= 0) banner('', 'Edge of the world · turning back'); }
      // walls: the body and the rotor tip in front of you
      const sp = Math.hypot(H.vx, H.vz), ax = sp > 0.5 ? H.vx / sp * 5 : 0, az = sp > 0.5 ? H.vz / sp * 5 : 0;
      const S1 = acSurf(H.x + ax, H.z + az, H.y + 3), S0 = acSurf(H.x, H.z, H.y + 3);
      const wall = (S0.g > H.y + 0.6 && acSurf(ox, oz, H.y + 3).g < H.y - 0.2) || S1.g > H.y + 2.6 || inBuilding(H.x + ax, H.z + az, H.y + 2.5);
      if (wall){ H.x = ox - ax * 0.05; H.z = oz - az * 0.05; acBump(H, clamp(sp / 30, 0, 1), sp > 18 ? 'Ouch! Back to a safe hover…' : 'Bump! Watch the walls'); H.vx *= -0.35; H.vz *= -0.35; }
      // touching down
      const S = acSurf(H.x, H.z, H.y + 1);
      if (H.y <= S.g){
        if (S.water){ H.y = S.g + 0.6; H.vy = 3.5; H.vx *= 0.6; H.vz *= 0.6; acSplash(H); if (game.bannerT <= 0) banner('SPLASH!', 'Keep the skids out of the water!', 'var(--cyan)'); }
        else if (H.vy < -8.5 || sp > 16){ H.y = S.g + 0.5; H.vy = 4; acBump(H, clamp((-H.vy + sp) / 20, 0.3, 1), 'Hard landing!'); }
        else { H.y = S.g; H.vy = 0; H.landed = true; H.p = 0; H.r = 0; blip(180, .1, 'triangle'); acHeliLanded(H, S); }
      }
      if (H.y - S.g > 12 && H.bumpT < -2) H.safe = { x: H.x, y: H.y, z: H.z };
    }
    const alt = acHeliPose(H, dt); H.v = Math.hypot(H.vx, H.vz); H.thr = H.landed ? 0.1 : clamp(0.45 + H.vy / 30 + H.v / 200, 0, 1);
    // rotor wash: rings of dust (or spray over water) spreading out under you
    H.ringT -= dt; if (alt < 16 && H.rotorK > 0.5 && H.ringT <= 0){ H.ringT = 0.16; const R = H.rings.find(r => r.t >= 1); if (R){ R.t = 0; R.m.visible = true; R.m.position.set(H.x, H.surf + 0.15, H.z); R.m.material.color.setHex(H.water ? 0xeaf6ff : H.surf > 2 ? 0xd8d4dc : 0xd8c8a8); R.k = 1 - alt / 16; } }
    for (const R of H.rings) if (R.t < 1){ R.t += dt * 1.1; R.m.scale.setScalar(3 + R.t * 18); R.m.material.opacity = (1 - R.t) * 0.5 * R.k; if (R.t >= 1) R.m.visible = false; }
    // the police can't follow you up here: stay high for a while to lose them (no bounty); they can't arrest you in the air
    if (game.heat > 0 && !H.landed){ game.bustT = 0; if (alt > 25){ H.fleeT += dt; if (H.fleeT > 25){ H.fleeT = 0; setHeat(0); banner('LOST THEM', 'Flying away earns no bounty', 'var(--cyan)'); } else if (game.bannerT <= 0) banner('', `Stay up high to lose the police · ${Math.ceil(25 - H.fleeT)} s`); } }
    if (AC.res) acRescueStep(H, dt, alt); acSightStep(H);
    const near = H.landed && AC.pads.find(p => Math.hypot(p.x - H.x, p.z - H.z) < 11 && Math.abs(H.y - p.y) < 1.5);
    setPrompt(H.landed ? (near || H.y < 3 ? keyName('use') + ' · Get out' + (near && near.kind === 'hospital' && !AC.res ? ' · or take off for a rescue!' : '') : 'Landed on a roof · take off again') : AC.res ? '' : alt < 6 ? 'Hover low · land gently' : '');
    return Math.min(H.v, 30);
  }
  function acHeliLanded(H, S){
    const pad = AC.pads.find(p => Math.hypot(p.x - H.x, p.z - H.z) < 11 && Math.abs(H.y - p.y) < 1.5);
    if (pad && !AC.res && game.bannerT <= 0) banner('', pad.name, 'var(--cyan)');
    if (S.roof && !pad && !islandBoxes.includes(S.roof) && !(AC.roofs || (AC.roofs = new Set())).has(S.roof)){ AC.roofs.add(S.roof); addXP(15, 'Rooftop landing'); banner('ROOFTOP LANDING', '+15 XP', 'var(--gold)'); ST.acRoofs = (ST.acRoofs || 0) + 1; }
  }
  function acSplash(H){ for (let k = 0; k < 3; k++){ const R = H.rings.find(r => r.t >= 1); if (R){ R.t = k * 0.15; R.m.visible = true; R.m.position.set(H.x, 0.3, H.z); R.m.material.color.setHex(0xffffff); R.k = 1; } } blip(240, .2, 'sine'); }
  const _acHQ = new THREE.Quaternion();
  function acHeliCam(dt){
    const H = AC.heli, M = H.mesh, ud = M.userData, pov = game.camMode === 3;
    ud.glass.visible = ud.tail.visible = ud.decal.visible = !pov; ud.inner.visible = pov;
    if (pov){ M.updateMatrixWorld(); M.getWorldQuaternion(camera.quaternion); camera.quaternion.multiply(_acQ2.setFromAxisAngle(UP, Math.PI)); camera.rotateX(-0.12); camera.position.set(0.46, 1.98, 0.86).applyMatrix4(M.matrixWorld); camPos.copy(camera.position);
      if ((H.scrT = (H.scrT || 0) - dt) <= 0){ H.scrT = 0.1; const kmh = Math.round(H.v * 3.6), alt = Math.max(0, Math.round(H.y - (H.surf || 0)));
        LG.drawGauge(ud.scr[0], 'ENGINE', [['ROTOR', Math.round(H.rotorK * 100) + '%', H.rotorK], ['CLIMB', H.vy.toFixed(1) + ' m/s', 0.5 + H.vy / 24], ['LEAN', Math.round(Math.abs(H.p) * 57) + '°', Math.abs(H.p) * 2]], '#ffb040');
        LG.drawGauge(ud.scr[1], 'FLIGHT', [['SPEED', kmh + ' km/h', kmh / 260], ['HEIGHT', alt + ' m', alt / 300], ['HEADING', String(Math.round(((H.h * 57.3) % 360 + 360) % 360)) + '°']], '#46f0a0'); LG.drawRadar(ud.scr[2], H); }
      return; }
    const cfg = [[17, 6], [26, 9.5], [34, 24]][Math.min(2, game.camMode)] || [17, 6], fx = Math.sin(H.h), fz = Math.cos(H.h);
    _acT.set(H.x - fx * cfg[0], H.y + cfg[1], H.z - fz * cfg[0]);
    const g = acSurf(_acT.x, _acT.z, _acT.y).g + 1.5; if (_acT.y < g) _acT.y = g;
    if (camPos.distanceTo(_acT) > 120) camPos.copy(_acT); else camPos.lerp(_acT, 1 - Math.exp(-4 * dt));
    camLook.lerp(_acV.set(H.x + fx * 6, H.y + 2.2, H.z + fz * 6), Math.min(1, (1 - Math.exp(-6 * dt))));
    camera.position.copy(camPos); if (game.shake > 0){ camera.position.x += wobble(game.time * 23) * game.shake; camera.position.y += wobble(game.time * 19 + 7) * game.shake; game.shake = Math.max(0, game.shake - dt * 2); }
    camera.lookAt(camLook); camera.rotateZ(H.r * 0.2);
  }
  // rotor sound: chopped low noise (the blades), a turbine whine, louder when you're in it or close by
  function acHeliSound(H){
    if (!game.actx || !H) return;
    const d = H.inside ? 6 : Math.hypot(H.x - camera.position.x, H.y - camera.position.y, H.z - camera.position.z), on = H.mesh.visible && game.state === 'play' && !game.muted && H.rotorK > 0.02 && d < 700;
    if (!H.snd){ if (!on) return; const A = game.actx, src = A.createBufferSource(); src.buffer = AC.noiseBuf || (AC.noiseBuf = acNoise()); src.loop = true;
      const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380; lp.Q.value = 1.2; const am = A.createGain(); am.gain.value = 0.5;
      const lfo = A.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 1; const lg = A.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain);
      // blade slap: every blade that comes round hits the air with a sharp thump (the slow wave is squeezed into short pulses)
      const sq = A.createWaveShaper(), cv = new Float32Array(257); for (let i = 0; i < 257; i++) cv[i] = Math.pow(i / 256, 7); sq.curve = cv; const sl = A.createGain(); sl.gain.value = 0; lfo.connect(sq); sq.connect(sl.gain);
      const bo = A.createOscillator(); bo.type = 'triangle'; bo.frequency.value = 62; const slapF = A.createBiquadFilter(); slapF.type = 'lowpass'; slapF.frequency.value = 900; src.connect(slapF); slapF.connect(sl); bo.connect(sl); const slG = A.createGain(); slG.gain.value = 0.5; sl.connect(slG); bo.start();
      const wh = A.createOscillator(); wh.type = 'triangle'; wh.frequency.value = 900; const wg = A.createGain(); wg.gain.value = 0.03;
      const out = A.createGain(); out.gain.value = 0; src.connect(lp); lp.connect(am); am.connect(out); wh.connect(wg); wg.connect(out); slG.connect(out); toBus(out, 0.1); src.start(); lfo.start(); wh.start();
      H.snd = { out, lfo, wh, lp, slG }; }
    const t = game.actx.currentTime, k = on ? Math.pow(clamp(1 - d / 700, 0, 1), 1.5) * H.rotorK * (0.55 + H.thr * 0.35) : 0;
    H.snd.out.gain.setTargetAtTime(k * (H.inside ? 0.85 : 1), t, 0.2); H.snd.lfo.frequency.setTargetAtTime(4 + H.rotorK * 13 + H.thr * 3, t, 0.3); H.snd.wh.frequency.setTargetAtTime(500 + H.rotorK * 700 + H.thr * 250, t, 0.4); H.snd.lp.frequency.setTargetAtTime(260 + H.thr * 260, t, 0.3);
    // the slap is loudest when the blades work hard: climbing, or banking and going fast
    H.snd.slG.gain.setTargetAtTime((0.25 + H.thr * 0.35 + Math.min(0.5, Math.abs(H.r || 0)) + Math.min(0.3, (H.v || 0) / 250)) * (H.inside && game.camMode === 3 ? 0.6 : 1), t, 0.25);
  }
  onHook('frame', (realDt, dt) => {
    const H = AC.heli; if (!H) return;
    if (!H.inside && H.rotorK > 0){ H.rotorK = Math.max(0, H.rotorK - dt / 6); acHeliPose(H, dt); }
    acHeliSound(H);
  });
  // press F at a pad (in a car, or on foot)
  const acPadNear = (f, r) => AC.pads.find(p => p.street ? Math.hypot(p.street.x - f.x, p.street.z - f.z) < (r || 13) - 2 : Math.hypot(p.x - f.x, p.z - f.z) < (r || 13) && Math.abs((f.y || 0) - p.y) < 3);
  MARK_FINDERS.push((speed, f) => {
    if (RX.drag || game.inPlane) return null; const p = acPadNear(f); if (!p) return null;
    return { label: p.kind === 'hospital' ? 'Rescue helicopter · save people!' : p.street ? 'Take the lift up to the helicopter' : 'Fly the helicopter', go: () => { game.player.vx = game.player.vz = 0; acHeliEnter(p); if (p.kind === 'hospital') acRescueStart(); } };
  });
  MARK_FINDERS.push((speed, f) => {
    if (RX.drag || game.inPlane) return null; const d = AC.desks.find(d => Math.hypot(d.x - f.x, d.z - f.z) < 9); if (!d || !d.A) return null;
    return { label: 'Buy a plane ticket ✈', go: () => { game.player.vx = game.player.vz = 0; acTicketOpen(d); } };
  });
  // on foot: the same spots, plus walking up to the parked helicopter
  function acFootSpot(){
    if (!game.onFoot || game.mode !== 'free' || game.inPlane) return null;
    const d = AC.desks.find(d => Math.hypot(d.x - game.ped.x, d.z - game.ped.z) < 7); if (d && d.A) return { label: 'F · Buy a plane ticket ✈', go: () => acTicketOpen(d) };
    const H = AC.heli; if (H && H.mesh.visible && !H.inside && Math.hypot(H.x - game.ped.x, H.z - game.ped.z) < 7 && Math.abs(H.y - game.ped.y) < 3) return { label: 'F · Fly the helicopter', go: () => acHeliEnter(H.pad && Math.hypot(H.pad.x - H.x, H.pad.z - H.z) < 3 ? H.pad : { x: H.x, z: H.z, y: H.y, h: H.h, name: 'here' }) };
    const p = acPadNear(game.ped, 11); if (p) return { label: p.kind === 'hospital' ? 'F · Rescue helicopter · save people!' : 'F · Fly the helicopter', go: () => { acHeliEnter(p); if (p.kind === 'hospital') acRescueStart(); } };
    return null;
  }
  wrap('updatePed', _upd => function(dt){ _upd.apply(this, arguments); const s = acFootSpot(); if (s) setPrompt(s.label); });
  wrap('useAction', _ua => function(){ if (game.state === 'play' && game.mode === 'free' && game.onFoot && !game.inPlane){ const s = acFootSpot(); if (s){ s.go(); return; } } return _ua.apply(this, arguments); });
  wrap('updatePlane', _up => function(dt){ const P = game.inPlane; if (P && P.acKind === 'pax') return acPaxStep(dt); if (P && P.acKind === 'heli') return acHeliStep(dt); return _up.apply(this, arguments); });
  wrap('planeCam', _pc => function(dt){ const P = game.inPlane; if (P && P.acKind === 'pax') return acPaxCam(dt); if (P && P.acKind === 'heli') return acHeliCam(dt); return _pc.apply(this, arguments); });
  wrap('exitPlane', _ep => function(){ const P = game.inPlane; if (P && P.acKind === 'pax') return acPaxTake(); if (P && P.acKind === 'heli') return acHeliExit(); return _ep.apply(this, arguments); });
  wrap('resetCar', _rc => function(){ const P = game.inPlane; if (P && P.acKind === 'pax') return; if (P && P.acKind === 'heli') return acHeliReset(); return _rc.apply(this, arguments); });

  /* ---------- rescue missions: people waving on roofs, in flooded streets and on the beach. Fly them to the hospital ---------- */
  const AC_SHIRTS = [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff6a, 0xff8a3a, 0xb48cff];
  function acStrandedCar(x, z){
    const L = [acG(acBox(2.0, 0.7, 4.2), 0x3f7bff, 0, 0.6, 0), acG(acBox(1.7, 0.6, 2.2), 0x2c58c0, 0, 1.25, -0.2), acG(acBox(1.6, 0.45, 2.0), 0x1d2836, 0, 1.2, -0.2, 0, 0, 0, 1.08, 1, 1)];
    const m = acMesh(L, acVC, true); m.position.set(x, 0, z); m.rotation.y = Math.random() * 6; scene.add(m);
    const w = new THREE.Mesh(new THREE.CircleGeometry(11, 28), new THREE.MeshPhongMaterial({ color: 0x4a7a8a, transparent: true, opacity: 0.75, shininess: 80 })); w.rotation.x = -Math.PI / 2; w.position.set(x, 0.32, z); scene.add(w);
    return [m, w];
  }
  function acRescueStart(){
    if (AC.res) return;
    const hp = AC.hosp; if (!hp){ banner('', 'No hospital helipad', 'var(--pink)'); return; }
    const people = [], pick = a => a[Math.floor(Math.random() * a.length)];
    // a roof (not too tall, not too far), a flooded street (someone on a stuck car's roof), the beach
    const roofs = buildings.filter(b => b.x1 - b.x0 >= 16 && b.z1 - b.z0 >= 16 && b.h > 8 && b.h < 70 && !AC.pads.some(p => p.roof === b) && Math.hypot((b.x0 + b.x1) / 2 - hp.x, (b.z0 + b.z1) / 2 - hp.z) > 160 && Math.hypot((b.x0 + b.x1) / 2 - hp.x, (b.z0 + b.z1) / 2 - hp.z) < 750);
    const b = pick(roofs); if (b) people.push({ kind: 'roof', x: (b.x0 + b.x1) / 2 + (Math.random() - 0.5) * 6, z: (b.z0 + b.z1) / 2 + (Math.random() - 0.5) * 6, y: b.h, where: 'on a roof' });
    const F = pick(FLOOD_SPOTS); people.push({ kind: 'flood', x: F.x, z: F.z, y: 1.62, where: 'in a flooded street', extra: acStrandedCar(F.x, F.z) });
    const bz = (Math.random() < 0.5 ? -1 : 1) * (80 + Math.random() * 330); people.push({ kind: 'beach', x: 512 + Math.random() * 40, z: bz, y: 0, where: 'stuck on the beach' });
    for (const P of people){
      P.mesh = makePerson(pick(AC_SHIRTS)); P.mesh.position.set(P.x, P.y, P.z); scene.add(P.mesh);
      P.beacon = makeBeacon(0xff4fa3); P.beacon.position.set(P.x, P.y, P.z);
      P.lab = makeLabel('HELP!', '#ff4fa3', 6); P.lab.position.set(P.x, P.y + 4, P.z); scene.add(P.lab);
      P.st = 'wait'; P.w = 0; P.ph = Math.random() * 6;
    }
    AC.res = { t: 180, people, aboard: 0, saved: 0, pay: 0 };
    $('acResHud').hidden = false; banner('RESCUE MISSION', 'People need help! Hover low over them to winch them up, then land at the hospital', 'var(--pink)'); game.bannerT = 5;
    gameEvent('acRescueStart', {});
  }
  function acRescueStep(H, dt, alt){
    const R = AC.res; R.t -= dt;
    const hp = AC.hosp; let nearest = null, nd = 1e9;
    for (const P of R.people){
      if (P.st === 'saved' || P.st === 'aboard') continue;
      const d = Math.hypot(H.x - P.x, H.z - P.z), dy = H.y - P.y, sp = Math.hypot(H.vx, H.vz);
      if (d < nd){ nd = d; nearest = P; }
      P.mesh.rotation.y = Math.atan2(H.x - P.x, H.z - P.z); animPerson(P.mesh, game.time * 6 + P.ph, 0, true);
      const winch = (d < 8 && dy > 1.5 && dy < 17 && sp < 7) || (H.landed && d < 13 && Math.abs(dy) < 2);
      P.w = clamp(P.w + (winch ? dt : -dt * 2), 0, 1.6);
      const k = P.w / 1.6; P.mesh.position.set(lerp(P.x, H.x, k * 0.6), P.y + Math.max(0, dy - 1.2) * k, lerp(P.z, H.z, k * 0.6));
      if (winch && !H.landed){ H.rope.visible = true; const a = H.rope.geometry.attributes.position; a.setXYZ(0, H.x, H.y + 0.3, H.z); a.setXYZ(1, P.mesh.position.x, P.mesh.position.y + 1.7, P.mesh.position.z); a.needsUpdate = true; }
      if (P.w >= 1.6){ P.st = 'aboard'; R.aboard++; R.t += 15; P.mesh.visible = false; P.beacon.visible = false; P.lab.visible = false; H.rope.visible = false;
        banner('ON BOARD!', `${R.aboard} aboard · +15 s · ${R.people.filter(q => q.st === 'wait').length ? 'get the next one, or' : 'now'} fly to the hospital`, 'var(--cyan)'); blip(880, .12, 'triangle'); setTimeout(() => blip(1320, .16, 'triangle'), 110); }
    }
    if (!R.people.some(P => P.st === 'wait' && P.w > 0)) H.rope.visible = false;
    for (const P of R.people) if (P.st === 'wait'){ P.lab.position.y = P.y + 3.6 + Math.sin(game.time * 4 + P.ph) * 0.3; P.beacon.userData.ring.rotation.z += dt; }
    // dropping off at the hospital roof
    if (R.aboard > 0 && H.landed && Math.hypot(H.x - hp.x, H.z - hp.z) < 11 && Math.abs(H.y - hp.y) < 1.5){
      const n = R.aboard; R.saved += n; R.aboard = 0; for (const P of R.people) if (P.st === 'aboard') P.st = 'saved';
      R.pay += n * 1500; addCash(n * 1500); try { LG.HFX.sfx('cheer', 0.4, 2); } catch (e){}
      if (R.saved >= R.people.length){ const bonus = Math.round(Math.max(0, R.t) * 20); addCash(bonus); acRescueEnd(true, `Everyone is safe! +${fmtR(R.pay + bonus)} (${fmtR(bonus)} time bonus)`); return; }
      banner(n > 1 ? n + ' SAVED!' : 'SAVED!', `+${fmtR(n * 1500)} · ${R.people.length - R.saved} still waiting`, 'var(--gold)');
    }
    if (R.t <= 0){ acRescueEnd(false, R.saved ? `Out of time · you saved ${R.saved} (${fmtR(R.pay)})` : 'Out of time'); return; }
    const m = Math.floor(R.t / 60), s = Math.floor(R.t % 60), dHosp = Math.round(Math.hypot(H.x - hp.x, H.z - hp.z));
    const goal = R.aboard && (!nearest || dHosp < nd * 1.4) ? `Fly to the hospital ✚ ${dHosp} m` : nearest ? `Nearest: someone ${nearest.where} · ${Math.round(nd)} m` : `Fly to the hospital ✚ ${dHosp} m`;
    const txt = `RESCUE · ${m}:${String(s).padStart(2, '0')} · aboard ${R.aboard} · saved ${R.saved}/${R.people.length} · ${goal}`;
    if ($('acResTxt').textContent !== txt) $('acResTxt').textContent = txt;
    $('acResHud').classList.toggle('low', R.t < 30);
    AC.resGoal = R.aboard && (!nearest || dHosp < nd * 1.4) ? hp : nearest;
  }
  function acRescueEnd(won, msg){
    const R = AC.res; if (!R) return; AC.res = null;
    for (const P of R.people){ freeObj(P.mesh, P.lab); if (P.beacon.parent) P.beacon.parent.remove(P.beacon); if (P.extra) freeObj(...P.extra); }
    if (AC.heli) AC.heli.rope.visible = false; $('acResHud').hidden = true; AC.resGoal = null;
    banner(won ? 'RESCUE COMPLETE!' : 'RESCUE OVER', msg, won ? 'var(--gold)' : 'var(--pink)'); game.bannerT = 4;
    if (won){ addXP(200, 'Rescue'); ST.acRescues = (ST.acRescues || 0) + 1; gameEvent('acRescue', { saved: R.saved }); }
    else if (R.saved) addXP(40 * R.saved, 'Rescue');
    persist();
  }
  /* ---------- sightseeing: golden photo rings over famous places; fly through one to take a picture ---------- */
  function acBuildSights(){
    const tall = AC.pads.find(p => p.kind === 'tower');
    const L = [['Marina Lighthouse', 530, 60, 140], ['Chennai Intl Tower', 760, 58, 30], ['Pattaasu Stunt Park', -790, 70, 929], ['Hill Viewpoint', HILL_TOP.x, HILL_TOP.y + 40, HILL_TOP.z], ['Sakura Mountain', ISLANDS[0].x + 190, 320, ISLANDS[0].z - 80], ['Marina Beach', 545, 30, -300]];
    if (tall) L.push(['Sky Tower', tall.x, tall.y + 28, tall.z]);
    const im = new THREE.InstancedMesh(new THREE.TorusGeometry(9, 0.75, 8, 36), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd166).multiplyScalar(HDR * 0.9) }), L.length);
    L.forEach(([name, x, y, z], i) => { const ry = (i * 1.3) % Math.PI; _acM.compose(_acV.set(x, y, z), _acQ.setFromAxisAngle(UP, ry), _acS.set(1, 1, 1)); im.setMatrixAt(i, _acM); const lab = makeLabel('📷 ' + name, '#ffd166', 18); lab.position.set(x, y + 14, z); lab.visible = false; scene.add(lab); AC.sights.push({ name, x, y, z, lab }); });
    im.visible = false; im.frustumCulled = false; scene.add(im); AC.sightIM = im;
  }
  function acSightStep(H){
    for (const S of AC.sights){ const d = Math.hypot(H.x - S.x, H.y - S.y, H.z - S.z); S.lab.visible = d < 900;
      if (d < 9.5 && !(S.cd > game.time)){ S.cd = game.time + 6; const first = !(game.save.acSnaps || (game.save.acSnaps = {}))[S.name]; game.save.acSnaps[S.name] = 1; const pay = first ? 600 : 100; addCash(pay); addXP(first ? 40 : 5, 'Photo');
        const fl = $('acFlash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go'); blip(1800, .05, 'square'); setTimeout(() => blip(1200, .08, 'square'), 60);
        banner('📸 SNAP!', `${S.name} · +${fmtR(pay)}${first ? ' · new photo!' : ''} · ${Object.keys(game.save.acSnaps).length}/${AC.sights.length} photos`, 'var(--gold)'); ST.acPhotos = Object.keys(game.save.acSnaps).length; persist(); } }
  }
  /* ---------- every frame: airport life, lights, what's near ---------- */
  onHook('frame', (realDt, dt) => {
    if (!AC.built) return;
    const cp = camera.position, dA = Math.hypot(cp.x - AC_PIER.cx, cp.z - AC_PIER.cz);
    if ((AC.visT -= realDt) <= 0){ AC.visT = 0.3;
      const live = !game.inSpace && !game.inSurface && (game.mode !== null || game.state === 'play');
      acGrp.visible = live && dA < 750; acFar.visible = live && dA < 3800;
      for (const d of AC.desks) d.lab.visible = Math.hypot(cp.x - d.x, cp.z - d.z) < 260;
      for (const b of AC.streetBeacons) b.visible = Math.hypot(cp.x - b.position.x, cp.z - b.position.z) < 500 && game.mode === 'free';
      for (const [o, r] of AC_NEAR){ if (!o.userData.acC){ if (o.isSprite || !o.geometry) o.userData.acC = o.position; else { o.geometry.computeBoundingSphere(); o.userData.acC = o.geometry.boundingSphere.center.clone().add(o.position); } } const c = o.userData.acC; o.visible = Math.hypot(cp.x - c.x, cp.z - c.z) < r; }
      AC.race.beacon.visible = AC.race.lab.visible = game.mode === 'free' && !RX.drag && !game.mission;
      const flying = !!(game.inPlane && game.inPlane.acKind === 'heli'); if (AC.sightIM) AC.sightIM.visible = flying; if (!flying) for (const S of AC.sights) S.lab.visible = false;
      // lights: brighter as it gets dark
      const n = acNight(); for (const m of acGlassMats) m.emissiveIntensity = (m.userData.night || 0.75) * n + 0.08;
      for (const m of AC_SIGNS) m.emissiveIntensity = m.userData.signK * (0.4 + n * 1.4);
      for (const p of AC.pools){ p.material.opacity = 0.42 * n; p.visible = n > 0.02; } AC.hangarWarm.material.opacity = 0.28 * n; AC.hangarWarm.visible = n > 0.02;
      for (const m of AC_LMAT) m.emissiveIntensity = 1.1 * n; acDay.value = 0.2 * clamp(1 - (game.darkness || 0) * 1.1, 0, 1) * (1 - (game.rainI || 0) * 0.4);
    }
    if (AC.glow){ const U = AC.glow.material.uniforms; U.uK.value = 0.12 + acNight() * 1.0; U.uT.value = game.time; U.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * Math.PI / 360)); }
    const live = game.state === 'play' || game.state === 'menu' || game.state === 'result';
    if (game.state === 'play' && !game.inSpace){
      if (acGrp.visible) acVehiclesStep(dt);
      for (const P of AC.ai){ acAiStep(P, dt); acAiSound(P); }
    } else if (game.actx) for (const P of AC.ai) if (P.snd) P.snd.out.gain.setTargetAtTime(0, game.actx.currentTime, 0.2);
    if (!live) return;
  });
  // the heli and the rescue on the minimap and the world map; airport bits too
  MAP_DRAWERS.push({
    mini(mm, s){
      const dot = (x, z, r, c) => { mm.fillStyle = c; mm.beginPath(); mm.arc(x, z, r / s, 0, Math.PI * 2); mm.fill(); };
      if (game.mode !== 'free') return;
      for (const p of AC.pads){ dot(p.x, p.z, 7, p.kind === 'hospital' ? '#2fd88a' : '#ffd166'); mm.fillStyle = '#1a1030'; mm.font = `700 ${10 / s}px sans-serif`; mm.textAlign = 'center'; mm.textBaseline = 'middle'; mm.fillText(p.kind === 'hospital' ? '+' : 'H', p.x, p.z); }
      for (const d of AC.desks) dot(d.x, d.z, 6, '#5ef2ff');
      const H = AC.heli; if (H && H.mesh.visible && !H.inside){ dot(H.x, H.z, 6, '#ff7a1a'); }
      if (AC.res){ const fl = (performance.now() / 250 | 0) % 2; for (const P of AC.res.people) if (P.st === 'wait') dot(P.x, P.z, 9, fl ? '#ff4fa3' : '#ffffff'); if (AC.hosp) dot(AC.hosp.x, AC.hosp.z, 10, '#2fd88a'); }
      if (game.inPlane && game.inPlane.acKind === 'heli') for (const S of AC.sights) dot(S.x, S.z, 6, (game.save.acSnaps || {})[S.name] ? '#8a7a50' : '#ffd166');
    },
    world(g, X, Z){   // people waiting for the rescue helicopter
      if (game.mode === 'free' && AC.res) for (const P of AC.res.people) if (P.st === 'wait'){ g.fillStyle = '#ff4fa3'; g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(X(P.x), Z(P.z), 6 + Math.sin(performance.now() / 160), 0, Math.PI * 2); g.fill(); g.stroke(); }
    },
    places(add){
      if (game.mode !== 'free') return;
      AC.pads.forEach((p, i) => { const h = p.kind === 'hospital'; if (!(h && AC.hosp)) add({ id: 'pad' + i, kind: 'air', ic: 'heli', col: h ? '#2fd88a' : '#ffd166', x: p.x, z: p.z, name: p.name || 'Helipad', what: 'A place to land a helicopter', imp: 14, k0: 0.16, lk: 0.55 }); });
      if (AC.hosp) add({ id: 'hosp', kind: 'air', ic: 'cross', col: '#2fd88a', x: AC.hosp.x, z: AC.hosp.z, name: 'City Hospital', what: 'Helicopter rescue missions start on the roof', imp: 46, lk: 0.2 });
      AC.desks.forEach((d, i) => { if (d.A) add({ id: 'desk' + i, kind: 'air', ic: 'plane', col: '#9fe8ff', x: d.x, z: d.z, name: 'Flight tickets', what: 'Fly as a passenger · runway races', imp: 20, k0: 0.22, lk: 0.5 }); });
      const H = AC.heli; if (H && H.mesh.visible && !H.inside) add({ id: 'heli', kind: 'air', ic: 'heli', col: '#ff7a1a', x: H.x, z: H.z, name: 'Helicopter', what: 'Walk up to it and fly', imp: 44, k0: 0.12, lk: 0.3 });
    }
  });
  // a new mode (or the menu's Places) clears flights, the heli and the rescue
  onHook('start', () => {
    if (AC.pax){ AC.pax.mesh.visible = false; acPaxClose(); acFade(0, 0); }
    if (AC.heli){ AC.heli.inside = false; document.body.classList.remove('flying', 'acHeli'); $('acHeliHud').hidden = true; AC.heli.rope.visible = false; }
    if (AC.res) acRescueEnd(false, '');
    $('acTicket').hidden = true; $('acRacePick').hidden = true; $('banner').classList.remove('show');
  });
  /* ---------- build it all ---------- */
  {
    acBuildAirport(); acBuildIslands(); acBuildCityPads(); acBuildGlow();
    { const m = new THREE.Mesh(acJoin(AC_PADGEO), acPadMat); m.receiveShadow = true; scene.add(m); } acBuildVehicles(); acAiMake(0); acAiMake(1); acBuildSights();
    AC.streetBeacons = [];
    for (const p of AC.pads) if (p.roof){ const B = p.roof, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, rx = nearestRoad(cx), side = Math.sign(cx - rx) || 1;
      p.street = { x: rx + side * 10.6, z: cz, h: side > 0 ? -Math.PI / 2 : Math.PI / 2 }; const b = makeBeacon(p.kind === 'hospital' ? 0x2fd88a : 0xffd166); b.position.set(rx + side * 4.5, 0, cz); AC.streetBeacons.push(b);
      p.carSpot = { x: rx + side * 4.5, z: cz }; }
    AC.built = true;
    AREAS.push({ name: 'Chennai International Airport', sub: 'Flights, runway races and helicopters', x: AC_PIER.cx, z: AC_PIER.cz, r: 520 });
    Object.assign(TP, { terminal: [640, 2, 0], tickets: [640, 2, 0], helipad: [AC_HPAD.x, AC_HPAD.z + 16, Math.PI], runway: [AC_RACE.x, AC_RACE.z - 4, 0], runwayrace: [AC_RACE.x, AC_RACE.z - 4, 0] });
    if (AC.hosp && AC.hosp.carSpot) TP.hospital = [AC.hosp.carSpot.x, AC.hosp.carSpot.z + 8, Math.PI];
    for (const pl of planes) if (pl.home === AIRPORTS[0]) pl.shadow.renderOrder = 1;
  }
  /* ---------- menu tiles (Places) ---------- */
  {
    const tiles = $('menu').querySelector('.mPlaces .mtiles'), mk = (id, ic, txt, title) => { const b = $(id) || document.createElement('button'); b.className = 'mt'; b.id = id; b.dataset.ic = ic; b.textContent = txt; b.title = title; if (tiles) tiles.append(b); return b; };
    const goFree = () => { if (game.mode !== 'free' || game.inPlane || game.inSpace || game.inRocket || game.inSurface) startMode('free'); else resume(); };
    mk('acMenuAirport', 'plane', 'Airport', 'Chennai International: buy a ticket to fly to an island, watch the planes, race on the runway').onclick = () => {
      goFree(); resume(); if (game.onFoot){ game.onFoot = false; game.ped.mesh.visible = false; } placePlayer(640, 2, 0); banner('CHENNAI INTERNATIONAL', 'Ticket desk ahead · runway races at the far end · helipad over the runway', 'var(--cyan)'); };
    mk('acMenuRace', 'flag', 'Runway races', 'Drag races down the airport runway, and a race against a jet taking off!').onclick = () => acRacePick('menu');
    mk('acMenuHeli', 'heli', 'Helicopter', 'Fly the Kuruvi K-2 helicopter from the airport helipad').onclick = () => { goFree(); resume(); if (game.onFoot){ game.onFoot = false; game.ped.mesh.visible = false; } placePlayer(AC_HPAD.x, AC_HPAD.z + 16, Math.PI); acHeliEnter(AC.pads[0]); };
    mk('acMenuRescue', 'heli', 'Heli rescue', 'Rescue missions from the City Hospital roof: winch people up, fly them to safety').onclick = () => { goFree(); resume(); if (game.onFoot){ game.onFoot = false; game.ped.mesh.visible = false; } if (AC.hosp && AC.hosp.carSpot) placePlayer(AC.hosp.carSpot.x, AC.hosp.carSpot.z + 8, Math.PI); acHeliEnter(AC.hosp || AC.pads[0]); acRescueStart(); };
    document.querySelectorAll('#acRacePick [data-acrace]').forEach(b => b.onclick = () => { const [d, n, j] = b.dataset.acrace.split(','); acRacePickClose({ dist: +d, n: +n, jet: j === '1' }); });
    $('acRpBack').onclick = () => acRacePickClose(null);
    $('acResQuit').onclick = () => acRescueEnd(false, 'Rescue cancelled');
  }
  // ===== end group AC =====
}
