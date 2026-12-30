// Take any airliner and fly it: getting in, the funny slide scene, flying, landing, getting out.
//   everyone getting off (slide, parachutes): ./scene.ts      the view from the captain's seat: ./cockpit.ts, its screens: ./screens.ts
//   what breaks and the big crash: src/features/plane-crash     the police and the fighters: src/features/plane-chase
import { L as LG, provide, $, COLLIDE_FNS, MAP_DRAWERS, clamp, game, gameEvent, keys, onHook, raw, wrap, wrapA } from '@core';
import { offBoard } from './scene';
import { cockpit } from './cockpit';
declare const THREE: any;   // the global from the CDN

/** after the jet's modules (739 … 739-c) and before the game starts (740) */
export const slot = '739-d-airliner';

/** the airliner you fly; it is game.inPlane while you sit in it. y is 0 with the wheels on flat ground; metres, m/s, radians; forward is (sin h, cos h), p > 0 is nose up */
export interface LinerState {
  acKind: 'liner'; mesh: any; li: number; x: number; y: number; z: number; h: number; p: number; r: number; v: number; vy: number; thr: number;
  /** above 0 during a crash, counts down in game seconds */ crash: number;
  /** seconds in the air, 0 on the ground */ airT: number;
  out: boolean; rev: boolean; brk: boolean; gearDown: boolean; /** 1: sliding on its belly */ belly: number;
  taken: boolean; src: 'gate' | 'hangar' | 'taxi' | 'pax' | 'respawn'; /** airport number */ home: number; dmg: any;
  /** the rest is only used in this folder */ [k: string]: any;
}
export interface Liner {
  /** the airliner, or null */ readonly pl: LinerState | null;
  /** true while you sit in it */ readonly active: boolean;
  /** true while everyone gets off */ readonly evac: boolean;
  /** ref: an AC.parked item, an AC.ai item, AC.pax or a displayJets item */ take(src: 'gate' | 'hangar' | 'taxi' | 'pax' | 'jet', ref?: any): void;
  /** get out (force: whatever the speed); true if done */ leave(force?: boolean): boolean;
  /** a clean new one at the nearest airport, with you inside */ respawn(): void;
  /** put it away and put the parked planes back */ remove(): void;
  /** phones: how far to look down so that `band` px stay free under the screens of a picture H high, and where the screens start and end (px) */ fit(H: number, band: number, up: boolean): { down: number; top: number; bottom: number };
}
declare module '../../core/legacy-api' { interface ModuleApi { /** the airliner you can take and fly */ liner: Liner } }

export function init(): void {
  const { AC, RX, AIRPORTS, islandBoxes, planes, displayJets, camera, camPos, camLook, wobble, scene, banner, blip, setPrompt, keyName, acFade, acLinerLights, acLinerMesh, acRevBlast, acPaxNote, onLand, hasGround, groundAt, inHillBox, hillH, skyCones, inBuilding, blobTex, PAD } = LG;
  const OFF = offBoard(), COCK = cockpit(), PI = Math.PI, B = document.body, touch = () => B.classList.contains('touch'), mix = (a: number, b: number, k: number) => a + (b - a) * clamp(k, 0, 1), key = (a: string, t: string) => touch() ? t : keyName(a);
  const DOOR = 9.84, HOME = AIRPORTS[0];   // DOOR: how far the front door is ahead of the plane's middle
  let pl: LinerState | null = null, inside = false, stay = 0; const gone: any[] = [];   // gone: the parked planes you took (they come back later)
  /** the scene while everyone gets off: S.k 'ground' or 'air'; S.ph 'show', then 'fade' */
  const S: any = { k: '', ph: '', t: 0, src: '', ref: null, side: 1, gas: false, h: 0, x: 0, y: 0, z: 0 };

  /* ---------- the ground under a point (no buildings: those are walls, src/features/plane-crash) ---------- */
  const G = { y: 0, water: false };
  function ground(x: number, z: number, y: number){
    G.water = !onLand(x, z); let g = !G.water && hasGround(x, z) ? groundAt(x, z, y + 4) : 0; if (inHillBox(x, z)){ const h = hillH(x, z); if (h > g){ g = h; G.water = false; } }
    for (const c of skyCones){ const d = Math.hypot(x - c.x, z - c.z); if (d < c.R){ const h = c.H * (1 - d / c.R) - 2; if (h > g){ g = h; G.water = false; } } } G.y = g; return G;
  }
  const airportAt = (x: number, z: number) => AIRPORTS.findIndex((A: any) => Math.abs(x - A.rx) < 90 && z > A.rz0 - 40 && z < A.rz1 + 40), nearest = (x: number, z: number) => AIRPORTS.indexOf(LG.nearestAirport(x, z));
  const paved = (x: number, z: number) => { if (x > 620 && x < 766 && z > -480 && z < 480) return true; for (const A of AIRPORTS) if (Math.abs(x - A.rx) < 24 && z > A.rz0 - 12 && z < A.rz1 + 12) return true; return false; };
  const blocked = (x: number, z: number, y: number, r: number) => { if (inBuilding(x, z, y + 1)) return true; for (const b of islandBoxes) if (y < b.h && x > b.x0 - r && x < b.x1 + r && z > b.z0 - r && z < b.z1 + r) return true; return false; };

  /* ---------- the plane: a model, a soft shadow, its numbers ---------- */
  let shadow: any = null;
  function make(li: number, src: any, o: any): LinerState {
    if (!shadow){ shadow = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.5 })); shadow.rotation.x = -PI / 2; shadow.visible = false; scene.add(shadow); }
    const mesh = acLinerMesh(li); return Object.assign({ acKind: 'liner' as const, mesh, li: mesh.userData.li, x: 0, y: 0, z: 0, h: 0, p: 0, r: 0, v: 0, vy: 0, thr: 0, crash: 0, airT: 0, out: false, rev: false, brk: false, gearDown: true, belly: 0, taken: true, src, home: 0, dmg: null,
      revP: 0, q: 0, w: 0, hold: 0, ease: 0, safe: 0, owed: 0, wantOut: false, own: false, airSent: false, flew: false, warnT: 0, note: '', noteT: 0, lift: 1, tip: 0, near: -1, told: -1 }, o);
  }
  const start = (i: number) => { const A = AIRPORTS[i]; return { x: A.rx, z: A.rz1 - 40, y: 0, h: PI, p: 0, r: 0, v: 0, vy: 0, thr: 0, airT: 0, home: i }; };   // the far end of the runway from the standing jet
  const snap = (P: LinerState) => { const g = P.mesh.userData.gear; g.x = 1e9; g.cabin = false; };   // put somewhere else: the wheels don't fold through the air
  function pose(P: LinerState, dt: number){
    const m = P.mesh, u = m.userData, T = u.gear.t; m.visible = !(P.crash > 0) && !(inside && game.camMode === 3 && !S.k);
    // on its belly it lies lower; two yellow air cushions lift it again and the wheels come out
    const low = P.belly ? 1.02 * (1 - P.lift) : 0; m.position.set(P.x, P.y - low, P.z); m.rotation.set(-P.p, P.h, -P.r);
    acLinerLights(m, inside && P.y < 300 ? 1 : 0, P.rev, !P.gearDown); if (P.belly && T > 0) m.position.y = P.y - low + (P.lift < 1 ? Math.sin(P.lift * PI) * 0.12 : 0);
    const a = P.y - G.y; shadow.visible = m.visible && !G.water && a < 120; shadow.position.set(P.x, G.y + 0.08, P.z); shadow.rotation.z = P.h; shadow.material.opacity = 0.5 * (1 - a / 120); cushions(P); glows(P, m);
  }
  // at night a soft glow round the red, green and white lights, so you can see your own plane against the dark sea (one draw)
  let glow: any = null;
  function glows(P: LinerState, m: any){
    const k = clamp((game.darkness - 0.25) / 0.5, 0, 1); if (!m.visible || k < 0.02){ if (glow) glow.visible = false; return; }
    if (!glow){ const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([12.5, 3, -4.7, -12.5, 3, -4.7, 0, 4.1, -14.6], 3)); g.setAttribute('color', new THREE.Float32BufferAttribute([1, 0.12, 0.12, 0.1, 1, 0.35, 1, 0.95, 0.85], 3)); glow = new THREE.Points(g, new THREE.PointsMaterial({ map: blobGlow(), size: 3.4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); glow.frustumCulled = false; glow.userData.dynamic = true; scene.add(glow); }
    glow.visible = true; glow.material.opacity = 0.85 * k; glow.position.copy(m.position); glow.rotation.copy(m.rotation);
  }
  const blobGlow = () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!, a = g.createRadialGradient(32, 32, 0, 32, 32, 32); a.addColorStop(0, '#fff'); a.addColorStop(0.2, 'rgba(255,255,255,.6)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); };
  let pads: any = null;
  function cushions(P: LinerState){
    const on = P.belly === 2 && P.lift > 0.02; if (!on){ if (pads) pads.visible = false; return; }
    if (!pads){ pads = new THREE.Group(); const g = new THREE.SphereGeometry(1, 16, 10), m = new THREE.MeshLambertMaterial({ color: 0xffcf1a }); for (const [x, z] of [[2.6, -2], [-2.6, -2], [0, 7]]){ const o = new THREE.Mesh(g, m); o.position.set(x, 0, z); o.castShadow = true; pads.add(o); } scene.add(pads); }
    pads.visible = true; pads.position.set(P.x, P.y, P.z); pads.rotation.y = P.h; const k = Math.min(1, P.lift) * (1 - clamp((0.25 - P.mesh.userData.gear.t) / 0.25, 0, 1)); for (const o of pads.children) o.scale.set(1.9 * (0.6 + 0.4 * k), Math.max(0.05, 1.05 * k), 1.9 * (0.6 + 0.4 * k));
  }

  /* ---------- the parked planes you took: out of the way now, back when nobody looks ---------- */
  function putAway(ref: any){ if (gone.includes(ref)) return; gone.push(ref); ref.taken = true; ref.mesh.visible = false; const i = ref.box ? islandBoxes.indexOf(ref.box) : -1; if (i >= 0) islandBoxes.splice(i, 1); }
  function putBack(ref: any){ const i = gone.indexOf(ref); if (i < 0) return; gone.splice(i, 1); ref.taken = false; if (displayJets.includes(ref)) planes[0].taken = false; ref.mesh.visible = true; if (ref.box && !islandBoxes.includes(ref.box)) islandBoxes.push(ref.box); }
  const sendAway = (Q: any) => { Q.held = false; if (AC.rwy === Q) AC.rwy = null; Object.assign(Q, { ph: 'away', t: 90, v: 0, p: 0, r: 0, y: 0, land: 0 }); Q.m.visible = Q.sh.visible = false; if (Q.snd && game.actx) Q.snd.out.gain.setTargetAtTime(0, game.actx.currentTime, 0.1); };
  // the runway at home is yours while you are near it in the plane (or it stands in the way): the other airliners wait
  function runway(){
    if (!pl || pl.crash > 0){ if (AC.rwy && AC.rwy.acKind === 'liner') AC.rwy = null; return; }
    const near = Math.hypot(pl.x - HOME.rx, pl.z) < 900 && (inside || Math.abs(pl.x - HOME.rx) < 40); if (near && !AC.rwy) AC.rwy = pl; else if (!near && AC.rwy === pl) AC.rwy = null; else if (AC.rwy && AC.rwy.acKind === 'liner' && AC.rwy !== pl) AC.rwy = null;
  }
  // you start on the runway at home: nobody else is rolling on it or coming in
  function clearRunway(i: number){ if (i === 0) for (const Q of AC.ai) if (Q.ph !== 'gate' && Q.ph !== 'away' && !(Q.ph === 'climb' && Q.y > 150)) sendAway(Q); }

  /* ---------- where you can take one (on foot) ---------- */
  const free = () => game.state === 'play' && game.mode === 'free' && !game.mission && !game.sprint && !game.loopRun && !RX.drag && !AC.res && !AC.rr.swapped && !(LG.cine && LG.cine.active) && !(LG.jetChallenges && LG.jetChallenges.now);
  const doorD = (x: number, z: number, h: number) => { const p = game.ped, dx = p.x - x - Math.sin(h) * DOOR, dz = p.z - z - Math.cos(h) * DOOR, f = dx * Math.sin(h) + dz * Math.cos(h), s = Math.abs(dx * Math.cos(h) - dz * Math.sin(h)); return Math.hypot(f, Math.max(0, s - 1.7)); };
  const spotO = { src: '', ref: null as any, label: '' }, found = (src: string, ref: any, label: string) => { spotO.src = src; spotO.ref = ref; spotO.label = label; return spotO; };
  function spot(){
    if (!game.onFoot || game.inPlane || S.k || !free()) return null; const p = game.ped; if ((p.y || 0) > 2 && !(pl && Math.abs(p.y - pl.y) < 2)) return null; const T = 'Take the plane';
    if (pl && !(pl.crash > 0) && doorD(pl.x, pl.z, pl.h) < 5) return found('own', pl, 'Get back in the plane');
    if (p.x < 600 || p.x > 790 || Math.abs(p.z) > 500) return null;
    for (const Q of AC.parked) if (!Q.taken && doorD(Q.x, Q.z, Q.h) < (Q.kind === 'hangar' ? 7 : 5)) return found(Q.kind, Q, T);
    for (const Q of AC.ai) if (Q.v < 14 && ['vacate', 'gate', 'push', 'taxi', 'pivot'].includes(Q.ph) && doorD(Q.x, Q.z, Q.h) < 5) return found('taxi', Q, T);
    const J = planes[0]; if (!J.dmg && !J.taken && J.v === 0 && Math.hypot(J.x - HOME.rx, J.z - HOME.rz0 - 40) < 60) for (const Q of displayJets) if (!Q.taken && Math.hypot(Math.max(Q.box.x0 - p.x, p.x - Q.box.x1, 0), Math.max(Q.box.z0 - p.z, p.z - Q.box.z1, 0)) < 3.5) return found('jet', Q, 'Take the jet');
    return null;
  }

  /* ---------- taking it ---------- */
  function take(src: string, ref: any){
    if (S.k || game.inPlane && src !== 'pax' || !ref || game.state !== 'play') return;
    if (src === 'pax'){ if (AC.pax !== ref || ref.ph !== 'air') return; return takePax(ref); }
    if (pl) dropLiner(); for (const k of ['gas', 'brake', 'hand', 'nos']) keys[k] = keys[k] && k === 'gas';
    if (src === 'jet'){ Object.assign(S, { k: 'jet', ph: 'fade', t: 0, src, ref }); acFade(1, 0.35); blip(420, .1, 'triangle'); return; }
    const ai = src === 'taxi', M = ai ? ref.m : ref.mesh; if (ai) ref.held = true;
    // the slide goes out on your side; at a gate always on the free side, away from the bridge
    const c = Math.cos(ref.h), s = Math.sin(ref.h), mine = (game.ped.x - ref.x) * c - (game.ped.z - ref.z) * s > 0 ? 1 : -1, gate = src === 'gate' || ai && (ref.ph === 'gate' || ref.ph === 'push');
    pl = make(ai ? ref.k : ref.li, src, { x: ref.x, z: ref.z, h: ref.h }); pl.mesh.visible = false;
    Object.assign(S, { k: 'ground', ph: 'show', t: 0, src, ref, side: gate ? -1 : mine, gas: !!keys.gas, li: ai ? ref.k : ref.li, x: ref.x, y: 0, z: ref.z, h: ref.h, M });
    // you stand by the nose and wave them off
    const sd = S.side, f = DOOR - 4.6, o = 4.4; Object.assign(game.ped, { x: ref.x + s * f + c * sd * o, z: ref.z + c * f - s * sd * o, h: ref.h + sd * 0.35, y: 0, vx: 0, vz: 0, vy: 0 }); if (blocked(game.ped.x, game.ped.z, 0, 0.4)){ game.ped.x = ref.x + s * (DOOR - 4) + c * sd * 4.5; game.ped.z = ref.z + c * (DOOR - 4) - s * sd * 4.5; }
    game.inPlane = pl; game.onFoot = false; setPrompt(''); film(true); OFF.start(pl, sd); blip(520, .1, 'triangle');
  }
  function takePax(P: any){
    if (pl) dropLiner(); const li = P.mesh.userData.li, o = { x: P.x, y: P.y, z: P.z, h: P.h, p: P.p, r: P.r, v: P.v, thr: P.thr, home: AIRPORTS.indexOf(P.from), airT: 5, gearDown: P.mesh.userData.gear.t < 0.5, ease: 6, safe: 4.5, vy: Math.sin(P.p) * P.v };
    LG.acPaxClose(); acFade(0, 0.2); pl = make(li, 'pax', o); pl.flew = pl.airSent = true; pl.mesh.userData.gear.cabin = false;
    Object.assign(S, { k: 'air', ph: 'show', t: 0, src: 'pax', ref: null, gas: !!keys.gas, side: Math.random() < 0.5 ? 1 : -1 }); sit(); film(true); OFF.jump(pl); setPrompt(''); blip(700, .12, 'triangle');
    note('Everyone jumped with a parachute. They loved it'); pl.noteT = 5;
  }
  function sit(){
    game.inPlane = pl; game.onFoot = false; game.ped.mesh.visible = false; inside = true; stay = 0; B.classList.add('flying', 'linerOn'); LG.hintKeys(); C.t = 0; COCK.hide(); COCK.warm(); game.nosOn = false;
  }
  function stand(){ inside = false; if (anew > 0){ anew = 0; dark = 1; } B.classList.remove('flying', 'linerOn'); LG.hintKeys(); COCK.hide(); if (pl){ pl.rev = pl.brk = false; pl.wantOut = false; } }
  const told = () => banner('YOU HAVE THE PLANE', `Everyone got off safely. Hold ${key('gas', 'GAS')} and climb`, 'var(--cyan)');
  const film = (on: boolean) => B.classList.toggle('acPax', on);   // black bars, no dials (the same look as a passenger flight)
  function skip(){ if (S.k === 'ground' && S.ph === 'show' && S.t > 0.5) S.t = 99; else if (S.k === 'air' && S.t > 0.5) S.t = 99; }
  // one step of the scene; the plane and you stand still (in the air the plane flies on by itself)
  function sceneStep(dt: number){
    S.t += dt; game.bustT = 0; setPrompt(''); if (!keys.gas) S.gas = false; else if (!S.gas) skip();
    if (S.k === 'air'){ fly(dt, true); if (S.t > 2.5){ S.k = ''; film(false); C.t = 0; keys.gas = false; acPaxNote(''); banner('YOU HAVE THE PLANE', 'Everyone jumped with a parachute. They loved it', 'var(--cyan)'); gameEvent('planeTaken', { pl, src: 'pax' }); pl!.airSent = false; } return; }
    if (S.k === 'ground' && S.ph === 'show'){ OFF.step(dt); LG.animPerson(game.ped.mesh, 0, 0.02, true); game.ped.mesh.position.set(game.ped.x, 0, game.ped.z); game.ped.mesh.rotation.y = game.ped.h; if (S.t > OFF.LAST){ S.ph = 'fade'; S.t = 0; acFade(1, 0.35); } return; }
    if (S.k === 'ground') OFF.step(dt); if (S.t < 0.42) return;
    // it is black now: you sit in the plane at the start of the runway
    const { src, ref } = S; S.k = ''; film(false); OFF.clear();
    if (src === 'jet'){ const J = planes[0]; putAway(ref); LG.respawnPlane(J, HOME); J.taken = true; clearRunway(0); game.inPlane = null; LG.enterPlane(J); dark = 6; gameEvent('planeTaken', { pl: J, src: 'jet' }); return; }
    if (src === 'taxi') sendAway(ref); else putAway(ref); Object.assign(pl!, start(0)); clearRunway(0); snap(pl!); sit(); runway(); ground(pl!.x, pl!.z, 0); pose(pl!, 0); dark = 6; told(); gameEvent('planeTaken', { pl, src });
  }

  /* ---------- getting out, a new one, putting it away ---------- */
  const SPOTS = [[DOOR, 1], [DOOR, -1], [-19, 0], [2, 3.3], [2, -3.3]];   // front door left, right, behind the tail, far out left and right (in steps of 5 m)
  function leave(force?: boolean): boolean {
    const P = pl; if (!P || !inside || S.k || P.crash > 0 || anew > 0 && !force) return false;
    if (!force){ if (P.airT > 0 || Math.abs(P.v) >= 6){ note(P.airT > 0 ? 'Land and stop to get out' : 'Slow down to get out'); return false; } if (Math.abs(P.v) > 0.5){ P.wantOut = true; return false; } }
    const f = Math.sin(P.h), c = Math.cos(P.h); let at: any = null; for (const [a, b] of SPOTS){ const x = P.x + f * a + c * b * 5, z = P.z + c * a - f * b * 5; if (onLand(x, z) && !blocked(x, z, Math.max(0, P.y), 0.7)){ at = { x, z }; break; } }
    if (!at){ if (!force){ note('No room to get out here'); return false; } at = { x: P.x + c * 5, z: P.z - f * 5 }; }
    P.v = P.vy = P.thr = 0; P.wantOut = false; ground(at.x, at.z, P.y + 2); const y = G.y; if (P.airT > 0){ ground(P.x, P.z, P.y); P.y = G.y; P.airT = 0; P.p = P.r = 0; } stand(); game.inPlane = null; LG.hintKeys();
    Object.assign(game.ped, { x: at.x, z: at.z, h: Math.atan2(at.x - P.x, at.z - P.z), y, gy: y, vy: 0, vx: 0, vz: 0 }); game.onFoot = true; game.ped.mesh.visible = true; camPos.set(at.x - Math.sin(game.ped.h) * 6, y + 4, at.z - Math.cos(game.ped.h) * 6); camLook.set(at.x, y + 1, at.z); game.camH = game.ped.h; ground(P.x, P.z, P.y); pose(P, 0);
    blip(300, .08, 'triangle'); gameEvent('planeLeft', { pl: P, x: at.x, z: at.z }); return true;
  }
  function board(){ sit(); blip(420, .1, 'triangle'); if (pl!.taken && !LG.planeChase.active) gameEvent('planeTaken', { pl, src: pl!.src }); }
  // the plane is gone (not the parked ones: those come back by themselves)
  function dropLiner(){ const P = pl; if (!P) return; pl = null; if (AC.rwy === P) AC.rwy = null; LG.planeCrash.reset(P); P.mesh.visible = false; snap(P); if (shadow) shadow.visible = false; if (glow) glow.visible = false; if (pads) pads.visible = false; }
  function remove(){
    if (S.k){ if (S.src === 'taxi' && S.ref) S.ref.held = false; S.k = ''; film(false); OFF.clear(); acFade(0, 0); if (!inside && pl && game.inPlane === pl){ game.inPlane = null; game.onFoot = true; game.ped.mesh.visible = true; } }
    if (inside){ const P = pl; stand(); if (P && game.inPlane === P){ game.inPlane = null; LG.hintKeys(); Object.assign(game.ped, { x: P.x + Math.cos(P.h) * 5, z: P.z - Math.sin(P.h) * 5, y: 0, vx: 0, vz: 0, vy: 0 }); game.onFoot = true; game.ped.mesh.visible = true; } }
    OFF.chutesOff(); dropLiner(); while (gone.length) putBack(gone[0]);
  }
  function respawn(){
    const o = pl; if (!o) return; const i = nearest(o.x, o.z), li = o.li + 1; dropLiner(); pl = make(li, 'respawn', start(i)); pl.taken = false; clearRunway(i); snap(pl); sit(); runway(); ground(pl.x, pl.z, 0); acFade(1, 0); dark = 6; pose(pl, 0);
    banner('NEW PLANE', AIRPORTS[i].name, 'var(--cyan)'); gameEvent('planeRespawn', { pl });
  }
  // R: the same plane, repaired, at the start of the nearest runway
  let anew = 0, dark = 0;   // dark: this many steps later the picture comes back (counted here, so a slow phone never stays black)
  function fresh(){ const P = pl!; if (P.crash > 0 || anew > 0) return; if (P.airT > 0 || Math.abs(P.v) > 15){ note('Slow down first'); return; } anew = 0.42; acFade(1, 0.35); }
  function freshNow(){ const P = pl!, i = nearest(P.x, P.z), home = P.home; LG.planeCrash.reset(P); Object.assign(P, start(i), { home, gearDown: true, belly: 0, lift: 1, wantOut: false, hold: 0, airSent: false, flew: false, dmg: null }); clearRunway(i); snap(P); C.t = 0; dark = 6; }
  const note = (t: string) => acPaxNote(t);

  /* ---------- flying: easy, heavy and forgiving ---------- */
  const I = { st: 0, pi: 0 };
  function input(){
    const s = game.padSteer || 0; I.st = Math.abs(s) > 0.02 ? clamp(s, -1, 1) : (keys.left ? 1 : 0) - (keys.right ? 1 : 0); I.pi = (raw.ArrowUp || keys.up ? 1 : 0) - (raw.ArrowDown || keys.down ? 1 : 0);
    if (PAD.on && !I.pi && navigator.getGamepads) for (const g of navigator.getGamepads()) if (g && g.connected){ const y = g.axes[1] || 0; I.pi = Math.abs(y) < 0.25 ? 0 : -clamp((y - Math.sign(y) * 0.25) / 0.65, -1, 1); break; }   // stick up climbs, as in the jet
  }
  function fly(dt: number, auto?: boolean){
    const P = pl!; if (P.ease > 0) P.ease -= dt; if (P.safe > 0) P.safe -= dt; if (P.noteT > 0) P.noteT -= dt; if (auto) I.st = I.pi = 0; else input();
    const up = !auto && (raw.KeyW || keys.gas && !raw.ArrowUp), dn = !auto && (raw.KeyS || keys.brake && !raw.ArrowDown), hand = !auto && !!keys.hand, st = I.st, F = LG.planeCrash.f(P), air = P.airT > 0; if (up) P.wantOut = false;
    if (P.belly) P.thr = Math.max(0, P.thr - dt); else P.thr = clamp(P.thr + (up ? 0.45 : dn ? -0.6 : 0) * dt, 0, 1); if (auto) P.thr += (0.6 - P.thr) * Math.min(1, dt);
    const v = P.v, a = Math.abs(v), flaps = v < 85 && P.y < 150, VS = (flaps ? 52 : 58) * F.stall, boost = !auto && !!keys.nos && P.thr > 0.5 && !P.belly;
    // speed: engines, wind, gravity along the way you point, brakes
    let ac = (P.belly ? 0 : P.thr * 5.2 * F.thrust + (boost ? 0.8 : 0)) - 1.8e-4 * v * a * F.drag * (flaps ? 1.25 : 1) - (P.gearDown && air ? 0.25 : 0); P.brk = air && hand; P.rev = false;
    // engines at rest: it settles slowly, and with the flaps out it slows down too, so holding the nose level really lands it
    P.idle = air ? clamp(1 - P.thr / 0.25, 0, 1) : 0;
    if (air){ ac -= 9.8 * Math.sin(P.p) + (hand ? 3 : 0) + (flaps ? P.idle * 1.6 * (P.y - G.y < 8 ? 1 : clamp((v - VS - 6) / 8, 0, 1)) : 0); if (P.ease > 0 && v > 150) ac = Math.min(ac, -(v - 150) / Math.max(0.6, P.ease) * 1.6); P.v = Math.max(20, v + ac * dt); }
    else {
      const stop = hand || P.wantOut || dn && P.thr === 0, rough = a > 20 && (!paved(P.x, P.z) || G.y > 1); P.rev = !P.belly && v > 22 && stop && P.thr < 0.05; if (rough) game.shake = Math.max(game.shake, 0.1 + a / 500);
      const br = 0.22 + (stop && !P.belly ? 5.5 * F.brake : 0) + (P.rev ? 3 : 0) + (rough ? 3 : 0) + (P.belly ? 7 : 0), w = v + ac * dt;
      // stopped with the brake held: a moment later it rolls slowly backwards, to get away from a wall
      if (dn && !hand && P.thr === 0 && !P.belly && v <= 0.05 && !P.wantOut){ P.hold += dt; P.v = P.hold > 0.6 ? Math.max(-3, v - 1.6 * dt) : 0; } else { P.hold = 0; P.v = w > 0 ? Math.max(0, w - br * dt) : Math.min(0, w + br * dt); if (up && v < 0) P.v = Math.min(0, P.v + 4 * dt); }
    }
    P.revP += ((P.rev ? 0.85 : 0) - P.revP) * Math.min(1, dt * 3); if (P.rev) acRevBlast(P, P.mesh, dt);
    // turning
    const low = P.y - G.y; P.stall = air && P.v < VS;
    if (air){
      const lim = mix(0.3, 0.55, low / 40), want = st ? st * 0.5 * F.roll : -clamp(P.r * 2.2, -1, 1) * (low < 40 ? 0.7 : 0.35); P.w += (want - P.w) * Math.min(1, dt * 4); if (P.r * P.w > 0 && Math.abs(P.r) > lim) P.w = -Math.sign(P.r) * 0.2;
      P.r += (P.w + F.rollPull) * dt; P.h += (1.9 * 9.8 * Math.tan(clamp(P.r, -0.8, 0.8)) / Math.max(P.v, 40) * F.turn + F.yawPull) * dt;
      const top = P.y > 600 ? 0.35 * clamp((650 - P.y) / 50, 0, 1) : low < 12 ? 0.18 : 0.35; 
      // hands off: the nose goes level. Too slow for that? It dips a little by itself and glides, so the plane never just drops
      const nose = low > 16 && P.v < VS + 9 ? 0.02 - Math.min(0.15, (VS + 9 - P.v) * 0.02) : 0.02; let q = I.pi ? I.pi * 0.25 : clamp((nose - P.p) * 1.6, -0.12, 0.12); if (P.v < VS - 3) q = Math.min(q, 0) - 0.06; q *= F.turn; P.q += (q - P.q) * Math.min(1, dt * 2.5); P.p = clamp(P.p + (P.q + F.pitchPull) * dt, -0.3, Math.max(top, P.p - 0.3 * dt)); if (P.y > 645 && P.p > 0) P.p = Math.max(0, P.p - 0.4 * dt);
      if (auto){ P.r *= Math.exp(-2 * dt); P.p += (0.02 - P.p) * Math.min(1, dt * 1.6); }
      if (P.stall && !auto && low > 3){ game.shake = Math.max(game.shake, 0.1); if ((P.warnT -= dt) <= 0){ P.warnT = 0.8; blip(620, .16, 'triangle'); setTimeout(() => blip(470, .2, 'triangle'), 200); } }
    } else {
      P.h += (st * mix(0.5, 0.06, (a - 15) / 45) * clamp(P.v / 4, -1, 1) * (P.belly ? 0.15 : 1) + (a > 5 ? F.yawPull * 0.5 : 0)) * dt; P.r += -P.r * Math.min(1, dt * 5); P.w = P.q = 0;
      // the nose comes up when you ask for it, and by itself when you are really fast: nobody runs out of runway
      const go = !P.belly && P.v > VS + 8 && (I.pi > 0 || P.v > 73 && P.thr > 0.6 && I.pi === 0); P.p = go ? Math.min(I.pi > 0 ? 0.18 : 0.09, P.p + 0.22 * dt) : Math.max(0, P.p - 0.1 * dt);
      if (go && P.p > 0.05){ P.airT = 0.001; P.vy = 0.8; }
    }
    move(P, dt, VS, F); if (P.crash > 0) return;
    wheels(P, dt); if (!auto && inside) tell(P, VS); pose(P, dt);
  }
  function move(P: LinerState, dt: number, VS: number, F: any){
    const c = Math.cos(P.p), ox = P.x, oz = P.z; P.x += Math.sin(P.h) * c * P.v * dt; P.z += Math.cos(P.h) * c * P.v * dt;
    // the end of the world: it turns round by itself
    const ex = P.x < -4900 || P.x > 9900, ez = Math.abs(P.z) > 6400; if (ex || ez){ const d = wrapA(Math.atan2(2500 - P.x, -P.z) - P.h); P.r += (clamp(d, -1, 1) * 0.5 - P.r) * Math.min(1, dt * 2.5); P.h += clamp(d, -1, 1) * 0.25 * dt; P.x = clamp(P.x, -5500, 10500); P.z = clamp(P.z, -7000, 7000); if (game.bannerT <= 0) banner('', 'Edge of the world · turning back'); }
    ground(P.x, P.z, P.y);
    if (P.airT > 0){
      P.airT += dt; let t = Math.sin(P.p) * P.v - Math.max(0, VS - P.v) * 0.9 - P.idle * 3; const low = P.y - G.y; if (t < 0 && low < 12) t *= mix(0.55, 1, low / 12);   // a cushion of air just above the ground
      P.vy += (t - P.vy) * Math.min(1, dt * 1.6); P.y = Math.min(655, P.y + P.vy * dt);
      if (P.airT > 1 && P.y > 8 && !P.airSent){ P.airSent = P.flew = true; gameEvent('planeAir', { pl: P }); }
      if (G.water && P.y < 0.5) return LG.planeCrash.big(P, 'water');
      if (P.y <= G.y && (P.vy <= 0 || G.y - P.y > 1)) land(P);
    } else {
      const d = G.y - P.y;
      if (G.water){ if (Math.abs(P.v) < 9){ P.x = ox; P.z = oz; P.v = 0; ground(ox, oz, P.y); note('That is the edge of the water'); } else if (P.y < 0.5) return LG.planeCrash.big(P, 'water'); }
      else if (d > 1.2){ P.x = ox; P.z = oz; if (P.v > 20) return LG.planeCrash.big(P, 'scrape'); P.v = 0; ground(ox, oz, P.y); }
      else if (d < -0.8 && P.v > 15){ P.airT = 0.001; P.vy = -0.5; }
      else P.y += d * Math.min(1, dt * 12);
    }
    if (P.crash > 0 || P.safe > 0) return; LG.planeCrash.check(P, dt);
  }
  function land(P: LinerState){
    const vy = P.vy; if (G.y > 3){ ground(P.x + Math.sin(P.h) * 12, P.z + Math.cos(P.h) * 12, P.y); const up = G.y; ground(P.x, P.z, P.y); if (up - G.y > 4 || G.y - P.y > 4) return LG.planeCrash.big(P, 'hit'); }   // the side of a mountain
    const r = LG.planeCrash.touch(P, vy, P.r, P.p); if (P.crash > 0) return; if (r === 'big') return LG.planeCrash.big(P, 'land');
    P.y = G.y; if (r === 'hard'){ if (P.belly){ P.belly = 1; P.lift = 0; P.gearDown = false; } /* the wheels gave way */ P.vy = Math.min(3, -vy * 0.3); game.shake = Math.max(game.shake, 0.6); return; }
    P.airT = 0; P.vy = 0; P.told = -1; P.p = Math.max(0, P.p); game.shake = Math.max(game.shake, clamp(-vy / 14, 0.08, 0.45));
    if (P.belly){} else if (P.mesh.userData.gear.t > 0.05){ P.belly = 1; P.lift = 0; P.gearDown = false; game.shake = Math.max(game.shake, 0.5); banner('BELLY LANDING', 'The wheels were not down', 'var(--peach)'); try { LG.HFX.sfx('crash_small', 0.5, 0.4); } catch (e){} }
    else if (P.flew){ const i = airportAt(P.x, P.z); if (P.dmg) banner('LANDED', 'Easy now. Brake gently', 'var(--cyan)'); else banner(vy > -2.5 ? 'SMOOTH LANDING' : 'LANDED', i >= 0 ? 'Welcome to ' + AIRPORTS[i].name : 'Not a runway, but it worked!', 'var(--cyan)'); }
    P.own = false;
  }
  // the wheels fold and come out by themselves; your key wins until the next landing
  function wheels(P: LinerState, dt: number){
    if (P.belly === 1){ if (Math.abs(P.v) > 4){ P.owed += dt * 26; while (P.owed > 1){ P.owed--; LG.emitSparks(P.x + (Math.random() - 0.5) * 3, P.y + 0.25, P.z + (Math.random() - 0.5) * 6, 1); } if (LG.PX && Math.random() < dt * 30) LG.PX.emit(P.x, P.y + 0.4, P.z, 0, 1.2, 0, 1.6, 0.9, 5, 0.75, 0.75, 0.78, 0.4, 0.8, 1.1); game.shake = Math.max(game.shake, 0.12 + 0.2 * clamp(P.v / 60, 0, 1)); } if (P.v === 0){ P.belly = 2; note('The ground crew is lifting it up'); } }
    else if (P.belly === 2){ P.v = 0; P.lift = Math.min(1, P.lift + dt / 1.6); if (P.lift === 1) P.gearDown = true; if (P.gearDown && P.mesh.userData.gear.t === 0){ P.belly = 0; note('Back on its wheels'); } }
    else if (!P.airT){ P.gearDown = true; if (Math.abs(P.v) < 6 && P.flew && !P.wantOut){ P.flew = P.airSent = false; gameEvent('planeLanded', { pl: P, ap: airportAt(P.x, P.z) }); } }
    else if (!P.own){ if (P.gearDown){ if (P.airT > 4 && P.y > 25 && P.vy > 1 && P.thr > 0.6 && P.v > 62){ P.gearDown = false; note('Wheels up'); } } else if (P.y - G.y < 120 && P.v < 100 && P.vy < -1 && P.thr < 0.6){ P.gearDown = true; note('Wheels down'); } }
    if (P.belly === 2 && P.flew){ P.flew = P.airSent = false; gameEvent('planeLanded', { pl: P, ap: airportAt(P.x, P.z) }); }
  }
  function gearKey(){
    const P = pl; if (!P || !inside || S.k || game.state !== 'play' || P.crash > 0) return; if (!P.airT){ note(P.belly ? 'Wait for the ground crew' : 'The wheels stay down on the ground'); blip(240, .1, 'triangle'); return; }
    P.own = true; P.gearDown = !P.gearDown; blip(P.gearDown ? 520 : 680, .06, 'triangle'); note(P.gearDown ? 'Wheels down' : 'Wheels up');
  }
  // one short line at the bottom: a note, or what to do next
  function tell(P: LinerState, VS: number){
    let t = '';
    // three times a second: is there a runway in front of you? The first time, say how to land on it
    if (--P.tip <= 0){ P.tip = 20; P.near = P.airT > 0 ? ahead(P, P.y < 60 ? 1200 : 2600) : -1; if (P.near >= 0 && P.near !== P.told && P.airT > 12 && P.y > 60 && P.y < 420){ P.told = P.near; note(`Runway ahead. Land: ${key('brake', 'SLOW')} and ${touch() ? '▼' : PAD.on ? 'the stick down' : '↓'}`); P.noteT = 6; } }
    if (P.noteT > 0) t = P.note;
    else if (P.belly) t = P.belly === 1 ? 'Sliding on its belly' : 'The ground crew is lifting it up';
    else if (P.airT > 0){ if (P.stall && P.y - G.y > 3) t = `Too slow! ${key('gas', 'GAS')} and nose down`; else if (P.y < 60 && P.vy < -0.5 && P.near >= 0) t = 'Nearly there. Keep the nose level'; }
    else if (P.v > VS + 4 && P.thr > 0.5) t = `Hold ${touch() ? '▲' : PAD.on ? 'the stick up' : '↑'} · Lift off`;
    else if (P.v > 12 && P.thr < 0.3) t = `Hold ${touch() ? 'BRAKES' : keyName('hand') + ' · Brakes'}`;
    else if (P.v < 6) t = P.thr < 0.1 ? `Hold ${key('gas', 'GAS')} · Full power  |  ${key('use', 'F')} · Get out` : '';
    setPrompt(t);
  }
  // the number of the airport in front of you (d: how far to look), or -1
  function ahead(P: LinerState, d: number){ const s = Math.sin(P.h), c = Math.cos(P.h); for (let i = 0; i < AIRPORTS.length; i++){ const A = AIRPORTS[i]; for (let z = A.rz0; z <= A.rz1; z += (A.rz1 - A.rz0) / 2){ const dx = A.rx - P.x, dz = z - P.z, f = dx * s + dz * c; if (f > 0 && f < d && Math.abs(dx * c - dz * s) < 160) return i; } } return -1; }

  function step(dt: number){
    const P = pl!; dt = Math.min(dt, 0.05);
    if (anew > 0 && !(P.crash > 0) && (anew -= dt) <= 0) freshNow();
    if (P.crash > 0){ if (anew > 0){ anew = 0; dark = 1; } P.crash -= dt; setPrompt(''); if (shadow) shadow.visible = false; if (glow) glow.visible = false; if (P.crash <= 0){ P.crash = 0; respawn(); } return 0; }
    if (S.k){ sceneStep(dt); return S.k === 'air' ? P.v : 0; }
    fly(dt); if (P.wantOut && Math.abs(P.v) <= 0.5) leave(); return Math.abs(P.v);
  }

  /* ---------- the camera ---------- */
  const C = { t: 0, h: 0, r: 0, up: 0 }, VIEW = [[34, 11], [24, 7.5], [55, 19]], aim = new THREE.Vector3();
  function shake(dt: number){ const k = (game.shake || 0) * (game.camShakeK === undefined ? 1 : game.camShakeK); if (k > 0){ camera.position.x += wobble(game.time * 23) * k; camera.position.y += wobble(game.time * 19 + 7) * k; } game.shake = Math.max(0, (game.shake || 0) - dt * 2); }
  function cam(dt: number){
    const P = pl!, s = Math.sin(P.h), c = Math.cos(P.h);
    if (S.k === 'jet' || S.k === 'ground' && !S.M){ camera.lookAt(camLook); return; }
    if (S.k === 'ground'){   // from the side, looking at the door, the slide and the people
      const k = S.side, w = Math.min(1, S.t / 4), shed = S.src === 'hangar', d = shed ? 14.5 : 17 - w * 1.5, a = shed ? DOOR + 2 + w * 1.5 : DOOR - 3 + w * 4;   // in the hangar from the front: there are work stands beside the wings
      camPos.set(S.x + s * a + c * k * d, 5 - w * 1.2, S.z + c * a - s * k * d); camLook.set(S.x + s * (DOOR - 1.4) + c * k * 3.4, 1.9, S.z + c * (DOOR - 1.4) - s * k * 3.4);
      for (let i = 0; i < 6 && blocked(camPos.x, camPos.z, camPos.y, 0.6); i++) camPos.lerp(camLook, 0.12); if (camera.aspect < 1) camPos.lerp(camLook, -0.35); camera.position.copy(camPos); camera.lookAt(camLook); return; }
    if (S.k === 'air'){   // beside the parachutes, the plane flies on
      const q = OFF.C, k = S.side; camPos.set(q.x - s * 21 + c * k * 16, q.y + 2.5, q.z - c * 21 - s * k * 16); aim.set(q.x + s * 9, q.y + 1.5, q.z + c * 9); camLook.copy(aim); camera.position.copy(camPos); camera.lookAt(aim); return; }
    if (game.camMode === 3 && !(P.crash > 0)){ COCK.show(P, P.mesh, dt, I.st, I.pi); camPos.copy(camera.position); C.t = 0; return; }
    COCK.hide(); const V = VIEW[Math.min(2, game.camMode)]; if (C.t === 0){ C.h = P.h; C.r = P.r; C.up = P.p; } C.t += dt; C.h += wrapA(P.h - C.h) * (1 - Math.exp(-2.4 * dt)); C.r += (P.r - C.r) * Math.min(1, dt * 3); C.up += (P.p - C.up) * Math.min(1, dt * 2);
    const h = C.h + (game.lookYaw || 0), sh = Math.sin(h), ch = Math.cos(h), back = V[0] * (camera.aspect < 0.9 ? 1.25 : 1) + Math.min(6, Math.max(0, P.v) / 28), cp = Math.cos(C.up * 0.6);
    const lx = P.x + Math.sin(P.h) * 14, lz = P.z + Math.cos(P.h) * 14, ly = P.y + 4.5 + Math.sin(P.p) * 14; let k = 1;
    for (; k > 0.35; k -= 0.12){ camPos.set(P.x - sh * back * cp * k, P.y + V[1] * (0.4 + 0.6 * k) - Math.sin(C.up * 0.6) * back * k, P.z - ch * back * cp * k); if (P.y > 90 || !blocked(camPos.x, camPos.z, camPos.y - 1, 0.8)) break; }
    if (camPos.y < 140){ const wy = G.y, ww = G.water; ground(camPos.x, camPos.z, camPos.y); const g = G.y + 1.5; G.y = wy; G.water = ww; if (camPos.y < g) camPos.y = g; }
    camLook.set(lx, ly, lz); camera.position.copy(camPos); shake(dt); camera.lookAt(camLook); camera.rotateZ(-C.r * 0.3);
  }

  /* ---------- joining the game: the same buttons as everywhere else ---------- */
  const mine = () => !!pl && game.inPlane === pl, busy = () => S.k !== '';
  wrap('updatePed', (next: any) => function(this: any){ if (S.k === 'jet') return 0; const v = next.apply(this, arguments), s = spot(); if (s) setPrompt((touch() ? 'F' : keyName('use')) + ' · ' + s.label); return v; });
  wrap('useAction', (next: any) => function(this: any){
    if (game.state === 'play'){ if (busy()){ skip(); return; } const s = spot(); if (s){ if (s.src === 'own') board(); else take(s.src, s.ref); return; } } return next.apply(this, arguments); });
  wrap('updatePlane', (next: any) => function(this: any, dt: number){ return mine() ? step(dt) : next.apply(this, arguments); });
  wrap('planeCam', (next: any) => function(this: any, dt: number){ return mine() ? cam(dt) : next.apply(this, arguments); });
  wrap('exitPlane', (next: any) => function(this: any){ if (mine()){ if (busy()) skip(); else leave(); return; } return next.apply(this, arguments); });
  wrap('resetCar', (next: any) => function(this: any){ if (busy()) return; if (mine()){ fresh(); return; } return next.apply(this, arguments); });
  // N (or your own key for it) moves the wheels. In the airliner nobody else hears it: N is a second key for the boost
  addEventListener('keydown', e => { if (!mine() || game.rebinding || game.state !== 'play' || e.target && /^(INPUT|TEXTAREA)$/.test((e.target as any).tagName) || LG.keyCode(e.code) !== 'KeyN') return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) gearKey(); }, true);
  { const b = document.querySelector('#touch [data-af=jgear]'); if (b) b.addEventListener('pointerdown', () => { if (mine()) gearKey(); }); }
  addEventListener('pointerdown', () => { if (busy()) skip(); });
  let padWas = false; function pad(){ if (!PAD.on || !navigator.getGamepads) return; let on = false; for (const g of navigator.getGamepads()) if (g && g.connected){ on = !!g.buttons[14] && g.buttons[14].pressed; break; } if (on && !padWas) gearKey(); padWas = on; }
  // an empty airliner is solid: people and cars go round its body (a thin capsule, so you can walk under the wings)
  COLLIDE_FNS.push((c: any, r: number) => {
    if (!pl || inside || S.k || pl.crash > 0 || Math.abs((c.y || 0) - pl.y) > 3) return 0; const s = Math.sin(pl.h), k = Math.cos(pl.h), dx = c.x - pl.x, dz = c.z - pl.z; if (dx * dx + dz * dz > 400) return 0;
    const f = clamp(dx * s + dz * k, -12, 12), ex = dx - s * f, ez = dz - k * f, d = Math.hypot(ex, ez), m = 1.55 + r; if (d >= m || d < 1e-4) return 0; c.x += ex / d * (m - d); c.z += ez / d * (m - d); const vn = (c.vx || 0) * ex / d + (c.vz || 0) * ez / d; if (vn < 0){ c.vx -= vn * ex / d * 1.2; c.vz -= vn * ez / d * 1.2; } return Math.max(0, -vn);
  });
  MAP_DRAWERS.push({ mini(g: any, s: number){ if (!pl || inside || S.k) return; g.fillStyle = '#5ef2ff'; g.beginPath(); g.arc(pl.x, pl.z, 7 / s, 0, PI * 2); g.fill(); }, places(add: any){ if (pl && !inside && !S.k) add({ id: 'liner', kind: 'air', ic: 'plane', col: '#5ef2ff', x: pl.x, z: pl.z, name: 'Airliner', what: 'The big passenger jet you can fly', imp: 48, k0: 0.1, lk: 0.3 }); } } as any);
  onHook('frame', (_real: number, dt: number) => {
    if (dark > 0 && --dark === 0) acFade(0, 0.45); COCK.check();   // the crash camera or a photo took you out of the cockpit: the dial comes back
    if (!pl && !gone.length && !S.k && OFF.C.t > 5) return;
    if (S.k === 'jet' && game.state === 'play') sceneStep(dt);   // here, so the jet moves once before its camera looks at it
    OFF.chuteStep(dt); if (game.state === 'play' && inside && mine()) pad();
    if (inside && !mine() || S.k === 'ground' && !mine()){ if (S.k) remove(); else stand(); }   // something else took you out of it
    if ((stay -= dt) > 0) return; stay = 0.4; runway(); const f = LG.focus(); if (!f) return;
    if (pl && !inside && !S.k){ ground(pl.x, pl.z, pl.y); pose(pl, 0); if (Math.hypot(f.x - pl.x, f.z - pl.z) > 900) dropLiner(); }
    if (!inside && !S.k && game.inPlane !== planes[0]) for (let i = gone.length - 1; i >= 0; i--) if (Math.hypot(f.x - gone[i].x, f.z - gone[i].z) > 400) putBack(gone[i]);
  });
  onHook('start', () => { if (dark > 0){ dark = 0; acFade(0, 0); } if (pl || S.k || gone.length){ const P = pl; if (P && game.inPlane === P) game.inPlane = null; const foot = game.onFoot, vis = game.ped.mesh.visible; remove(); game.onFoot = foot; game.ped.mesh.visible = vis; } });

  const liner: Liner = { get pl(){ return pl; }, get active(){ return inside && mine() && !S.k; }, get evac(){ return S.k !== ''; }, take, leave, respawn, remove, fit: COCK.fit };
  provide({ liner });
}
