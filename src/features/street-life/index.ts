// @ts-nocheck — converted from src/legacy/280-B-street-life-witnesses.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, MAP_DRAWERS, MARK_FINDERS, ST, api, clamp, define, fmtR, game, lerp, onHook, wrapA } from '@core';

/** boots exactly where src/legacy/280-B-street-life-witnesses.js used to run (src/modules/index.ts) */
export const slot = '280-B-street-life-witnesses';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly SL: any;
    readonly SL_BLOCK: any;
    slSay: any;
    slVol: any;
    slVoice: any;
    slHorn: any;
    slPhoneOn: any;
    slRole: any;
    readonly SLCAM: any;
    slNote: any;
    slRaise: any;
    slCrime: any;
    readonly SLS: any;
    slSeenBy: any;
    slSearchTarget: any;
    slHeliAim: any;
    slSearch: any;
    slEvadeLabel: any;
    slMinimap: any;
    slTgt: any;
  }
}

export function init(): void {
  const { nearestRoad, GFX_HIGH, HDR, scene, camera, shopSigns, makeLabel, makeBeacon, makeCar, glowTex, newCar,
    freeObj, CARS, SEDAN, AUTO, makePerson, animPerson, collideWorld, syncMesh, focus, SHIRTS, peds, roadblocks,
    chase, garageSpot, roadPoint, spawnRunner, stepRunner, toBus, sfxOsc, sfxNoise, blip, banner, addCash, setHeat,
    toast, dispatchMsg, mm, lineClear, copTarget, mergeGeos, addStyle, smokePool, emitSparks, keyCode, addXP } = L;
  define({ slHorn: slHornBase, slCrime: slCrimeBase, slPlayerHorn: slPlayerHornBase });   // wrappable: wrap('slHorn', next => …)
  provide({ get SL(){ return SL; }, get SL_BLOCK(){ return SL_BLOCK; }, slSay, slVol, slVoice, slHorn, slPhoneOn,
    slRole, get SLCAM(){ return SLCAM; }, slNote, slRaise, slCrime, get SLS(){ return SLS; }, slSeenBy,
    slSearchTarget, slHeliAim, slSearch, slEvadeLabel, slMinimap, slTgt });
  // ---
  /*@@JS_B@@*/
  // ================= group B: street life, street events, the police search circle, witnesses and CCTV =================
  const SL = { bubbles: [], tex: new Map(), shoutT: 0, filmCD: 6, argueT: 20, lastV: 0, hitCD: 0, calls: [], noteT: 0, hornCD: 0, beat: 0, beatN: 0, crimeSet: false, shutT: 0, ledT: 0, ledOn: false };
  var SL_BLOCK = [];   // spots traffic stops for (the wedding parade, the festival crowd, a broken-down auto)
  const slPick = a => a[Math.floor(Math.random() * a.length)];
  const slHash = i => { const v = Math.sin(i * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); };
  const SL_SHOUT = ['Hey!', 'Paathu po!', 'Slow down!', 'Aiyyo!', 'Dei!', 'Careful!', 'Watch it!'];
  const SL_HONK = ['BEEP BEEP!', 'Move!', 'Poda!', 'Come on!', 'Oi! Move it!', 'Honk honk!'];
  const SL_FILM = ['Wow!', 'Filming this!', 'Semma!', 'Did you see that?!', 'So cool!'];
  const SL_ARGUE = ['Enna da?!', 'Nee po!', 'My spot!', 'I was first!', 'Aiyo!', 'No way!', 'Seri seri!', 'Look here!'];

  // ---- speech bubbles: a small pool of sprites; each line of text is drawn once and kept ----
  function slBubbleTex(text, col){
    const key = text + '|' + (col || ''); let t = SL.tex.get(key); if (t) return t;
    const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d');
    g.font = '700 38px Teko, "Arial Narrow", sans-serif';
    const w = Math.min(244, g.measureText(text).width + 34), x0 = 128 - w / 2, y0 = 8, y1 = 74, r = 16;
    g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(x0 + w - r, y0); g.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); g.lineTo(x0 + w, y1 - r); g.quadraticCurveTo(x0 + w, y1, x0 + w - r, y1);
    g.lineTo(140, y1); g.lineTo(122, 104); g.lineTo(116, y1); g.lineTo(x0 + r, y1); g.quadraticCurveTo(x0, y1, x0, y1 - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0, y0, x0 + r, y0); g.closePath();
    g.fillStyle = col || '#fffaf0'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#1a0f2e'; g.stroke();
    g.fillStyle = '#1a0f2e'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 128, 44, 228);
    t = new THREE.CanvasTexture(c); SL.tex.set(key, t); return t;
  }
  for (let i = 0; i < 12; i++){ const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: slBubbleTex('...'), transparent: true, depthWrite: false, depthTest: false, fog: false })); s.center.set(0.5, 0); s.visible = false; s.renderOrder = 6; scene.add(s); SL.bubbles.push({ s, life: 0, age: 0, o: null, y: 2.25 }); }
  // o is anything with x, z (and y): a person, a traffic car, a bike
  function slSay(o, text, dur, col, y){
    if (!o) return; const f = focus(); if (f && Math.hypot(o.x - f.x, o.z - f.z) > 140) return;
    const b = SL.bubbles.find(b => b.o === o && b.life > 0) || SL.bubbles.find(b => b.life <= 0) || SL.bubbles.reduce((a, b) => a.life < b.life ? a : b);
    b.o = o; b.life = dur || 2; b.age = 0; b.y = y || 2.25; b.s.material.map = slBubbleTex(text, col); b.s.visible = true;
  }
  function slBubbles(dt){
    for (const b of SL.bubbles){ if (b.life <= 0) continue; b.life -= dt; b.age += dt;
      if (b.life <= 0 || !b.o || b.o.gone){ b.life = 0; b.s.visible = false; b.o = null; continue; }
      const k = Math.min(1, b.age * 7) * Math.min(1, b.life * 5), sc = 2.9 * (0.55 + 0.45 * k);
      b.s.scale.set(sc, sc * 112 / 256, 1); b.s.material.opacity = Math.min(1, k * 1.2);
      b.s.position.set(b.o.x, (b.o.y || 0) + b.y + Math.sin(b.age * 6) * 0.04, b.o.z);
    }
  }

  // ---- sounds: a shout, car horns, drums and a pipe tune ----
  function slVol(x, z, range){ if (!game.actx || game.muted) return 0; return clamp(1 - Math.hypot(x - camera.position.x, z - camera.position.z) / range, 0, 1); }
  function slOut(v){ const o = game.actx.createGain(); o.gain.value = v; toBus(o, 0.12); return o; }
  function slVoice(x, z, hi){
    const v = slVol(x, z, 70); if (v < 0.03) return;
    const t = game.actx.currentTime + 0.01, out = slOut(v), bp = game.actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = hi ? 1400 : 1000; bp.Q.value = 1.4; bp.connect(out);
    const base = (hi ? 290 : 190) * (0.9 + Math.random() * 0.25), o = game.actx.createOscillator(), g = game.actx.createGain();
    o.type = 'sawtooth'; o.frequency.setValueAtTime(base, t); o.frequency.linearRampToValueAtTime(base * 1.5, t + 0.07); o.frequency.linearRampToValueAtTime(base * 0.75, t + 0.3);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.02); g.gain.setValueAtTime(0.5, t + 0.18); g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    o.connect(g); g.connect(bp); o.start(t); o.stop(t + 0.4);
  }
  function slHorn(...a){ return api.slHorn.apply(this, a); }   // wrappable: wrap('slHorn', next => …)
  function slHornBase(x, z, auto, mine){
    const v = mine ? 1 : slVol(x, z, 150); if (v < 0.03) return;
    const t = game.actx.currentTime + 0.01, out = slOut(v * 0.8), lp = game.actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.connect(out);
    const fr = auto ? [640, 720] : [392, 494];
    for (let k = 0; k < (auto ? 2 : 1); k++) for (const f of fr){ const o = game.actx.createOscillator(), g = game.actx.createGain(), t0 = t + k * 0.19, L_ = auto ? 0.13 : 0.42;
      o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(0.07, t0 + 0.015); g.gain.setValueAtTime(0.07, t0 + L_); g.gain.exponentialRampToValueAtTime(0.0001, t0 + L_ + 0.05);
      o.connect(g); g.connect(lp); o.start(t0); o.stop(t0 + L_ + 0.08); }
  }
  function slClick(x, z){ const v = slVol(x, z, 40); if (v < 0.05) return; const t = game.actx.currentTime + 0.005, out = slOut(v * 0.5); sfxOsc('square', 2600, t, 0.03, 0.05, out); sfxNoise('highpass', 4000, 0.7, t + 0.02, 0.05, 0.05, out); }
  function slMusic(dt, x, z, wed){
    SL.beat -= dt; if (SL.beat > 0) return; SL.beat = Math.max(0, SL.beat) + (wed ? 0.27 : 0.19); const n = SL.beatN++;
    const v = slVol(x, z, 150); if (v < 0.03) return;
    const t = game.actx.currentTime + 0.02, out = slOut(v);
    const drum = wed ? [1, 0, 1, 1, 0, 1, 0, 1] : [1, 1, 0, 1, 1, 0, 1, 1];
    if (drum[n % 8]){ sfxOsc('sine', n % 4 ? 150 : 95, t, 0.2, 0.45, out, 0.002, 60); sfxNoise('bandpass', 2200, 1.2, t, 0.05, 0.1, out); }
    if (wed && n % 2 === 0){ const tune = [0, 2, 4, 7, 4, 2, 4, 0, 7, 9, 7, 4, 2, 4, 2, 0], f = 440 * Math.pow(2, tune[(n / 2) % 16] / 12), lp = game.actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.connect(out);
      sfxOsc('sawtooth', f, t, 0.5, 0.05, lp, 0.03); sfxOsc('square', f * 1.004, t, 0.5, 0.025, lp, 0.03); }
    if (!wed && n % 8 === 0){ sfxOsc('sine', 1568, t, 0.7, 0.05, out, 0.002); sfxOsc('sine', 2352, t, 0.45, 0.025, out, 0.002); }   // temple bell
  }

  // ---- phones: people film you, or call the police ----
  const SL_PHONES = [];
  {
    const body = new THREE.BoxGeometry(0.075, 0.14, 0.014), bm = new THREE.MeshBasicMaterial({ color: 0x14121a }), sm = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x9fe8ff).multiplyScalar(HDR * 0.7) });
    for (let i = 0; i < 8; i++){
      const g = new THREE.Group(); g.add(new THREE.Mesh(body, bm)); const sc = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.115), sm); sc.position.z = -0.008; sc.rotation.y = Math.PI; g.add(sc);
      const fl = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); fl.scale.setScalar(0.6); fl.position.set(0.02, 0.05, 0.04); fl.visible = false; g.add(fl);
      g.userData.flash = fl; SL_PHONES.push(g);
    }
  }
  function slPhoneOn(p, how){
    if (!p.slPhone){ const g = SL_PHONES.find(g => !g.parent); if (!g) return; p.m.add(g); p.slPhone = g; }
    const g = p.slPhone; g.userData.flash.visible = false;
    if (how === 'film'){ g.position.set(0, 1.58, 0.56); g.rotation.set(0.1, 0, 0); } else { g.position.set(0.15, 1.76, 0.04); g.rotation.set(0, Math.PI / 2, 0.15); }
  }
  function slPhoneOff(p){ if (p.slPhone){ p.m.remove(p.slPhone); p.slPhone.userData.flash.visible = false; p.slPhone = null; } }
  // street people can stop for a while: to film you ('film'), to call the police ('call') or to argue ('argue')
  function slRole(p, role, dur){ if (p.slRole) slEndRole(p); p.slRole = role; p.stay = dur; p.slT = 0; p.slPh = Math.random(); p.slLine = 0; }
  function slEndRole(p){ slPhoneOff(p); p.slRole = null; p.stay = 0; p.slMate = null; }
  function slPose(p, f, dt){
    const ud = p.m.userData, A = ud.arms; p.slT += dt;
    if (p.slRole === 'film'){
      p.m.rotation.y = Math.atan2(f.x - p.x, f.z - p.z);
      A.forEach((a, i) => { a.rotation.x = -1.45; a.rotation.z = i ? -0.32 : 0.32; a.userData.knee.rotation.x = -0.45; });
      const fl = p.slPhone && p.slPhone.userData.flash, on = (p.slT + p.slPh) % 1.3 < 0.09;
      if (fl){ if (on && !fl.visible) slClick(p.x, p.z); fl.visible = on; }
    } else if (p.slRole === 'call'){
      A[1].rotation.x = -1.25; A[1].rotation.z = -0.45; A[1].userData.knee.rotation.x = -2.3;
    } else if (p.slRole === 'argue'){
      const m = p.slMate; if (m) p.m.rotation.y = Math.atan2(m.x - p.x, m.z - p.z);
      const s = Math.sin(p.slT * 7 + p.slPh * 3);
      A[0].rotation.x = -0.9 + s * 0.5; A[1].rotation.x = -0.6 - s * 0.6; A[0].userData.knee.rotation.x = -0.9; A[1].userData.knee.rotation.x = -0.6; ud.root.position.y = Math.abs(s) * 0.03;
      if ((p.slLine -= dt) <= 0){ p.slLine = 1.6; slSay(p, slPick(SL_ARGUE), 1.3, p.slPh > 0.5 ? '#ffe2c8' : '#e2f2ff'); slVoice(p.x, p.z, p.slPh > 0.5); }
    }
  }
  // people film you after a crash or a big stunt near them
  function slFilm(f){
    if (SL.filmCD > 0 || game.mode !== 'free' || !f) return; SL.filmCD = 7; let n = 0;
    for (const p of peds){
      if (n >= 3) break; if (!p.on || p.ko > 0 || p.slRole || !p.m.visible || p.dodge > 0) continue;
      const d = Math.hypot(p.x - f.x, p.z - f.z); if (d > 50 || d < 5) continue;
      slRole(p, 'film', 5 + Math.random() * 2); slPhoneOn(p, 'film'); if (!n) slSay(p, slPick(SL_FILM), 2, '#fff2b0'); n++;
    }
  }
  // two people stop on a street corner and argue
  function slArgue(f){
    const free = peds.filter(p => p.on && p.m.visible && !(p.ko > 0) && !p.slRole && !(p.dodge > 0));
    const A = free.find(p => { const d = Math.hypot(p.x - f.x, p.z - f.z), j = Math.abs(p.s - nearestRoad(p.s)); return d > 22 && d < 80 && j > 12 && j < 24; });
    if (!A) return;
    const B = free.filter(p => p !== A).sort((a, b) => Math.hypot(b.x - f.x, b.z - f.z) - Math.hypot(a.x - f.x, a.z - f.z))[0]; if (!B) return;
    Object.assign(B, { axis: A.axis, lane: A.lane, dir: -A.dir, s: A.s + A.dir * 1.3, dodge: 0, y: 0, vy: 0 }); B.x = B.axis === 'z' ? B.lane : B.s; B.z = B.axis === 'z' ? B.s : B.lane;
    const dur = 8 + Math.random() * 3; slRole(A, 'argue', dur); slRole(B, 'argue', dur); A.slMate = B; B.slMate = A; A.slPh = 0.2; B.slPh = 0.8; B.slLine = 0.8;
  }
  // a car knocks someone over (they get back up: it's that kind of game)
  function slSlam(p){
    p.ko = 2.4; p.dodge = 0; p.vy = 0; p.y = 0; slEndRole(p);
    slSay(p, slPick(['Aiyyo!', 'Ouch!', 'Owww!']), 1.6, '#ffd0d8'); slVoice(p.x, p.z, true); blip(240, .1, 'triangle');
    if (SL.hitCD <= 0){ SL.hitCD = 2; slCrime('someone knocked over', 1, p.x, p.z, p); }
  }

  // ---- CCTV cameras on poles at 12 junctions: they see crimes straight away ----
  const SLCAM = [];
  {
    const J = [[-400, -320], [-240, -80], [-80, 160], [80, -240], [240, 240], [400, -80], [-320, 400], [160, 80], [-160, -400], [320, -400], [0, 320], [-400, 80]];
    const pole = new THREE.CylinderGeometry(0.1, 0.13, 5.2, 8); pole.translate(0, 2.6, 0);
    const arm = new THREE.BoxGeometry(0.1, 0.1, 1.3); arm.translate(0, 5.0, 0.6);
    const cam = new THREE.BoxGeometry(0.46, 0.4, 0.95); cam.rotateX(0.35); cam.translate(0, 4.78, 1.35);
    const hood = new THREE.BoxGeometry(0.56, 0.06, 1.1); hood.rotateX(0.35); hood.translate(0, 5.03, 1.32);
    const led = new THREE.SphereGeometry(0.09, 8, 6); led.translate(0, 4.56, 1.8);
    const im = new THREE.InstancedMesh(mergeGeos([pole, arm, cam, hood]), new THREE.MeshLambertMaterial({ color: 0x8a8e98 }), J.length);
    const lm = new THREE.InstancedMesh(led, new THREE.MeshBasicMaterial({ color: 0xffffff }), J.length);
    const M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), Y = new THREE.Vector3(0, 1, 0), col = new THREE.Color(0xff2030);
    J.forEach(([jx, jz], i) => {
      const x = jx + (slHash(i) < .5 ? -10.4 : 10.4), z = jz + (slHash(i + 9) < .5 ? -10.4 : 10.4);
      q.setFromAxisAngle(Y, Math.atan2(jx - x, jz - z)); M4.compose(v.set(x, 0, z), q, s1); im.setMatrixAt(i, M4); lm.setMatrixAt(i, M4); lm.setColorAt(i, col);
      SLCAM.push({ x, z, flash: 0 }); game.statics.push({ x, z, r: 0.3, perm: true });
    });
    im.castShadow = GFX_HIGH; lm.frustumCulled = im.frustumCulled = false; scene.add(im, lm); SL.camLED = lm;
  }
  function slLEDs(dt){
    SL.ledT -= dt; const flashing = SLCAM.some(c => c.flash > 0); for (const c of SLCAM) c.flash -= dt;
    if (SL.ledT > 0) return; SL.ledT = flashing ? 0.1 : 0.6; SL.ledOn = !SL.ledOn;
    const col = new THREE.Color(); SLCAM.forEach((c, i) => SL.camLED.setColorAt(i, col.setHex(c.flash > 0 ? (SL.ledOn ? 0xffffff : 0xff2030) : 0xff2030).multiplyScalar(SL.ledOn || c.flash > 0 ? HDR * 1.4 : 0.35)));
    SL.camLED.instanceColor.needsUpdate = true;
  }

  // ---- witnesses: a crime only makes you wanted if somebody sees it ----
  function slNote(text, css){ const el = $('slNote'); toast('street', /WITNESS!|POLICE CALLED/.test(text) ? 3 : 2, 2.6, () => { el.textContent = text; el.style.color = css || 'var(--ink)'; el.style.borderColor = css || 'var(--line)'; el.hidden = false; SL.noteT = 2.8; }, () => { el.hidden = true; SL.noteT = 0; }); }   // takes turns with the other side toasts (group AG)
  function slRaise(n, x, z){
    if (game.mode !== 'free') return; const was = game.heat;
    if (!was){ SLS.lx = x; SLS.lz = z; SL.crimeSet = true; }
    setHeat(game.heat + n);
    if (!was && game.heat && game.bannerT < 0.6) banner('WANTED', 'Lose the police to escape', 'var(--pink)');
  }
  function slCrime(...a){ return api.slCrime.apply(this, a); }   // wrappable: wrap('slCrime', next => …)
  function slCrimeBase(kind, n, x, z, victim){
    if (game.mode !== 'free' || (game.mission && game.mission.type === 'smash')) return;
    // in a chase, a police car close by sees it for itself
    if (game.heat > 0 && game.police.some(p => Math.hypot(p.x - x, p.z - z) < 95)){ slRaise(n, x, z); return; }
    const cam = SLCAM.find(c => Math.hypot(c.x - x, c.z - z) < 40 && lineClear(c.x, c.z, x, z));
    if (cam){ cam.flash = 2; slRaise(n, x, z); slNote('📹 CCTV SAW YOU!', 'var(--pink)'); dispatchMsg('Camera caught ' + kind); return; }
    let w = null, bd = 35;
    for (const p of peds){ if (!p.on || !p.m.visible || p.ko > 0 || p === victim) continue; const d = Math.hypot(p.x - x, p.z - z); if (d < bd && lineClear(p.x, p.z, x, z)){ bd = d; w = p; } }
    if (!w){ slNote('NO WITNESSES', 'var(--cyan)'); return; }
    const c = SL.calls.find(c => c.p === w); if (c){ c.n = Math.max(c.n, n); return; }
    SL.calls.push({ p: w, t: 3, n, x, z, kind }); slRole(w, 'call', 3.4); slPhoneOn(w, 'call');
    slSay(w, '📞 Calling police!', 3, '#ffe9a8'); slNote('WITNESS! 📞 GET AWAY FAST', 'var(--gold)');
  }
  function slCalls(dt, f){
    for (let i = SL.calls.length - 1; i >= 0; i--){
      const c = SL.calls[i], p = c.p; c.t -= dt;
      if (!p.on || p.ko > 0 || p.slRole !== 'call'){ SL.calls.splice(i, 1); continue; }
      if (Math.hypot(p.x - f.x, p.z - f.z) > 75){ SL.calls.splice(i, 1); slEndRole(p); slNote('GOT AWAY · NO REPORT', 'var(--cyan)'); continue; }
      if (c.t <= 0){ SL.calls.splice(i, 1); slEndRole(p); slRaise(c.n, c.x, c.z); slNote('WITNESSED · POLICE CALLED', 'var(--pink)'); if (game.heat) dispatchMsg('A caller reports ' + c.kind); }
    }
  }

  // ---- the police search circle: lose sight of the police and they search where they last saw you ----
  const SLS = { on: false, live: false, x: 0, z: 0, r: 70, t: 0, lx: 0, lz: 0, gen: 0, in: false, fix: 0 };   // fix: a circle that stays this big (round a plane you left)
  // can this police car see you? close up always; further away only with no building in the way
  function slSeenBy(p, f, dist, dt){
    const AP = L.AHP(); if (dist > (SLS.fix && game.onFoot ? AP.closeR * 1.2 : AP.seeR)) return false; if (dist < AP.closeR) return true;   // sharper eyes on Normal / Hard (group AH); round a plane you left, someone on foot is hard to spot
    p.losT = (p.losT || 0) - dt; if (p.losT <= 0){ p.losT = 0.3; p.los = lineClear(p.x, p.z, f.x, f.z); } return !!p.los;
  }
  // where a police car drives while searching: random spots on the roads inside the circle
  function slSearchTarget(p, dt){
    p.sT = (p.sT || 0) - dt;
    if (p.sGen !== SLS.gen || p.sT <= 0 || Math.hypot(p.x - p.sx, p.z - p.sz) < 16){
      const AP = L.AHP(), n = Math.max(1, game.police.length), slot = game.police.indexOf(p);   // group AH: on Normal / Hard each car takes its own slice of the circle
      const a = AP.fan && slot >= 0 ? (slot + 0.15 + Math.random() * 0.7) / n * Math.PI * 2 + SLS.gen : Math.random() * Math.PI * 2, rr = (AP.fan ? 0.35 + Math.random() * 0.6 : Math.sqrt(Math.random())) * SLS.r * 0.85; let x = SLS.x + Math.sin(a) * rr, z = SLS.z + Math.cos(a) * rr;
      if (Math.abs(SLS.x) < 480 && Math.abs(SLS.z) < 480){ x = clamp(x, -470, 470); z = clamp(z, -470, 470); if (Math.random() < .5) x = nearestRoad(x); else z = nearestRoad(z); }
      p.sx = x; p.sz = z; p.sT = 12; p.sGen = SLS.gen;
    }
    return copTarget(p, { x: p.sx, z: p.sz, vx: 0, vz: 0 });
  }
  function slHeliAim(f){ if (!SLS.on) return f; const a = game.time * 0.45, r = SLS.r * 0.55; return { x: SLS.x + Math.sin(a) * r, z: SLS.z + Math.cos(a) * r }; }
  // returns true when you've escaped: the timer is full and you're outside the circle (or hiding in a car wash)
  function slSearch(dt, f, seen, need){
    if (!SLS.live){ SLS.live = true; if (!SL.crimeSet){ SLS.lx = f.x; SLS.lz = f.z; } SL.crimeSet = false; }
    for (const rb of roadblocks) if (Math.hypot(f.x - rb.x, f.z - rb.z) < 65) seen = true;
    if (game.hidNow) seen = false;
    // group AH: on Normal / Hard the police keep track of you for a moment after losing sight (radio chatter, guesses)
    const AP = L.AHP(); if (seen) SLS.ahSeen = game.time; else if (AP.keep && !game.hidNow && game.time - (SLS.ahSeen === undefined ? -99 : SLS.ahSeen) < AP.keep && game.police.some(p => Math.abs(p.x - f.x) + Math.abs(p.z - f.z) < AP.seeR * 1.3)) seen = true;   // (only while a car is still close behind you)
    if (seen){
      SLS.lx = f.x; SLS.lz = f.z; SLS.vx = f.vx || 0; SLS.vz = f.vz || 0;
      if (SLS.on){ SLS.on = false; SLS.fix = 0; if (SLS.t > 1.5){ dispatchMsg('Suspect spotted! All units, move in'); slNote('SPOTTED!', 'var(--pink)'); } }
      game.evadeT = Math.max(0, game.evadeT - dt * 1.5); SLS.in = false; return false;
    }
    if (!SLS.on){ SLS.on = true; SLS.x = SLS.lx; SLS.z = SLS.lz; SLS.t = 0; SLS.gen++; if (chase.t > 3) dispatchMsg(AP.drift ? 'Lost visual. Search where they were heading!' : 'Lost visual. Search the area!'); }
    SLS.t += dt; SLS.r = SLS.fix || Math.min(170, AP.r0 + SLS.t * AP.grow);
    // the search zone slides on from where they last saw you, the way you were going (group AH, Normal / Hard)
    if (AP.drift && !SLS.fix && SLS.t < AP.drift && SLS.vx !== undefined){ const v = Math.hypot(SLS.vx, SLS.vz), k = v > 22 ? 22 / v : 1; SLS.x += SLS.vx * k * 0.8 * dt; SLS.z += SLS.vz * k * 0.8 * dt; }
    SLS.in = Math.hypot(f.x - SLS.x, f.z - SLS.z) < SLS.r;
    game.evadeT = Math.min(need, game.evadeT + dt * (game.hidNow ? 2 : 1));
    return game.evadeT >= need && (!SLS.in || game.hidNow);
  }
  function slEvadeLabel(need){ return !SLS.on ? 'LOSE THE POLICE' : SLS.in ? (game.evadeT >= need ? 'GET OUT OF THE CIRCLE!' : 'LEAVE THE RED CIRCLE') : 'ESCAPING…'; }

  // ---- shops pull their shutters down at night and open them in the morning ----
  {
    const all = shopSigns.flat(), N = all.length;
    if (N){
      const c = document.createElement('canvas'); c.width = 128; c.height = 256; const g = c.getContext('2d');
      const gr = g.createLinearGradient(0, 0, 128, 0); gr.addColorStop(0, '#b8bcc4'); gr.addColorStop(0.5, '#e6e8ec'); gr.addColorStop(1, '#b0b4ba'); g.fillStyle = gr; g.fillRect(0, 0, 128, 256);
      for (let y = 0; y < 240; y += 7){ g.fillStyle = 'rgba(0,0,0,.24)'; g.fillRect(0, y, 128, 2); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(0, y + 2, 128, 1); }
      g.fillStyle = '#4a4e56'; g.fillRect(0, 240, 128, 16); g.fillStyle = '#22242a'; g.fillRect(54, 243, 20, 6);
      const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, -0.5, 0);
      const im = new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c) }), N), col = new THREE.Color(), TINT = [0xffffff, 0xa8c4ee, 0xa8dcb4, 0xeebcae, 0xd6ceff, 0xfff0a8];
      for (let i = 0; i < N; i++){ im.setColorAt(i, col.setHex(TINT[Math.floor(slHash(i * 5.3) * TINT.length)])); im.setMatrixAt(i, new THREE.Matrix4().makeScale(0, 0, 0)); }
      im.frustumCulled = false; im.userData.dynamic = true; im.receiveShadow = GFX_HIGH; scene.add(im);
      SL.shut = { im, list: all.map(([x, z, ry, len], i) => ({ i, x: x + Math.sin(ry) * 0.07, z: z + Math.cos(ry) * 0.07, ry, len, v: -1, close: 20.2 + slHash(i * 3.1) * 2.6, open: 6.0 + slHash(i * 7.7) * 2.8 })) };
    }
  }
  function slShutters(dt){
    const S = SL.shut; if (!S) return; SL.shutT -= dt; if (SL.shutT > 0) return;
    const step = 0.12 - SL.shutT; SL.shutT = 0.12;
    const h = game.dayT * 24, M4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0); let ch = false;
    for (const s of S.list){
      const want = h >= s.close || h < s.open ? 1 : 0; if (s.v === want) continue;
      s.v = s.v < 0 ? want : want > s.v ? Math.min(1, s.v + step * 0.6) : Math.max(0, s.v - step * 0.6); ch = true;
      q.setFromAxisAngle(Y, s.ry); M4.compose(v.set(s.x, 2.95, s.z), q, sc.set(s.v ? s.len * 0.98 : 0, Math.max(0.001, s.v * 2.95), 1)); S.im.setMatrixAt(s.i, M4);
    }
    if (ch) S.im.instanceMatrix.needsUpdate = true;
  }

  // ---- random street events in Free Roam: one at a time, every few minutes ----
  const SLEV = { cur: null, wait: 75, last: '' };
  const slArrow = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.9, 4).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd166 })); slArrow.visible = false; scene.add(slArrow);
  const slXZ = (R, s, lat) => R.axis === 'z' ? { x: R.c + lat, z: s } : { x: s, z: R.c + lat };
  function slMan(x, z, h, shirt){ const m = makePerson(shirt !== undefined ? shirt : slPick(SHIRTS)); m.traverse(o => { o.castShadow = false; }); const o = { m, x, z, y: 0, h: h || 0, ph: Math.random() * 6, ko: 0 }; slSync(o); return o; }
  function slSync(o){ o.m.position.set(o.x, o.y, o.z); o.m.rotation.y = o.h; }
  // a spot on the road you're driving along, some way ahead of you
  function slRoadAhead(f, dmin, dmax){
    const alongZ = Math.abs(Math.cos(f.h)) >= Math.abs(Math.sin(f.h)); let dir = alongZ ? Math.sign(Math.cos(f.h)) || 1 : Math.sign(Math.sin(f.h)) || 1;
    const c = nearestRoad(clamp(alongZ ? f.x : f.z, -480, 480)), pos = alongZ ? f.z : f.x, d = dmin + Math.random() * (dmax - dmin);
    let s = clamp(pos + dir * d, -440, 440); if (Math.abs(s - pos) < dmin * 0.6){ dir = -dir; s = clamp(pos + dir * d, -440, 440); }
    // not right in a junction
    const r = nearestRoad(s); if (Math.abs(s - r) < 14) s = r + (s >= r ? 14 : -14);
    return { axis: alongZ ? 'z' : 'x', c, s, dir };
  }
  function slPuff(x, y, z){
    const p = smokePool[game.smokeIdx++ % smokePool.length]; p.s.position.set(x, y, z); p.life = 1.8; p.vx = (Math.random() - .5) * 0.8; p.vz = (Math.random() - .5) * 0.8;
    p.s.visible = true; p.s.scale.setScalar(0.6); p.s.material.rotation = Math.random() * 6.28; p.spinR = Math.random() - .5; p.s.material.color.setRGB(0.32, 0.3, 0.34);
  }
  // the player's car shoves a loose thing (x, z, vx, vz) out of the way
  function slPush(o, r){
    const dx = o.x - game.player.x, dz = o.z - game.player.z, d = Math.hypot(dx, dz); if (d > r || d < 0.01) return 0;
    const nx = dx / d, nz = dz / d, ov = r - d; o.x += nx * ov * 0.75; o.z += nz * ov * 0.75; game.player.x -= nx * ov * 0.25; game.player.z -= nz * ov * 0.25;
    const rel = (game.player.vx - o.vx) * nx + (game.player.vz - o.vz) * nz; if (rel > 0){ o.vx += nx * rel * 0.85; o.vz += nz * rel * 0.85; game.player.vx -= nx * rel * 0.3; game.player.vz -= nz * rel * 0.3; }
    return rel;
  }
  // bumping into a parade or festival crowd: a fine, and the whole crowd saw it
  function slKnock(E, o){
    o.ko = 2.6; slSay(o, slPick(['Aiyyo!', 'Ouch!', 'Hey!!']), 1.6, '#ffd0d8'); slVoice(o.x, o.z, true); blip(240, .1, 'triangle'); E.crashed = true;
    if ((E.fineT || 0) <= 0){ E.fineT = 3; const fine = 1000; addCash(-fine); slRaise(1, o.x, o.z); slNote('THE CROWD SAW IT!', 'var(--pink)');
      banner('OOPS!', `You bumped into the ${E.kind === 'wedding' ? 'wedding' : 'festival'} crowd · fine ${fmtR(fine)}`, 'var(--pink)'); }
  }
  function slKoPose(o, dt){ o.ko -= dt; o.m.rotation.x = o.ko > 0 ? -Math.PI / 2 + 0.1 : 0; o.y = o.ko > 0 ? 0.15 : 0; }
  // a slow, careful drive past an event earns a bonus
  function slPassBonus(E, d, speed, label, cashR, nearD){
    if (d < nearD){ E.near = (E.near || 0) + game.gdt; E.maxV = Math.max(E.maxV || 0, speed); }
    if (!E.done && E.near > 1.2 && d > nearD + 18){
      E.done = true;
      if (!E.crashed && E.maxV < 9){ addCash(cashR); addStyle(label, 300); addXP(80, label.toLowerCase()); ST.kindDrives = (ST.kindDrives || 0) + 1;
        banner(E.kind === 'wedding' ? 'WEDDING BLESSING!' : 'FESTIVAL FRIEND!', `+${fmtR(cashR)} for driving past so nicely`, 'var(--gold)'); blip(990, .15, 'triangle'); setTimeout(() => blip(1320, .25, 'triangle'), 140); return true; }
      if (!E.crashed) banner('', 'Too fast! Drive past slowly next time for a bonus', 'var(--peach)');
    }
    return false;
  }

  const SLEV_KINDS = {
    // ---- 1. Slippery Sam, the chain snatcher on a bike ----
    snatch: { title: 'CHAIN SNATCHER!', label: '', color: 0xff4fa3, css: 'var(--pink)',
      start(E, f){
        const P = roadPoint(f.x, f.z, 70, 140); if (!P) return false;
        E.lady = slMan(P.x, P.z, 0); E.people.push(E.lady);
        E.bike = spawnRunner(CARS.find(c => c.bike), 0x2a2630, P.x, P.z, 'flee', { vmax: 30, hp: 1 }); E.objs.push(E.bike.mesh);
        E.tgt = E.bike; E.limit = 80; slSay(E.lady, 'Thief! My gold chain!', 4, '#ffd0e6');
        banner('CHAIN SNATCHER!', 'Slippery Sam grabbed a lady\'s chain! Ram his bike', 'var(--pink)');
      },
      update(E, dt, f, speed){
        const L_ = E.lady, B = E.bike;
        L_.h = Math.atan2(f.x - L_.x, f.z - L_.z); animPerson(L_.m, game.time * 5, 0.05, true); slSync(L_);
        if (E.stage === 0){
          stepRunner(B, dt);
          const d = Math.hypot(B.x - f.x, B.z - f.z);
          if (!game.onFoot && !game.inPlane && game.player && d < 3.4){
            const nx = (B.x - game.player.x) / (d || 1), nz = (B.z - game.player.z) / (d || 1), rel = (game.player.vx - B.vx) * nx + (game.player.vz - B.vz) * nz;
            if (rel > 2.5 || speed > 10){
              E.stage = 1; B.vx = game.player.vx * 0.5 + nx * 6; B.vz = game.player.vz * 0.5 + nz * 6; emitSparks(B.x, 1, B.z, 18); game.shake = 0.5; blip(110, .25, 'sawtooth');
              slSay(B, 'Aiyo! Caught!', 2.5, '#ffe9a8', 2.4); slVoice(B.x, B.z, false); addStyle('THIEF STOPPED', 300); banner('GOTCHA!', 'Now take the chain back to the lady', 'var(--gold)'); E.tgt = L_;
            }
          }
          if (Math.random() < dt * 0.35) slSay(B, slPick(['Can\'t catch me!', 'Zoom zoom!', 'Bye bye!']), 1.5, '#ffe9a8', 2.4);
          E.hud = `Ram the thief's bike · ${Math.round(d)} m · ${Math.max(0, Math.ceil(E.limit - E.t))} s`;
          if (E.t > E.limit || d > 380) return { msg: 'HE GOT AWAY', sub: 'Slippery Sam was too quick this time', css: 'var(--pink)' };
        } else if (E.stage === 1){
          // the bike skids to a stop and tips over
          B.vx *= Math.exp(-2.5 * dt); B.vz *= Math.exp(-2.5 * dt); B.x += B.vx * dt; B.z += B.vz * dt; collideWorld(B); syncMesh(B);
          E.tip = Math.min(1.3, (E.tip || 0) + dt * 3); B.mesh.rotation.z = E.tip;
          const d = Math.hypot(L_.x - f.x, L_.z - f.z);
          E.hud = `Give the chain back to the lady · ${Math.round(d)} m`;
          if (d < 10 && speed < 7){
            E.stage = 2; E.t2 = 0; E.tgt = null; const r = 3000; addCash(r); addXP(120, 'chain returned'); ST.goodDeeds = (ST.goodDeeds || 0) + 1;
            slSay(L_, 'Nandri! You\'re a hero!', 3.5, '#d8ffe0'); slVoice(L_.x, L_.z, true); banner('NANDRI!', `The lady got her chain back · +${fmtR(r)}`, 'var(--cyan)'); blip(990, .15, 'triangle'); setTimeout(() => blip(1320, .25, 'triangle'), 140);
          }
          if (d > 450) return { msg: '' };
        } else { E.hud = 'The lady says thank you!'; if ((E.t2 += dt) > 3.5) return { msg: '' }; }
      } },
    // ---- 2. Auto Anna's auto breaks down ----
    auto: { title: 'AUTO TROUBLE!', label: '', color: 0xffd166, css: 'var(--gold)',
      start(E, f){
        const P = roadPoint(f.x, f.z, 70, 140); if (!P) return false;
        const cx = nearestRoad(P.x), cz = nearestRoad(P.z), alongZ = Math.abs(Math.abs(P.x - cx) - 11) < 0.5, sg = alongZ ? Math.sign(P.x - cx) : Math.sign(P.z - cz);
        const A = newCar(makeCar(AUTO, 0xf2c230, 'traffic'), AUTO);
        if (alongZ){ A.x = cx + sg * 7.2; A.z = P.z; A.h = sg > 0 ? 0 : Math.PI; } else { A.x = P.x; A.z = cz + sg * 7.2; A.h = sg > 0 ? -Math.PI / 2 : Math.PI / 2; }
        syncMesh(A); E.auto = A; E.objs.push(A.mesh); E.home = { x: A.x, z: A.z };
        E.drv = slMan(P.x, P.z, 0, 0xc8d8a8); E.people.push(E.drv); E.tgt = A; E.limit = 240; E.say = 0;
        banner('AUTO TROUBLE!', 'Auto Anna broke down. Help him get to the garage', 'var(--gold)');
      },
      update(E, dt, f, speed){
        const A = E.auto, D = E.drv, G = garageSpot;
        if (E.stage < 3 && (E.puff = (E.puff || 0) - dt) <= 0){ E.puff = 0.2; slPuff(A.x - Math.sin(A.h) * 1.1, 1.0, A.z - Math.cos(A.h) * 1.1); }
        if (!game.onFoot && !game.inPlane && game.player && E.stage !== 2){ const rel = slPush(A, 3.3); if (rel > 14 && !(E.ouch > 0)){ E.ouch = 2; slSay(A, 'Gently! Gently!', 1.6, '#ffe9a8', 2.6); } }
        E.ouch = (E.ouch || 0) - dt;
        A.vx *= Math.exp(-1.3 * dt); A.vz *= Math.exp(-1.3 * dt); A.x += A.vx * dt; A.z += A.vz * dt;
        const sp = Math.hypot(A.vx, A.vz); if (sp > 0.5){ let th = Math.atan2(A.vx, A.vz); if (Math.abs(wrapA(th - A.h)) > Math.PI / 2) th += Math.PI; A.h += wrapA(th - A.h) * Math.min(1, dt * 1.5) * Math.min(1, sp / 4); }
        collideWorld(A); syncMesh(A); SL_BLOCK.push({ x: A.x, z: A.z });
        const dG = Math.hypot(A.x - G.x, A.z - G.z), dA = Math.hypot(f.x - A.x, f.z - A.z);
        if (E.stage === 0){
          D.h = Math.atan2(f.x - D.x, f.z - D.z); animPerson(D.m, game.time * 5, 0.05, true); slSync(D);
          if ((E.say -= dt) <= 0){ E.say = 5; slSay(D, slPick(['Help! Engine kaput!', 'Anna, help please!', 'Push me to the garage?']), 3, '#ffe9a8'); }
          if (Math.hypot(A.x - E.home.x, A.z - E.home.z) > 4){ E.stage = 1; D.m.visible = false; banner('', 'Keep pushing! Get the auto to the garage', 'var(--gold)'); }
          E.hud = dA > 30 ? `Help Auto Anna · ${Math.round(dA)} m` : 'Stop by him and press F for a lift · or push the auto';
        } else if (E.stage === 1){
          E.tgt = G; E.hud = `Push the auto to the garage · ${Math.round(dG)} m`;
          if (dG < 16){ E.stage = 3; E.t3 = 0; E.tgt = null; const r = 4000; addCash(r); addXP(150, 'auto pushed'); ST.goodDeeds = (ST.goodDeeds || 0) + 1;
            Object.assign(D, { x: A.x + Math.cos(A.h) * 1.6, z: A.z - Math.sin(A.h) * 1.6 }); D.m.visible = true; slSay(D, 'Super push! Nandri, Anna!', 3.5, '#d8ffe0');
            banner('PUSHED ALL THE WAY!', `Auto Anna is at the garage · +${fmtR(r)}`, 'var(--cyan)'); blip(990, .15, 'triangle'); setTimeout(() => blip(1320, .25, 'triangle'), 140); }
          if (dA > 450) return { msg: '' };
        } else if (E.stage === 2){
          const d = Math.hypot(f.x - G.x, f.z - G.z); E.tgt = G; E.hud = `Drive Auto Anna to the garage · ${Math.round(d)} m`;
          if (!game.onFoot && game.player && d < 15 && speed < 8){ E.stage = 3; E.t3 = 0; E.tgt = null; const r = 2000; addCash(r); addXP(100, 'gave a lift'); ST.goodDeeds = (ST.goodDeeds || 0) + 1;
            Object.assign(D, { x: game.player.x + Math.cos(game.player.h) * 2.4, z: game.player.z - Math.sin(game.player.h) * 2.4 }); D.m.visible = true; slSay(D, 'Nandri! Here, for petrol!', 3.5, '#d8ffe0');
            banner('NANDRI ANNA!', `You gave Auto Anna a lift · +${fmtR(r)}`, 'var(--cyan)'); blip(990, .15, 'triangle'); setTimeout(() => blip(1320, .25, 'triangle'), 140); }
        } else {
          D.h = Math.atan2(f.x - D.x, f.z - D.z); animPerson(D.m, game.time * 5, 0.05, true); slSync(D); E.hud = 'Auto Anna says thank you!';
          if ((E.t3 += dt) > 3.5) return { msg: '' };
        }
        if (E.t > E.limit && E.stage < 3) return { msg: 'TOO LATE', sub: 'Auto Anna called a tow truck', css: 'var(--pink)' };
        if (E.stage === 0 && dA > 450) return { msg: '' };
      } },
    // ---- 3. Kalyanam Parade: a wedding procession with music, a flower car and dancers ----
    wedding: { title: 'WEDDING PARADE!', label: '', color: 0xff8a3a, css: 'var(--peach)',
      start(E, f){
        const R = slRoadAhead(f, 90, 140); E.R = R; E.s = R.s; E.wdir = -R.dir;   // walks toward you
        const SPOTS = [[0, -3], [0, -1], [0, 1], [0, 3], [2.4, -2.2], [2.4, 0], [2.4, 2.2], [4.8, -1.6], [4.8, 1.6]];
        E.mem = SPOTS.map(([ds, lat], i) => { const o = slMan(0, 0, 0, i >= 7 ? 0xfbf8f0 : undefined); o.ds = ds; o.lat = lat; o.push = 0; o.drum = i >= 7; return o; });
        E.people.push(...E.mem);
        const drumMat = new THREE.MeshLambertMaterial({ color: 0xc8402a });
        for (const o of E.mem) if (o.drum){ const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.5, 12).rotateZ(Math.PI / 2), drumMat); d.position.set(0, 1.0, 0.28); o.m.add(d); }
        // the flower car: white, with marigold garlands and a sign
        const car = makeCar(SEDAN, 0xfff6ea, 'traffic'), gar = new THREE.MeshLambertMaterial({ color: 0xff8c1a }), jas = new THREE.MeshLambertMaterial({ color: 0xffffff }), pink = new THREE.MeshLambertMaterial({ color: 0xff5aa8 });
        for (const [z, w] of [[1.5, 0.95], [-1.6, 0.95]]){ const t = new THREE.Mesh(new THREE.TorusGeometry(w, 0.09, 6, 22), gar); t.rotation.x = Math.PI / 2; t.scale.set(1, 0.7, 1); t.position.set(0, 0.95, z); car.add(t); }
        for (let k = 0; k < 10; k++){ const b = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), k % 2 ? jas : pink); b.position.set((k % 2 ? -1 : 1) * 0.8, 1.45, -1 + (k >> 1) * 0.5); car.add(b); }
        const sign = makeLabel('♥ KALYANAM ♥', '#ffd166', 5); sign.position.set(0, 2.6, 0); car.add(sign);
        E.car = { mesh: car, x: 0, z: 0 }; E.objs.push(car); E.limit = 160;
        banner('WEDDING PARADE!', 'Drive past slowly for a bonus. Don\'t crash into it!', 'var(--peach)');
      },
      update(E, dt, f, speed){
        const R = E.R; E.s += E.wdir * 0.9 * dt; if (Math.abs(E.s) > 470) return { msg: '' };
        const fwd = R.axis === 'z' ? (E.wdir > 0 ? 0 : Math.PI) : (E.wdir > 0 ? Math.PI / 2 : -Math.PI / 2), latP = R.axis === 'z' ? f.x - R.c : f.z - R.c;
        for (const o of E.mem){
          if (o.ko > 0){ slKoPose(o, dt); slSync(o); continue; }
          if (!game.onFoot && game.player && Math.hypot(o.x - f.x, o.z - f.z) < 10 && speed < 9 && Math.abs(o.lat + o.push - latP) < 3.2) o.push += Math.sign(o.lat + o.push - latP || 1) * dt * 3.5;   // step aside for a slow car
          o.push *= Math.exp(-0.4 * dt); const lat = clamp(o.lat + o.push, -8.5, 8.5), p = slXZ(R, E.s - E.wdir * o.ds, lat); o.x = p.x; o.z = p.z;
          o.ph += dt * (o.drum ? 6 : 7); o.h = fwd + (o.drum ? 0 : Math.sin(o.ph * 0.5 + o.lat) * 1.3); o.y = o.drum ? 0 : Math.abs(Math.sin(o.ph)) * 0.16;
          animPerson(o.m, o.ph, 0.4, !o.drum && Math.sin(o.ph * 0.25 + o.lat) > 0); slSync(o);
          if (!game.onFoot && game.player && speed > 7 && Math.hypot(o.x - f.x, o.z - f.z) < 1.9) slKnock(E, o);
        }
        const cp = slXZ(R, E.s - E.wdir * 9, 0); E.car.x = cp.x; E.car.z = cp.z; E.car.mesh.position.set(cp.x, 0, cp.z); E.car.mesh.rotation.y = fwd;
        // the flower car is solid
        if (!game.onFoot && game.player){ const dx = game.player.x - cp.x, dz = game.player.z - cp.z, d = Math.hypot(dx, dz); if (d < 3.4 && d > 0.01){ const nx = dx / d, nz = dz / d, rel = game.player.vx * nx + game.player.vz * nz; game.player.x = cp.x + nx * 3.4; game.player.z = cp.z + nz * 3.4; if (rel < 0){ game.player.vx -= nx * rel * 1.3; game.player.vz -= nz * rel * 1.3; if (rel < -6) slKnock(E, E.mem[4]); } } }
        for (const ds of [-1, 3, 7, 11]) for (const lat of [-4.5, 4.5]) SL_BLOCK.push(slXZ(R, E.s - E.wdir * ds, lat));
        const cen = slXZ(R, E.s - E.wdir * 4.5, 0), d = Math.hypot(f.x - cen.x, f.z - cen.z); E.tgt = cen;
        slMusic(dt, cen.x, cen.z, true);
        if ((E.say = (E.say || 0) - dt) <= 0 && d < 60){ E.say = 2.5 + Math.random() * 2; slSay(slPick(E.mem), slPick(['Dance!', 'Happy wedding!', 'Mappillai vandhachu!', 'Ole ole!', 'Music louder!']), 1.6, '#ffe2f0'); }
        slPassBonus(E, d, speed, 'CAREFUL DRIVER', 1000, 16);
        E.hud = E.done ? 'The wedding parade waves bye!' : d > 40 ? `Wedding parade ahead · ${Math.round(d)} m` : 'Drive past slowly · don\'t bump anyone!';
        if ((E.done && d > 70) || E.t > E.limit || d > 420) return { msg: '' };
      } },
    // ---- 4. Temple festival night: lights, drums and a happy crowd in the street ----
    festival: { title: 'TEMPLE FESTIVAL!', label: '', color: 0xc04cff, css: 'var(--pink)',
      start(E, f){
        const R = slRoadAhead(f, 100, 150); E.R = R; E.s = R.s;
        E.mem = []; for (let i = 0; i < 12; i++){ const o = slMan(0, 0, 0, i < 2 ? 0xfbf8f0 : undefined); o.ds = (Math.random() - .5) * 11; o.base = o.lat = (Math.random() - .5) * 15; o.drum = i < 2; E.mem.push(o); }
        E.people.push(...E.mem);
        const drumMat = new THREE.MeshLambertMaterial({ color: 0x8a4a2a });
        for (const o of E.mem) if (o.drum){ const d = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14).rotateX(Math.PI / 2), drumMat); d.position.set(0, 1.25, 0.3); o.m.add(d); }
        // strings of coloured bulbs across the road on poles, and a glowing sign
        const g = new THREE.Group(), poleM = new THREE.MeshLambertMaterial({ color: 0x6a4a3a }), pole = new THREE.CylinderGeometry(0.12, 0.14, 6, 8), NB = 18, bulbs = [];
        for (const ds of [-8, 8]){
          for (const sd of [-1, 1]){ const p = slXZ(R, E.s + ds, sd * 9.8), m = new THREE.Mesh(pole, poleM); m.position.set(p.x, 3, p.z); g.add(m); }
          for (let k = 0; k < NB; k++){ const u = k / (NB - 1), lat = -9.8 + u * 19.6, y = 5.6 - 1.3 * (1 - (u * 2 - 1) ** 2), p = slXZ(R, E.s + ds, lat); bulbs.push([p.x, y, p.z]); }
        }
        const bim = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbs.length), M4 = new THREE.Matrix4();
        bulbs.forEach(([x, y, z], i) => { bim.setMatrixAt(i, M4.makeTranslation(x, y, z)); bim.setColorAt(i, new THREE.Color(0xffd166)); }); bim.frustumCulled = false; g.add(bim); E.bulbs = bim;
        const sign = makeLabel('✦ TEMPLE FESTIVAL ✦', '#ffd166', 9), sp = slXZ(R, E.s - 8, 0); sign.position.set(sp.x, 7.4, sp.z); g.add(sign);
        scene.add(g); E.objs.push(g); E.limit = 150; E.horns = 0;
        banner('TEMPLE FESTIVAL!', 'Slow down to pass the crowd · press H to honk along!', 'var(--pink)');
      },
      update(E, dt, f, speed){
        const R = E.R, cen = slXZ(R, E.s, 0), d = Math.hypot(f.x - cen.x, f.z - cen.z); E.tgt = cen;
        const car = !game.onFoot && game.player && !game.inPlane, latP = R.axis === 'z' ? f.x - R.c : f.z - R.c, sP = R.axis === 'z' ? f.z : f.x;
        for (const o of E.mem){
          if (o.ko > 0){ slKoPose(o, dt); slSync(o); continue; }
          // people near your car step aside to make a path
          let want = o.base; if (car && d < 30 && Math.abs(sP - (E.s + o.ds)) < 14 && Math.abs(o.base - latP) < 2.8) want = clamp(latP + (o.base >= latP ? 2.9 : -2.9), -9, 9);
          o.lat += clamp(want - o.lat, -2.6 * dt, 2.6 * dt); const p = slXZ(R, E.s + o.ds, o.lat); o.x = p.x; o.z = p.z;
          o.ph += dt * (o.drum ? 8 : 5); o.y = o.drum ? 0 : Math.max(0, Math.sin(o.ph)) * 0.22;
          o.h = Math.atan2(cen.x - o.x, cen.z - o.z) + Math.sin(o.ph * 0.3 + o.base) * 0.8;
          animPerson(o.m, o.ph, o.drum ? 0.15 : 0.3, !o.drum && Math.sin(o.ph * 0.3 + o.base) > 0.2); slSync(o);
          if (car && speed > 7 && Math.hypot(o.x - f.x, o.z - f.z) < 1.8) slKnock(E, o);
        }
        for (const ds of [-9, -4.5, 0, 4.5, 9]) for (const lat of [-4.5, 4.5]) SL_BLOCK.push(slXZ(R, E.s + ds, lat));
        if ((E.blT = (E.blT || 0) - dt) <= 0){ E.blT = 0.25; E.blN = (E.blN || 0) + 1; const C = [0xffd166, 0xff4fa3, 0x5ef2ff, 0x9dff6a, 0xff8a3a], col = new THREE.Color();
          for (let i = 0; i < E.bulbs.count; i++) E.bulbs.setColorAt(i, col.setHex(C[(i + E.blN) % C.length]).multiplyScalar(HDR * lerp(0.7, 1.4, game.darkness))); E.bulbs.instanceColor.needsUpdate = true; }
        slMusic(dt, cen.x, cen.z, false);
        if ((E.say = (E.say || 0) - dt) <= 0 && d < 60){ E.say = 2 + Math.random() * 2; slSay(slPick(E.mem), slPick(['Jolly!', 'Festival time!', 'Dance!', 'Semma!', 'Drums louder!']), 1.6, '#f0e0ff'); }
        slPassBonus(E, d, speed, 'FESTIVAL FRIEND', 800, 14);
        E.hud = E.done ? 'The festival goes on!' : d > 40 ? `Festival ahead · ${Math.round(d)} m` : 'Slow down to pass · H to honk along!';
        if ((E.done && d > 70) || E.t > E.limit || d > 420) return { msg: '' };
      } },
  };
  function slEventOK(){
    const f = focus();
    return game.state === 'play' && game.mode === 'free' && !game.mission && game.heat === 0 && !game.sprint && !game.loopRun && !game.inPlane && !game.inSpace && !game.inRocket && !game.onFoot && !!game.player && Math.abs(f.x) < 440 && Math.abs(f.z) < 440;
  }
  function slEventStart(kind){
    if (SLEV.cur) slEventEnd(null);
    const K = SLEV_KINDS[kind], f = focus(); if (!K || !f) return false;
    const E = { kind, K, t: 0, stage: 0, objs: [], people: [], tgt: null, hud: '' };
    if (K.start(E, f) === false){ freeObj(...E.objs, ...E.people.map(p => p.m)); return false; }
    E.beacon = makeBeacon(K.color, K.label); E.objs.push(E.beacon);
    SLEV.cur = E; SLEV.last = kind; slArrow.material.color.setHex(K.color);
    $('slEv').hidden = false; $('slEvT').textContent = K.title; $('slEvT').style.color = K.css;
    blip(660, .12, 'triangle'); setTimeout(() => blip(880, .15, 'triangle'), 140);
    return true;
  }
  function slEventEnd(msg, sub, css){
    const E = SLEV.cur; if (!E) return; SLEV.cur = null;
    for (const p of E.people) p.gone = true; if (E.bike) E.bike.gone = true; if (E.auto) E.auto.gone = true;
    freeObj(...E.objs, ...E.people.map(p => p.m)); SL_BLOCK.length = 0;
    $('slEv').hidden = true; slArrow.visible = false; SLEV.wait = 140 + Math.random() * 80;
    if (msg) banner(msg, sub || '', css);
  }
  function slEventTick(dt, f, speed){
    const E = SLEV.cur;
    if (!E){
      if (game.mode !== 'free') return; SLEV.wait -= dt;
      if (SLEV.wait <= 0){ if (!slEventOK() || !slEventStart(slPick(Object.keys(SLEV_KINDS).filter(k => k !== SLEV.last)))) SLEV.wait = 8; }
      return;
    }
    if (game.mode !== 'free' || game.mission || game.heat >= 3 || game.inSpace || game.inRocket){ slEventEnd(null); return; }
    E.t += dt; E.fineT = (E.fineT || 0) - dt;
    const r = E.K.update(E, dt, f, speed);
    if (r){ slEventEnd(r.msg, r.sub, r.css); return; }
    if (E.tgt){
      E.beacon.visible = true; E.beacon.position.set(E.tgt.x, 0, E.tgt.z); E.beacon.userData.ring.rotation.z += dt;
      const d = Math.hypot(E.tgt.x - f.x, E.tgt.z - f.z); slArrow.visible = d > 24 && !game.inPlane;
      if (slArrow.visible){ slArrow.position.set(f.x + (f.vx || 0) * dt, (f.y || 0) + (game.onFoot ? 3 : 4.2) + (game.waypoint ? 1.4 : 0) + Math.sin(game.time * 4) * .15, f.z + (f.vz || 0) * dt); slArrow.rotation.y = Math.atan2(E.tgt.x - f.x, E.tgt.z - f.z); }
    } else { E.beacon.visible = false; slArrow.visible = false; }
    if ($('slEvO').textContent !== E.hud) $('slEvO').textContent = E.hud;
  }
  // stop by Auto Anna and press F to give him a lift
  MARK_FINDERS.push((speed, f) => {
    const E = SLEV.cur; if (!E || E.kind !== 'auto' || E.stage !== 0 || game.onFoot || Math.hypot(f.x - E.drv.x, f.z - E.drv.z) > 11) return null;
    return { label: 'Give Auto Anna a lift', go: () => { E.stage = 2; E.drv.m.visible = false; game.player.vx = game.player.vz = 0; banner('', 'Drive Auto Anna to the garage', 'var(--gold)'); blip(660, .1, 'triangle'); } };
  });

  // ---- your horn (H): people notice, festival crowds cheer ----
  function slPlayerHorn(...a){ return api.slPlayerHorn.apply(this, a); }   // wrappable: wrap('slPlayerHorn', next => …)
  function slPlayerHornBase(){
    if (SL.hornCD > 0 || !game.player || game.onFoot || game.inPlane || game.inSpace || game.inRocket) return; SL.hornCD = 0.35;
    slHorn(game.player.x, game.player.z, game.player.spec && (game.player.spec.auto || game.player.spec.bike), true);
    const E = SLEV.cur;
    if (E && E.kind === 'festival' && Math.hypot(game.player.x - E.tgt.x, game.player.z - E.tgt.z) < 40 && E.horns < 6){ E.horns++; addStyle('FESTIVAL HORN', 120); slSay(slPick(E.mem), slPick(['Ohhh!', 'Super!', 'Again!', 'Jolly!']), 1.4, '#f0e0ff'); }
    else if (E && E.kind === 'wedding' && Math.hypot(game.player.x - E.tgt.x, game.player.z - E.tgt.z) < 30) slSay(slPick(E.mem), 'Wait your turn!', 1.4, '#ffe2f0');
    else { const p = peds.find(p => p.on && p.m.visible && !p.slRole && !(p.ko > 0) && Math.hypot(p.x - game.player.x, p.z - game.player.z) < 14); if (p && Math.random() < 0.6) slSay(p, slPick(['Hey!', 'What?!', 'Dei!']), 1.2); }
  }
  addEventListener('keydown', e => {
    if (e.repeat || game.rebinding || game.state !== 'play' || (e.target && e.target.id === 'adminIn')) return;
    if (keyCode(e.code) === 'KeyH' && !game.inSpace && !game.inRocket) slPlayerHorn();
  });

  // ---- minimap and world map: search circle, CCTV, the event marker ----
  function slMinimap(dot, s){
    if (game.mode === 'free'){
      mm.strokeStyle = 'rgba(255,90,216,.35)'; mm.lineWidth = 1.5 / s; for (const c of SLCAM){ mm.beginPath(); mm.arc(c.x, c.z, 40, 0, Math.PI * 2); mm.stroke(); }
      for (const c of SLCAM){ mm.fillStyle = c.flash > 0 ? '#ffffff' : '#ff5ad8'; mm.fillRect(c.x - 4 / s, c.z - 4 / s, 8 / s, 8 / s); }
    }
    if (SLS.on && game.heat > 0){ const a = 0.55 - 0.35 * clamp(game.evadeT / 10, 0, 1) + 0.12 * Math.sin(game.time * 5);
      mm.fillStyle = `rgba(255,48,72,${(a * 0.7).toFixed(3)})`; mm.beginPath(); mm.arc(SLS.x, SLS.z, SLS.r, 0, Math.PI * 2); mm.fill();
      mm.strokeStyle = (performance.now() / 300 | 0) % 2 ? 'rgba(255,48,72,.9)' : 'rgba(47,107,255,.9)'; mm.lineWidth = 4 / s; mm.stroke(); }
    if (L.planeChase.on) L.planeChase.mini(mm, s, L.focus());   // the fighter jets after a plane you took
    for (const c of SL.calls) dot(c.p.x, c.p.z, 6, '#ffd166');
    const E = SLEV.cur; if (E && E.tgt) dot(E.tgt.x, E.tgt.z, 10, '#' + new THREE.Color(E.K.color).getHexString());
  }
  function slTgt(){ const E = SLEV.cur; return E && E.tgt ? [E.tgt.x, E.tgt.z, '#' + new THREE.Color(E.K.color).getHexString()] : null; }
  MAP_DRAWERS.push({
    places(add){ if (game.mode === 'free') SLCAM.forEach((c, i) => add({ id: 'cctv' + i, kind: 'secret', ic: 'camera', col: '#ff5ad8', x: c.x, z: c.z, name: 'CCTV camera', lab: 'CCTV', what: 'It sees every crime near it', imp: 8, k0: 0.3, lk: 0.9 })); },
    world(g, X, Z, k){
      if (SLS.on && game.heat > 0){ g.fillStyle = 'rgba(255,48,72,.35)'; g.strokeStyle = '#ff3048'; g.lineWidth = 2; g.beginPath(); g.arc(X(SLS.x), Z(SLS.z), Math.max(8, SLS.r * k), 0, Math.PI * 2); g.fill(); g.stroke(); }
      const E = SLEV.cur; if (E && E.tgt){ g.fillStyle = '#' + new THREE.Color(E.K.color).getHexString(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(X(E.tgt.x), Z(E.tgt.z), 7 + Math.sin(performance.now() / 200) * 2, 0, Math.PI * 2); g.fill(); g.stroke(); }
    }
  });

  // ---- every frame ----
  onHook('frame', (realDt, dt) => {
    slShutters(dt); slLEDs(realDt); slBubbles(dt);
    if (game.heat <= 0){ SLS.on = false; SLS.live = false; SLS.fix = 0; }
    if (SL.noteT > 0 && (SL.noteT -= realDt) <= 0) $('slNote').hidden = true;
  });
  onHook('start', () => { slEventEnd(null); SLEV.wait = 75; SL.calls.length = 0; for (const p of peds) if (p.slRole) slEndRole(p); SLS.on = SLS.live = false; });
  onHook('event', (type, d) => { if ((type === 'trick' && d.pts >= 250) || type === 'takedown') slFilm(focus()); });
  onHook('play', (dt, speed) => {
    const f = focus(); SL_BLOCK.length = 0; if (!f || !game.player || game.inSpace || game.inRocket || game.inPlane){ SL.lastV = 0; return; }
    SL.shoutT -= dt; SL.filmCD -= dt; SL.hitCD -= dt; SL.hornCD -= dt;
    const car = !game.onFoot;
    // people who stopped to film, call or argue
    for (const p of peds){
      if (p.slRole){ if (!p.on || p.ko > 0 || !(p.stay > 0)) slEndRole(p); else slPose(p, f, dt); }
      else if (p.slPhone) slPhoneOff(p);
      // a near miss: they jump out of the way and shout
      if (car && p.dodge > 1.02 && !p.slShout && speed > 8){ p.slShout = true; if (SL.shoutT <= 0){ SL.shoutT = 0.5; slSay(p, slPick(SL_SHOUT), 1.8); slVoice(p.x, p.z, Math.random() < .5); } }
      if (!(p.dodge > 0)) p.slShout = false;
    }
    // knocking someone over
    if (car && speed > 5 && game.mode === 'free'){ const sz = game.player.spec.size || [2, 0.6, 4.4], s = Math.sin(game.player.h), c = Math.cos(game.player.h);
      for (const p of peds){ if (!p.on || p.ko > 0 || !p.m.visible || p.y > 1 || Math.abs(p.x - game.player.x) > 3.5 || Math.abs(p.z - game.player.z) > 3.5) continue;
        const dx = p.x - game.player.x, dz = p.z - game.player.z; if (Math.abs(dx * s + dz * c) < sz[2] / 2 + 0.35 && Math.abs(dx * c - dz * s) < sz[0] / 2 + 0.3) slSlam(p); } }
    // a crash: people nearby get their phones out
    const v = car ? Math.hypot(game.player.vx, game.player.vz) : 0; if (SL.lastV - v > 9 && SL.lastV > 14) slFilm(f); SL.lastV = v;
    if (game.mode === 'free'){ if ((SL.argueT -= dt) <= 0){ SL.argueT = 18 + Math.random() * 14; slArgue(f); } slCalls(dt, f); }
    slEventTick(dt, f, speed);
    // traffic honks when you (or a parade) block the road
    for (const t of game.traffic){
      t.slHC = (t.slHC || 0) - dt; if (t.hit > 0 || Math.abs(t.x - f.x) + Math.abs(t.z - f.z) > 110){ t.slB = 0; continue; }
      const fx = Math.sin(t.h), fz = Math.cos(t.h), ahead = (x, z, r) => { const dx = x - t.x, dz = z - t.z, a = dx * fx + dz * fz; return a > 0 && a < r && Math.abs(dx * fz - dz * fx) < 3; };
      const byMe = ahead(f.x, f.z, 16), blocked = t.speed < 1.5 && (byMe || SL_BLOCK.some(b => ahead(b.x, b.z, 26)));
      if (!blocked){ t.slB = 0; continue; }
      t.slB = (t.slB || 0) + dt;
      if (t.slB > (byMe ? 1.8 : 3) && t.slHC <= 0){ t.slHC = byMe ? 2.5 + Math.random() * 2 : 4 + Math.random() * 5; slHorn(t.x, t.z, t.spec && t.spec.auto); if (byMe || Math.random() < 0.5) slSay(t, slPick(SL_HONK), 1.6, '#ffe9a8', 2.6); }
    }
  });
}
