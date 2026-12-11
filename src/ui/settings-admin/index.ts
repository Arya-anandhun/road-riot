// @ts-nocheck — converted from src/legacy/710-G-settings-admin-abuse.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, SET, clamp, game, keys, lerp, onHook, raw, saveSet, store, wrap, wrapA } from '@core';

/** boots exactly where src/legacy/710-G-settings-admin-abuse.js used to run (src/modules/index.ts) */
export const slot = '710-G-settings-admin-abuse';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly ABUSE: any;
    readonly ABUSE_EV: any;
    readonly ABUSE_POW: any;
    readonly abuseOn: any;
    abuseSend: any;
    abuseEnd: any;
    abusePower: any;
    abuseSpawn: any;
    renderAbuse: any;
  }
}

export function init(): void {
  const { scene, groundAt, makeCar, newCar, freeObj, CARS, TRAFFIC_SPECS, syncMesh, COLORS, parked, focus, hurtCop,
    GIVERS, isTouch, blip, banner, addCash, setHeat, inBuilding, openMenu, adminLog, netRemotes, emitSparks,
    damageCar, keyName, menuSec, AFC } = LG;
  provide({ get ABUSE(){ return ABUSE; }, get ABUSE_EV(){ return ABUSE_EV; }, get ABUSE_POW(){ return ABUSE_POW; },
    get abuseOn(){ return abuseOn; }, abuseSend, abuseEnd, abusePower, abuseSpawn, renderAbuse });
  // ---
  /*@@JS_G@@*/

  /* ================= settings: field of view, km/h or mph, volumes, colour-blind mode, pausing on phones ================= */
  // SET (the settings) and saveSet() are in src/core/settings.ts
  // colour-blind mode: police flash amber and blue (instead of red and blue), and the mission markers use colours that stay
  // easy to tell apart for every kind of colour blindness
  const CB_COLS = [0xe69f00, 0x56b4e9, 0x009e73, 0xf0e442, 0xcc79a7, 0xd55e00, 0x0072b2];
  function applyCB(){
    GIVERS.forEach((g, i) => { if (g.color0 === undefined) g.color0 = g.color; g.color = SET.cb ? CB_COLS[i % CB_COLS.length] : g.color0;
      const u = g.beacon && g.beacon.userData; if (u){ u.ring.material.color.setHex(g.color); u.beam.material.color.setHex(g.color); } });
  }
  $('setFov').oninput = () => { SET.fov = +$('setFov').value; saveSet(); LG.renderSettings(); };
  $('setVol').oninput = () => { SET.vol = +$('setVol').value / 100; saveSet(); LG.renderSettings(); if (game.AB) game.AB.out.gain.value = 0.95 * SET.vol; };
  $('setMusic').oninput = () => { SET.music = +$('setMusic').value / 100; saveSet(); LG.renderSettings(); };
  $('setUnits').onclick = () => { SET.mph = !SET.mph; saveSet(); LG.renderSettings(); };
  $('setCB').onclick = () => { SET.cb = !SET.cb; saveSet(); applyCB(); LG.renderSettings(); };
  $('setFew').onclick = () => { SET.few = !SET.few; saveSet(); LG.renderSettings(); };   // group AG
  document.body.classList.toggle('agFew', !!SET.few);
  $('setBtn').onclick = () => menuSec('setSec');
  applyCB();
  // phones: pause when a call comes in, you switch apps, lock the screen or turn the phone upright
  addEventListener('visibilitychange', () => { if (document.hidden && game.state === 'play') openMenu(); });
  addEventListener('pagehide', () => { if (game.state === 'play') openMenu(); });
  const checkUpright = () => { if (isTouch && innerHeight > innerWidth && game.state === 'play' && !AFC.upright) openMenu(); };
  addEventListener('orientationchange', () => setTimeout(checkUpright, 250)); addEventListener('resize', checkUpright);
  /* ================= admin abuse: wild events for everyone online, world chaos, and powers just for the admin =================
     Only the admin can start these (the console needs the secret password). Events also go to everyone who has the game
     open on the claude.ai page: the room only lets the game's owner send them, so other players can't fake them. */
  const ABUSE = { t: {}, all: store.get('roadRiot.abuseAll') !== '0', fly: false, fast: false, invis: false, hooked: false, list: [], disco: null, flood: null, tornado: null };
  const ABUSE_EV = {
    meteor: { name: 'Meteor shower', who: 'all', dur: 40 },
    money: { name: 'Money rain', who: 'all', dur: 30 },
    lowgrav: { name: 'Low gravity', who: 'all', dur: 45 },
    giant: { name: 'Giant cars', who: 'all', dur: 45 },
    disco: { name: 'Disco night', who: 'all', dur: 60 },
    carrain: { name: 'Raining cars', who: 'chaos', dur: 30 },
    flood: { name: 'Flood the city', who: 'chaos', dur: 50 },
    copcars: { name: 'All traffic police', who: 'chaos', dur: 45 },
    tornado: { name: 'Tornado', who: 'chaos', dur: 45 },
  };
  const ABUSE_POW = { fly: 'Flying car', fast: 'Super speed', invis: 'Invisible', tank: 'Drive a tank' };
  const abuseOn = k => (ABUSE.t[k] || 0) > 0;
  const abuseFocus = () => game.player || game.onFoot ? focus() : { x: 0, z: 0, y: 0, h: 0 };
  // start an event here (and send it to everyone online if that's switched on)
  function abuseStart(ev, from){
    const E = ABUSE_EV[ev]; if (!E) return;
    ABUSE.t[ev] = E.dur;
    if (ev === 'lowgrav') game.GRAV = 2.6;
    if (ev === 'disco'){ ABUSE.discoDay = game.dayT; game.WX.clock = false; game.dayT = 0.94; game.skyTimer = 0; }
    if (ev === 'flood') ABUSE.floodLv = ABUSE.floodLv || 0;
    if (ev === 'tornado'){ const f = abuseFocus(), a = Math.random() * 6.28; ABUSE.tornado = { x: f.x + Math.sin(a) * 120, z: f.z + Math.cos(a) * 120, h: a + Math.PI, mesh: makeTornado() }; }
    banner('ADMIN ABUSE!', (from ? from + ': ' : '') + E.name.toUpperCase(), 'var(--pink)'); blip(220, .3, 'sawtooth'); setTimeout(() => blip(330, .3, 'sawtooth'), 160);
  }
  function abuseSend(ev){
    abuseStart(ev);
    if (ABUSE.all && game.netLobby && game.netLobby.emit){ try { const r = game.netLobby.emit('admin', { ev, from: game.netName }); if (r && r.catch) r.catch(() => adminLog('Only the game owner can send events to everyone.', 'bad')); } catch(e){} }
  }
  function abuseEnd(ev){
    ABUSE.t[ev] = 0;
    if (ev === 'lowgrav') game.GRAV = 9.81;
    if (ev === 'giant') for (const c of [game.player, ...game.traffic, ...game.police, ...parked, ...[...netRemotes.values()].map(R => R.car)]) if (c && c.mesh) c.mesh.scale.setScalar(1);
    if (ev === 'disco'){ game.WX.clock = true; game.skyTimer = 0; if (ABUSE.disco){ freeObj(ABUSE.disco); ABUSE.disco = null; } }
    if (ev === 'flood' && ABUSE.flood){ freeObj(ABUSE.flood); ABUSE.flood = null; ABUSE.floodLv = 0; }
    if (ev === 'copcars') for (const c of game.traffic) if (c.abuseBar){ freeObj(c.abuseBar); c.abuseBar = null; }
    if (ev === 'tornado' && ABUSE.tornado){ freeObj(ABUSE.tornado.mesh); ABUSE.tornado = null; }
  }
  // shared shapes for falling things
  const abuseGeo = { rock: new THREE.IcosahedronGeometry(1.6, 0), coin: new THREE.CylinderGeometry(0.7, 0.7, 0.14, 16).rotateX(Math.PI / 2), note: new THREE.BoxGeometry(1.4, 0.04, 0.7), bar: new THREE.BoxGeometry(1.3, 0.22, 0.32), crater: new THREE.CircleGeometry(4, 20).rotateX(-Math.PI / 2) };
  const abuseMat = { rock: new THREE.MeshBasicMaterial({ color: 0xffa040 }), fire: new THREE.MeshBasicMaterial({ color: 0xff5a1a, transparent: true, opacity: 0.55, depthWrite: false }), coin: new THREE.MeshStandardMaterial({ color: 0xffd166, metalness: 0.8, roughness: 0.3, emissive: 0x553300 }), note: new THREE.MeshLambertMaterial({ color: 0x7ad48a, emissive: 0x113311 }), crater: new THREE.MeshBasicMaterial({ color: 0x15100c, transparent: true, opacity: 0.8, depthWrite: false }), red: new THREE.MeshBasicMaterial({ color: 0xff2a3a }), blue: new THREE.MeshBasicMaterial({ color: 0x2a6bff }) };
  function abuseThing(geo, mat, x, y, z, extra){ const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); scene.add(m); const o = Object.assign({ m, x, y, z, vx: 0, vy: 0, vz: 0, life: 20 }, extra); ABUSE.list.push(o); return o; }
  // push cars away from a blast
  function abuseBlast(x, z, r, k){
    for (const c of [game.player, ...game.traffic, ...game.police]){ if (!c || c === game.player && (game.onFoot || game.inPlane)) continue; const dx = c.x - x, dz = c.z - z, d = Math.hypot(dx, dz); if (d > r || d < 0.01) continue;
      const s = (1 - d / r) * k; c.vx += dx / d * s; c.vz += dz / d * s; c.vy = Math.max(c.vy || 0, s * 0.45); c.y = Math.max(c.y || 0, (c.gy || 0) + 0.05); if (c !== game.player){ c.hit = 3; c.spin = (Math.random() - .5) * 8; } }
    if (game.onFoot){ const d = Math.hypot(game.ped.x - x, game.ped.z - z); if (d < r){ game.ped.vy = 7; game.ped.vx = (game.ped.x - x) / (d || 1) * 8; game.ped.vz = (game.ped.z - z) / (d || 1) * 8; } }
    const f = abuseFocus(), d = Math.hypot(f.x - x, f.z - z); game.shake = Math.max(game.shake, clamp(1 - d / 80, 0, 0.9));
    for (const p of game.police) if (Math.hypot(p.x - x, p.z - z) < r * 0.6) hurtCop(p, 1.2, p.x - x, p.z - z, false);
  }
  function makeTornado(){
    const g = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ color: 0x8a8478, transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++){ const c = new THREE.Mesh(new THREE.CylinderGeometry(4 + i * 3.4, 2 + i * 3, 9, 18, 1, true), mat); c.position.y = 4.5 + i * 8.5; c.userData.spin = 1.5 + i * 0.4; g.add(c); }
    const dust = new THREE.Mesh(new THREE.CircleGeometry(22, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x6a5a48, transparent: true, opacity: 0.35, depthWrite: false })); dust.position.y = 0.1; g.add(dust);
    scene.add(g); return g;
  }
  function makeDisco(){
    const g = new THREE.Group(), ball = new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 1), new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.15, flatShading: true, emissive: 0x333333 }));
    g.add(ball); g.userData.ball = ball; g.userData.lights = [];
    for (const [i, col] of [0xff4fa3, 0x5ef2ff, 0xffd166, 0x9dff3a].entries()){ const L = new THREE.PointLight(col, 0.9, 55, 2); L.userData.a = i * Math.PI / 2; g.add(L); g.userData.lights.push(L); }
    scene.add(g); return g;
  }
  // a tank: a big slow car with a turret and tracks
  const TANK = { id: 'tank', name: 'Tank', max: 32, accel: 15, grip: 13, turn: 1.7, size: [3.3, 1.1, 6.2], cabin: [2.4, 0.6, 2.6, -0.4], tank: true, price: 0, desc: 'Admin only.' };
  function makeTank(){
    const m = makeCar(TANK, 0x4a5a32, 'player'), ud = m.userData, olive = new THREE.MeshLambertMaterial({ color: 0x55653a }), dark = new THREE.MeshLambertMaterial({ color: 0x23261c });
    const host = ud.bodyG || m, add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = true; host.add(o); return o; };
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.9, 1.0, 6.6), dark, s * 1.75, 0.5, 0);
    const tur = new THREE.Group(); tur.position.set(0, 1.9, -0.3); host.add(tur); ud.turret = tur;
    const t1 = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.45, 0.9, 16), olive); t1.castShadow = true; tur.add(t1);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 4.2, 10).rotateX(Math.PI / 2), olive); barrel.position.set(0, 0.15, 2.4); tur.add(barrel);
    return m;
  }
  function abusePower(k){
    if (k === 'tank'){
      if (game.onFoot || game.inPlane || game.inSpace || game.inRocket || !game.player){ adminLog('Get in a car on the ground first.', 'bad'); return; }
      const old = game.player; parked.push(old); old.vx = old.vz = 0;
      game.player = newCar(makeTank(), TANK); game.player.owned = false; Object.assign(game.player, { x: old.x + Math.cos(old.h) * 6, z: old.z - Math.sin(old.h) * 6, h: old.h }); syncMesh(game.player);
      banner('TANK!', keyName('zap') + ' fires the cannon', 'var(--gold)'); return;
    }
    ABUSE[k] = !ABUSE[k];
    if (k === 'invis' && game.player && game.player.mesh) game.player.mesh.visible = !ABUSE.invis;
    banner(ABUSE_POW[k].toUpperCase(), ABUSE[k] ? (k === 'fly' ? 'Hold Space to go up, Ctrl to go down' : 'ON') : 'OFF', 'var(--cyan)');
  }
  function abuseSpawn(id, drive){
    const spec = CARS.find(c => c.id === id || c.name.toLowerCase() === id) || TRAFFIC_SPECS.find(c => c.id === id) || (id === 'tank' ? TANK : null);
    if (!spec){ const near = CARS.filter(c => c.id.includes(id.replace(/\s+/g, '_')) || c.name.toLowerCase().includes(id)).slice(0, 12); adminLog('No car called ' + id + '. ' + (near.length ? 'Did you mean: ' + near.map(c => c.id).join(', ') : CARS.length + ' cars, e.g. ' + CARS.slice(0, 16).map(c => c.id).join(', ') + ', tank'), 'bad'); return false; }
    if (game.onFoot || game.inPlane || game.inSpace || game.inRocket || !game.player){ adminLog('Get in a car on the ground first.', 'bad'); return false; }
    if (spec === TANK){ abusePower('tank'); return true; }
    const c = newCar(makeCar(spec, COLORS[Math.floor(Math.random() * COLORS.length)], 'player'), spec); c.owned = false; c.fixed = true;
    Object.assign(c, { x: game.player.x + Math.cos(game.player.h) * 5, z: game.player.z - Math.sin(game.player.h) * 5, h: game.player.h }); syncMesh(c);
    if (drive){ const old = game.player; parked.push(old); old.vx = old.vz = 0; game.player = c; } else parked.push(c);
    return true;
  }
  // the tank's cannon: a shell that blows cars away where it lands
  const shells = [];
  wrap('fireBlaster', _fireBlaster => function(){
    if (!(game.player && game.player.spec && game.player.spec.tank && !game.onFoot)) return _fireBlaster();
    const h = game.player.h, m = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), abuseMat.rock); scene.add(m);
    shells.push({ m, x: game.player.x + Math.sin(h) * 4.5, y: (game.player.y || 0) + 2.1, z: game.player.z + Math.cos(h) * 4.5, vx: Math.sin(h) * 120 + game.player.vx, vy: 4, vz: Math.cos(h) * 120 + game.player.vz, life: 3 });
    game.shake = Math.max(game.shake, 0.35); blip(70, .3, 'sawtooth'); game.player.vx -= Math.sin(h) * 2; game.player.vz -= Math.cos(h) * 2;
  });
  function updateAbuse(dt){
    // hear events from the admin
    if (game.netLobby && !ABUSE.hooked && game.netLobby.on){ ABUSE.hooked = true; try { game.netLobby.on('admin', msg => { const d = msg && msg.data && msg.data.ev ? msg.data : msg; if (d && ABUSE_EV[d.ev]) abuseStart(d.ev, String(d.from || 'The admin').slice(0, 14)); }); } catch(e){} }
    const f = abuseFocus();
    for (const ev in ABUSE.t){ if (ABUSE.t[ev] > 0){ ABUSE.t[ev] -= dt; if (ABUSE.t[ev] <= 0) abuseEnd(ev); } }
    if (abuseOn('meteor') && Math.random() < dt * 2.6){ const a = Math.random() * 6.28, d = 15 + Math.random() * 110; abuseThing(abuseGeo.rock, abuseMat.rock, f.x + Math.sin(a) * d - 60, 160, f.z + Math.cos(a) * d - 40, { vx: 26, vy: -70, vz: 16, kind: 'meteor', life: 6 }); }
    if (abuseOn('money') && Math.random() < dt * 9){ const a = Math.random() * 6.28, d = Math.random() * 45, k = Math.random(); abuseThing(k < 0.5 ? abuseGeo.coin : k < 0.85 ? abuseGeo.note : abuseGeo.bar, k < 0.5 ? abuseMat.coin : k < 0.85 ? abuseMat.note : abuseMat.coin, f.x + Math.sin(a) * d, 45 + Math.random() * 20, f.z + Math.cos(a) * d, { vy: -9, kind: 'money', val: k < 0.5 ? 500 : k < 0.85 ? 2000 : 10000, spin: Math.random() * 6, life: 25 }); }
    if (abuseOn('carrain') && Math.random() < dt * 1.6){ const a = Math.random() * 6.28, d = 12 + Math.random() * 70, spec = TRAFFIC_SPECS[Math.floor(Math.random() * TRAFFIC_SPECS.length)], c = newCar(makeCar(spec, COLORS[Math.floor(Math.random() * COLORS.length)], 'traffic'), spec);
      Object.assign(c, { x: f.x + Math.sin(a) * d, z: f.z + Math.cos(a) * d, y: 70, h: Math.random() * 6.28 }); syncMesh(c); ABUSE.list.push({ car: c, kind: 'car', vy: 0, spinX: (Math.random() - .5) * 3, spinZ: (Math.random() - .5) * 3, life: 30 }); }
    for (let i = ABUSE.list.length - 1; i >= 0; i--){
      const o = ABUSE.list[i]; o.life -= dt;
      if (o.kind === 'car'){
        const c = o.car;
        if (c.y > 0.01){ o.vy -= game.GRAV * dt; c.y = Math.max(0, c.y + o.vy * dt); c.mesh.position.y = c.y; c.mesh.rotation.x += o.spinX * dt; c.mesh.rotation.z += o.spinZ * dt; c.mesh.position.x = c.x; c.mesh.position.z = c.z;
          if (c.y <= 0){ c.mesh.rotation.x = 0; c.mesh.rotation.z = Math.PI * (Math.random() < 0.3); emitSparks(c.x, 0.6, c.z, 14); blip(90, .25, 'sawtooth'); abuseBlast(c.x, c.z, 9, 10); damageCar(c, 0.6, 0, 1); } }
        if (game.player && !game.onFoot && Math.hypot(game.player.x - c.x, game.player.z - c.z) < 3.4 && c.y < 2){ const dx = game.player.x - c.x, dz = game.player.z - c.z, d = Math.hypot(dx, dz) || 1; game.player.x = c.x + dx / d * 3.4; game.player.z = c.z + dz / d * 3.4; }
        if (o.life <= 0){ freeObj(c.mesh); ABUSE.list.splice(i, 1); }
        continue;
      }
      o.vy -= (o.kind === 'money' ? 0 : game.GRAV * 0.4) * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      if (o.kind === 'money'){ o.spin += dt * 4; o.m.rotation.set(o.kind === 'money' ? Math.sin(o.spin) * 0.6 : 0, o.spin, 0); if (o.y < 0.5){ o.y = 0.5; o.vy = 0; }
        if (Math.hypot(f.x - o.x, f.z - o.z) < 3.2 && o.y < 3){ addCash(o.val); blip(1400, .08, 'triangle'); o.life = 0; } }
      if (o.kind === 'meteor'){ if (Math.random() < 0.6) emitSparks(o.x, o.y, o.z, 1); o.m.rotation.x += dt * 4;
        if (o.y < 1){ abuseBlast(o.x, o.z, 16, 22); emitSparks(o.x, 1, o.z, 40); blip(55, .5, 'sawtooth'); const cr = new THREE.Mesh(abuseGeo.crater, abuseMat.crater); cr.position.set(o.x, 0.07, o.z); scene.add(cr); ABUSE.list.push({ m: cr, kind: 'crater', x: o.x, y: 0.07, z: o.z, vx: 0, vy: 0, vz: 0, life: 25 }); o.life = 0; } }
      if (o.kind === 'shell') {}
      o.m.position.set(o.x, o.y, o.z);
      if (o.kind === 'crater'){ o.vy = 0; o.y = 0.07; }
      if (o.life <= 0){ scene.remove(o.m); ABUSE.list.splice(i, 1); }
    }
    // tank shells
    for (let i = shells.length - 1; i >= 0; i--){ const s = shells[i]; s.life -= dt; s.vy -= game.GRAV * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.m.position.set(s.x, s.y, s.z);
      let hit = s.y <= 0.3 || inBuilding(s.x, s.z, s.y); for (const c of [...game.traffic, ...game.police, ...parked]) if (!hit && Math.hypot(c.x - s.x, c.z - s.z) < 2.6 && s.y < 3) hit = true;
      if (hit || s.life <= 0){ abuseBlast(s.x, s.z, 14, 24); emitSparks(s.x, Math.max(1, s.y), s.z, 36); blip(60, .45, 'sawtooth'); scene.remove(s.m); s.m.geometry.dispose(); shells.splice(i, 1); } }
    // giant cars
    // (your own car stays normal size so the camera still works; everyone else's grows)
    if (abuseOn('giant')) for (const c of [...game.traffic, ...game.police, ...[...netRemotes.values()].map(R => R.car)]) if (c && c.mesh && c.mesh.scale.x !== 2.6) c.mesh.scale.setScalar(2.6);
    // disco night: spinning mirror ball and colour lights above you
    if (abuseOn('disco')){ game.dayT = 0.94; if (!ABUSE.disco) ABUSE.disco = makeDisco(); const D = ABUSE.disco; D.position.set(f.x, (f.y || 0) + 16, f.z); D.userData.ball.rotation.y += dt * 1.5;
      D.userData.lights.forEach((L, i) => { const a = game.time * 2 + L.userData.a; L.position.set(Math.sin(a) * 14, -8 + Math.sin(game.time * 3 + i) * 3, Math.cos(a) * 14); L.intensity = 0.8 + Math.sin(game.time * 8 + i * 2) * 0.45; });
      if (game.actx && !game.muted && Math.floor(game.time * 2.2) !== ABUSE.beat){ ABUSE.beat = Math.floor(game.time * 2.2); blip(ABUSE.beat % 4 === 0 ? 60 : 120, .08, 'square'); } }
    // flood: water rises over the city, cars wade through it
    if (abuseOn('flood') || ABUSE.flood){
      const target = abuseOn('flood') && ABUSE.t.flood > 6 ? 1.3 : 0; ABUSE.floodLv = lerp(ABUSE.floodLv || 0, target, 1 - Math.exp(-0.35 * dt));
      if (!ABUSE.flood){ ABUSE.flood = new THREE.Mesh(new THREE.PlaneGeometry(1100, 1100).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x1f4a5e, transparent: true, opacity: 0.62, roughness: 0.15, metalness: 0.1, depthWrite: false })); scene.add(ABUSE.flood); }
      ABUSE.flood.position.set(0, ABUSE.floodLv - 0.05, 0);
      const wade = clamp(ABUSE.floodLv / 1.3, 0, 1);
      // only a car down in the water wades: flying or jumping above it keeps its speed
      if (game.player && !game.onFoot && !game.inPlane && Math.abs(game.player.x) < 550 && Math.abs(game.player.z) < 550 && (game.player.y || 0) < ABUSE.floodLv + 0.4){ game.player.vx *= Math.exp(-0.9 * wade * dt); game.player.vz *= Math.exp(-0.9 * wade * dt); if (Math.hypot(game.player.vx, game.player.vz) > 8 && Math.random() < wade * dt * 20) emitSparks(game.player.x, 0.6, game.player.z, 2); }
      if (!abuseOn('flood') && ABUSE.floodLv < 0.03){ freeObj(ABUSE.flood); ABUSE.flood = null; }
    }
    // all traffic turns into police (flashing light bars)
    if (abuseOn('copcars')) for (const c of game.traffic){ if (!c.abuseBar){ const g = new THREE.Group(); g.add(new THREE.Mesh(abuseGeo.bar, abuseMat.red)); const b = new THREE.Mesh(abuseGeo.bar, abuseMat.blue); g.add(b); g.children[0].position.x = -0.35; b.position.x = 0.35; g.children[0].scale.x = b.scale.x = 0.5; c.mesh.add(g); g.position.y = 2.05; c.abuseBar = g; }
      const on = (game.time * 6 + c.x) % 2 < 1; c.abuseBar.children[0].visible = on; c.abuseBar.children[1].visible = !on; }
    // tornado: wanders toward you, lifts and flings cars
    const T = ABUSE.tornado;
    if (T){ const dx = f.x - T.x, dz = f.z - T.z, d = Math.hypot(dx, dz); T.h += wrapA(Math.atan2(dx, dz) + Math.sin(game.time * 0.7) * 0.8 - T.h) * dt * 0.6; T.x += Math.sin(T.h) * 9 * dt; T.z += Math.cos(T.h) * 9 * dt;
      T.mesh.position.set(T.x, 0, T.z); T.mesh.children.forEach(c => { if (c.userData.spin) c.rotation.y += c.userData.spin * dt * 3; });
      for (const c of [game.player, ...game.traffic, ...game.police]){ if (!c || c === game.player && (game.onFoot || game.inPlane)) continue; const ex = c.x - T.x, ez = c.z - T.z, e = Math.hypot(ex, ez); if (e > 26) continue;
        const k = 1 - e / 26; c.vx += (-ez / (e || 1) * 26 - ex / (e || 1) * 6) * k * dt; c.vz += (ex / (e || 1) * 26 - ez / (e || 1) * 6) * k * dt; if (Math.random() < k * dt * 3){ c.vy = 10 + k * 14; c.y = (c.gy || 0) + 0.1; if (c !== game.player){ c.hit = 3; c.spin = 9; } } }
      if (d < 30) game.shake = Math.max(game.shake, 0.25); }
    // powers
    if (ABUSE.invis && game.heat > 0) setHeat(0);
    if (ABUSE.invis && game.player && game.player.mesh && game.player.mesh.visible && !game.onFoot) game.player.mesh.visible = false;
  }
  // flying car and super speed act right after the car has moved
  onHook('play', (dt, speed) => {
    if (!game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket || game.inSurface) return;
    if (ABUSE.fast && keys.gas){ const h = game.player.h, v = Math.hypot(game.player.vx, game.player.vz); if (v < 140){ game.player.vx += Math.sin(h) * 60 * dt; game.player.vz += Math.cos(h) * 60 * dt; } }
    if (ABUSE.fly){
      const up = keys.hand ? 1 : raw.ControlLeft || raw.ControlRight ? -1 : 0, g = groundAt(game.player.x, game.player.z);
      game.player.vy = up * 14; game.player.y = Math.max(g, (game.player.y || 0) + up * 14 * dt + game.GRAV * dt * dt); game.player.gy = g;
      if (game.player.y > g + 0.5){ const steer = (keys.left ? 1 : 0) - (keys.right ? 1 : 0) + (game.padSteer || 0); game.player.h += steer * 1.6 * dt;
        const vF = game.player.vx * Math.sin(game.player.h) + game.player.vz * Math.cos(game.player.h), want = keys.gas ? Math.max(vF, 0) + 30 * dt : keys.brake ? vF - 30 * dt : vF * Math.exp(-0.4 * dt);
        const V = clamp(want, -20, ABUSE.fast ? 140 : 70); game.player.vx = Math.sin(game.player.h) * V; game.player.vz = Math.cos(game.player.h) * V; syncMesh(game.player); }
    }
  });
  onHook('frame', realDt => updateAbuse(realDt));
  // the admin abuse buttons in the console
  function renderAbuse(){
    const el = $('abusePanel'); if (!el) return; el.textContent = '';
    if (!game.adminOk){ el.hidden = true; return; } el.hidden = false;
    const group = (title, keysList, fn, isOn) => {
      const h = document.createElement('div'); h.className = 'abHead'; h.textContent = title; el.append(h);
      const row = document.createElement('div'); row.className = 'abRow';
      for (const [k, name] of keysList){ const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (isOn && isOn(k) ? ' on' : ''); b.textContent = name; b.onclick = () => { fn(k); renderAbuse(); }; row.append(b); }
      el.append(row);
    };
    group('Events for everyone', Object.entries(ABUSE_EV).filter(([, E]) => E.who === 'all').map(([k, E]) => [k, E.name]), abuseSend, abuseOn);
    group('World chaos', Object.entries(ABUSE_EV).filter(([, E]) => E.who === 'chaos').map(([k, E]) => [k, E.name]), abuseSend, abuseOn);
    group('Powers for me', Object.entries(ABUSE_POW), abusePower, k => ABUSE[k] === true);
    const lab = document.createElement('label'); lab.className = 'abAll'; const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = ABUSE.all;
    cb.onchange = () => { ABUSE.all = cb.checked; store.set('roadRiot.abuseAll', cb.checked ? '1' : '0'); };
    lab.append(cb, ' Send events to everyone online (only you, the game owner, can)'); el.append(lab);
    const stop = document.createElement('button'); stop.type = 'button'; stop.className = 'pill'; stop.textContent = 'Stop all events'; stop.onclick = () => { for (const k in ABUSE.t) if (ABUSE.t[k] > 0) abuseEnd(k); renderAbuse(); }; el.append(stop);
  }
}
