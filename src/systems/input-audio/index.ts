// @ts-nocheck — converted from src/legacy/160-input-audio.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, SET, api, clamp, define, game, keys, raw, store } from '@core';

/** boots exactly where src/legacy/160-input-audio.js used to run (src/modules/index.ts) */
export const slot = '160-input-audio';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly isTouch: any;
    setMuted: any;
    audioBus: any;
    toBus: any;
    initAudio: any;
    readonly ENGINE_VOICE: any;
    readonly ENGINE_PROFILES: any;
    readonly ENGINE_OF: any;
    readonly engineProfile: any;
    makeEngineCycle: any;
    readonly ES: any;
    landThud: any;
    updateEngineSound: any;
    sfxOsc: any;
    sfxNoise: any;
    blip: any;
    afterburnerBang: any;
    afterburnerPop: any;
    airBrakeSound: any;
    reverseClunk: any;
  }
}

export function init(): void {
  const { camera, SURF, statsFor, endMission, cine, nextCine, noiseBuffer } = LG;
  define({ setEngineVoice: setEngineVoiceBase, exhaustPop: exhaustPopBase, blowOff: blowOffBase,
    gearClunk: gearClunkBase, updateEngineSound: updateEngineSoundBase });   // wrappable: wrap('setEngineVoice', next => …)
  provide({ get isTouch(){ return isTouch; }, setMuted, audioBus, toBus, initAudio,
    get ENGINE_VOICE(){ return ENGINE_VOICE; }, get ENGINE_PROFILES(){ return ENGINE_PROFILES; },
    get ENGINE_OF(){ return ENGINE_OF; }, get engineProfile(){ return engineProfile; }, makeEngineCycle,
    get ES(){ return ES; }, landThud, updateEngineSound, sfxOsc, sfxNoise, blip, afterburnerBang, afterburnerPop,
    airBrakeSound, reverseClunk });
  /* ================= input ================= */
  // keys / raw (what is held) are in src/core/input.ts
  const K = { ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hand', ShiftLeft: 'nos', ShiftRight: 'nos', KeyN: 'nos' };
  addEventListener('keydown', e => {
    if (e.target && e.target.id === 'adminIn') return;
    if (game.rebinding) return;
    const code = LG.keyCode(e.code);   // your own key choices (Controls) turn into the game's keys here
    if (cine.active && game.state === 'play' && (code === 'Space' || code === 'Enter') && !e.repeat){ e.preventDefault(); nextCine(); return; }
    if (code === 'Backquote'){ e.preventDefault(); LG.toggleAdmin(); return; }
    raw[code] = true;
    if (code === 'KeyV' && !e.repeat && (game.state === 'play' || game.state === 'map')){ LG.toggleWorldMap(); return; }
    if (K[code] && !(code === 'KeyN' && game.inPlane && !game.inPlane.acKind)){ keys[K[code]] = true; if (game.state === 'play') e.preventDefault(); }
    if (e.repeat) return;
    if (code === 'Escape'){ if (game.state === 'map') LG.toggleWorldMap(false); else if (game.state === 'play') LG.openMenu(); else if (game.state === 'garage') LG.closeGarage(); else if (game.state === 'character') LG.closeChar(); else if (game.state === 'menu' && game.mode) LG.resume(); }
    if (game.state !== 'play') return;
    if (code === 'KeyC') LG.cycleCam();
    if (code === 'KeyM'){ setMuted(!game.muted); LG.banner('', game.muted ? 'Sound off' : 'Sound on'); }
    if (code === 'KeyQ') LG.cycleRadio();
    if (code === 'KeyR') LG.resetCar();
    if ((code === 'KeyF' || code === 'KeyE') && game.inSpace && !game.inSurface && LG.earthEaten()){ LG.leaveSpace(); return; }
    if (code === 'KeyF' || code === 'KeyE') LG.useAction();
    if (code === 'KeyX' && game.mission) endMission(false, 'Mission quit');
    if (code === 'KeyT'){ game.WX.clock = false; game.dayT = (game.dayT + 1 / 12) % 1; game.skyTimer = 0; }
    if (code === 'KeyH' && game.inSpace && !game.inSurface) LG.hyperdrive();
    if (code === 'KeyP' && game.inSpace && !game.inSurface && game.hyperT <= 0) LG.summonBlackHole();
    if (code === 'KeyG' && game.inSpace && !game.inSurface) LG.cycleTarget(e.shiftKey);
    if (code === 'KeyY'){ game.WX.manual = true; game.rainTarget = game.rainTarget ? 0 : 1; game.weatherT = 120; LG.banner(game.rainTarget ? 'RAIN' : 'CLEAR SKIES', game.rainTarget ? 'Roads are slippery' : '', 'var(--sakura)'); }
  });
  addEventListener('keyup', e => { const code = LG.keyCode(e.code); raw[code] = false; if (K[code] && !(code === 'KeyN' && (raw.ShiftLeft || raw.ShiftRight))) keys[K[code]] = false; });   // N moves the jet's wheels: letting go of it must not switch off the afterburner
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; for (const k in raw) raw[k] = false; if (game.state === 'play') LG.openMenu(); });   // clicking another window pauses the game
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (isTouch) document.body.classList.add('touch');
  document.querySelectorAll('#touch button').forEach(b => {
    const k = b.dataset.k, a = b.dataset.a;
    b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (a){ if (game.state === 'play') tapAction(a); return; } keys[k] = true; try { b.setPointerCapture(e.pointerId); } catch(_){} });
    const off = () => { if (k) keys[k] = false; b.classList.remove('on'); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  });

  // the on-screen buttons do what the keyboard keys do
  function tapAction(a){
    if (a === 'use') LG.useAction();
    else if (a === 'zap') LG.fireBlaster();
    else if (a === 'lock' && game.inSpace && !game.inSurface) LG.cycleTarget(false);
    else if (a === 'hyper' && game.inSpace && !game.inSurface) LG.hyperdrive();
  }
  document.querySelectorAll('#tbar button').forEach(b => b.addEventListener('pointerdown', e => {
    e.preventDefault(); const a = b.dataset.a;
    if (a === 'map'){ if (game.state === 'play' || game.state === 'map') LG.toggleWorldMap(); return; }
    if (game.state !== 'play') return;
    if (a === 'menu') LG.openMenu(); else if (a === 'cam') LG.cycleCam(); else if (a === 'reset') LG.resetCar();
  }));

  /* ================= audio ================= */
  // sound starts OFF (the player asked for a quiet game); M or the menu button turns it on, and the choice is remembered
  game.actx = null; game.engGain = undefined; game.siren = undefined; game.sirenGain = undefined; game.muted = store.get('roadRiot.muted') !== '0';
  function setMuted(m){ game.muted = m; store.set('roadRiot.muted', m ? '1' : '0'); const b = $('soundBtn'); if (b) b.textContent = 'Sound: ' + (m ? 'Off' : 'On'); }
  // every sound goes through one mixer: a gentle compressor keeps loud crashes from clipping, and a little echo
  // (a made-up "room" so it sounds like it's happening outside, not inside your speakers)
  game.AB = null; game.siren2 = null;
  function audioBus(){
    if (game.AB) return game.AB;
    const A = game.actx, out = A.createGain(); out.gain.value = 0.95 * (typeof SET !== 'undefined' ? SET.vol : 1);
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 3.5; comp.attack.value = 0.005; comp.release.value = 0.22;
    // dull and ears: wide open, until high g makes everything sound far away (src/features/g-force); near skips them
    const dull = A.createBiquadFilter(), ears = A.createGain(); dull.type = 'lowpass'; dull.frequency.value = 24000; dull.connect(ears); ears.connect(comp);
    out.connect(dull); comp.connect(A.destination);
    // the echo: stereo noise that fades away, a bit darker at the end (like sound bouncing off buildings)
    const len = Math.round(A.sampleRate * 2.2), ir = A.createBuffer(2, len, A.sampleRate);
    for (let ch = 0; ch < 2; ch++){ const d = ir.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++){ const t = i / len, k = 0.25 + 0.7 * (1 - t); lp += k * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - t, 3.2) * (i < A.sampleRate * 0.012 ? 0 : 1); } }
    const rev = A.createConvolver(); rev.buffer = ir; const wet = A.createGain(); wet.gain.value = 0.3; const send = A.createGain();
    send.connect(rev); rev.connect(wet); wet.connect(dull);
    return (game.AB = { out, send, dull, ears, near: comp });
  }
  // connect a sound to the mixer, with a bit of it sent into the echo
  function toBus(node, echo){ const B = audioBus(); node.connect(B.out); if (echo){ const g = game.actx.createGain(); g.gain.value = echo; node.connect(g); g.connect(B.send); } }
  function initAudio(){
    if (game.actx){ if (game.actx.resume) game.actx.resume(); return; }
    try {
      game.actx = new (window.AudioContext || window.webkitAudioContext)();
      audioBus();
      buildEngineSound();
      // police siren: two slightly out-of-tune voices through a horn-shaped filter, so it sounds like a real speaker
      game.sirenGain = game.actx.createGain(); game.sirenGain.gain.value = 0;
      const horn = game.actx.createBiquadFilter(); horn.type = 'peaking'; horn.frequency.value = 1300; horn.Q.value = 1.4; horn.gain.value = 8;
      const sl = game.actx.createBiquadFilter(); sl.type = 'lowpass'; sl.frequency.value = 3200;
      game.siren = game.actx.createOscillator(); game.siren.type = 'triangle'; game.siren2 = game.actx.createOscillator(); game.siren2.type = 'square'; game.siren2.detune.value = 12;
      const s2g = game.actx.createGain(); s2g.gain.value = 0.18; game.siren.connect(horn); game.siren2.connect(s2g); s2g.connect(horn); horn.connect(sl); sl.connect(game.sirenGain); toBus(game.sirenGain, 0.35);
      game.siren.start(); game.siren2.start();
    } catch (e){ game.actx = null; }
  }
  // ---- engine sound: a synthesized piston engine with gears, burble, turbo whistle, exhaust pops and tyre screech ----
  // each car gets its own voice from its cylinder count (a 4-cylinder buzzes higher, a V12 sings, a V8 rumbles)
  const ENGINE_VOICE = { hatch: [4, 0, 'even'], legend: [6, 1, 'even'], sunset: [6, 0, 'even'], rally: [4, 1, 'boxer'], tusker: [8, 0, 'cross'], kaze: [6, 1, 'even'], hyper: [8, 1, 'cross'], nebula: [12, 0, 'even'], blaze: [6, 1, 'even'], shadow: [6, 1, 'even'], sedan: [4, 0, 'even'], compact: [4, 0, 'even'], suv: [6, 0, 'even'], coupe: [6, 0, 'even'], cop: [8, 0, 'cross'] };
  /* ---- the engine: how a real one makes its sound ----
     Every time a cylinder fires, a sharp bang of hot gas shoots into the exhaust. The bangs come faster as the revs rise.
     The exhaust pipe and silencer then ring at their own fixed notes (they don't change with revs), and that ring is
     what makes a V8 rumble, a V12 scream or a little car rasp. So the bangs are a looping sample that plays faster with
     the revs, and the pipe is a set of fixed filters, different for each car. (Speeding up a whole engine recording
     instead sounds like a fast-forwarded tape: buzzy and fake.) */
  // each car's engine: cylinders, firing style, idle and redline revs, three pipe resonances [Hz, width, boost],
  // an echo inside the pipe [ms], how open the silencer is [off-throttle Hz, full-throttle Hz], deep rumble, rev howl and volume
  const ENGINE_PROFILES = {
    muscle: { cyl: 8, style: 'cross', idle: 700, red: 6400, f: [[80, 1.1, 11], [250, 1.4, 6], [820, 1.2, 2]], echo: 5.6, muf: [520, 2300], sub: 0.2, howl: [2.0, 0.2], vol: 1.0 },
    supercar: { cyl: 12, style: 'even', idle: 1000, red: 8800, f: [[150, 1.0, 5], [620, 2.0, 8], [1850, 2.4, 7]], echo: 2.3, muf: [1300, 6500], sub: 0.03, howl: [4.4, 1.0], vol: 1.0 },
    racer: { cyl: 6, style: 'even', idle: 1100, red: 9400, f: [[210, 1.0, 4], [900, 1.8, 8], [2500, 2.2, 6]], echo: 1.7, muf: [1500, 7000], sub: 0.02, howl: [5.0, 0.9], vol: 1.0 },
    six: { cyl: 6, style: 'even', idle: 800, red: 7300, f: [[110, 1.2, 8], [400, 1.5, 6], [1150, 1.5, 4]], echo: 3.0, muf: [800, 3800], sub: 0.06, howl: [3.4, 0.45], vol: 1.0 },
    four: { cyl: 4, style: 'even', idle: 850, red: 6800, f: [[130, 1.2, 7], [480, 1.6, 6], [1350, 1.6, 4]], echo: 3.6, muf: [750, 3200], sub: 0.04, howl: [3.0, 0.35], vol: 1.0 },
    boxer: { cyl: 4, style: 'boxer', idle: 850, red: 7400, f: [[95, 1.2, 10], [340, 1.4, 6], [1100, 1.4, 4]], echo: 4.4, muf: [700, 3300], sub: 0.09, howl: [2.6, 0.4], vol: 1.0 },
    bike: { cyl: 4, style: 'even', idle: 1300, red: 12500, f: [[220, 1.0, 4], [820, 1.8, 7], [2400, 2.0, 6]], echo: 1.5, muf: [1400, 7000], sub: 0.01, howl: [5.0, 0.8], vol: 1.1 },
    single: { cyl: 1, style: 'even', idle: 950, red: 5200, f: [[140, 1.5, 9], [430, 2.0, 5], [1000, 1.5, 3]], echo: 4.0, muf: [600, 1900], sub: 0.05, howl: [1.5, 0.1], vol: 1.5 },
  };
  const ENGINE_OF = { hatch: 'four', sedan: 'four', compact: 'four', coupe: 'four', suv: 'six', legend: 'six', sunset: 'muscle', tusker: 'muscle', crusher: 'muscle', swat: 'muscle', cop: 'muscle', tide: 'six',
    rally: 'boxer', kaze: 'racer', blaze: 'racer', aero: 'racer', hyper: 'supercar', shadow: 'supercar', nebula: 'supercar', phantom: 'supercar', viper: 'bike', auto: 'single' };
  const engineProfile = id => ENGINE_PROFILES[ENGINE_OF[id] || 'four'];
  // one full engine cycle (two crank turns at 1000 rpm): a sharp bang for each cylinder plus the slower push of gas behind it.
  // Cross-plane V8s fire unevenly (that's the burble), boxers lopsidedly; coasting bangs are softer, with the odd crackle
  const cycleCache = {};
  function makeEngineCycle(cyl, style, load){
    const key = cyl + style + load; if (cycleCache[key]) return cycleCache[key];
    const sr = game.actx.sampleRate, L = Math.round(sr * 0.12), d = new Float32Array(L), spacing = L / cyl;
    const cross = [0, 0.8, 2.2, 3, 4, 4.85, 6.15, 7], boxer = [0, 1.15, 2, 3.1];
    let seed = cyl * 977 + (load ? 13 : 7) + style.length; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const tau = sr * (load ? 0.0007 : 0.001), push = Math.round(sr * (load ? 0.0035 : 0.005));
    for (let k = 0; k < cyl; k++){
      const slot = style === 'cross' && cyl === 8 ? cross[k] : style === 'boxer' && cyl === 4 ? boxer[k] : k;
      const pos = Math.round(slot * spacing), amp = (0.78 + rnd() * 0.44) * (load ? 1 : 0.42);
      for (let i = 0; i < tau * 10; i++){ const env = Math.exp(-i / tau) * (1 - Math.exp(-i / (sr * 0.00012))); d[(pos + i) % L] += amp * env * (1 + (rnd() * 2 - 1) * (load ? 0.3 : 0.5)); }
      for (let i = 0; i < push; i++) d[(pos + i) % L] += amp * 0.35 * Math.sin(Math.PI * i / push);
      if (!load && rnd() < 0.35){ const p2 = (pos + Math.round(spacing * 0.5)) % L; for (let i = 0; i < tau * 6; i++) d[(p2 + i) % L] += 0.25 * Math.exp(-i / tau) * (rnd() * 2 - 1); }
    }
    let mean = 0; for (let i = 0; i < L; i++) mean += d[i]; mean /= L; let pk = 0; for (let i = 0; i < L; i++){ d[i] -= mean; pk = Math.max(pk, Math.abs(d[i])); }
    for (let i = 0; i < L; i++) d[i] = d[i] / pk * 0.9;
    const buf = game.actx.createBuffer(1, L, sr); buf.copyToChannel(d, 0); return (cycleCache[key] = buf);
  }
  function setEngineVoice(...a){ return api.setEngineVoice.apply(this, a); }   // wrappable: wrap('setEngineVoice', next => …)
  function setEngineVoiceBase(id){
    if (ES.voice === id || !ES.cyc) return; ES.voice = id;
    const P = engineProfile(id), t = game.actx.currentTime;
    for (const k of ['on', 'off']){ if (ES[k]) try { ES[k].stop(); } catch (e){} const src = game.actx.createBufferSource(); src.buffer = makeEngineCycle(P.cyl, P.style, k === 'on'); src.loop = true; src.playbackRate.value = ES.rpm / 1000; src.connect(ES[k + 'G']); src.start(); ES[k] = src; }
    // tune this car's exhaust pipe
    P.f.forEach(([hz, q, g], i) => { const F = ES.pipe[i]; F.frequency.setValueAtTime(hz, t); F.Q.setValueAtTime(q, t); F.gain.setValueAtTime(g, t); });
    ES.echo1.delayTime.setValueAtTime(P.echo / 1000, t); ES.echo2.delayTime.setValueAtTime(P.echo / 500, t);
    ES.rpm = Math.max(ES.rpm, P.idle);
  }
  const ES = { rpm: 900, gear: 0, shiftT: 0, popT: 0, popAcc: 0, wasGas: false, bovT: 0 };
  game.engNoise = null;
  function buildEngineSound(){
    const A = game.actx, osc = (type) => { const o = A.createOscillator(); o.type = type; o.start(); return o; }, gain = v => { const g = A.createGain(); g.gain.value = v; return g; };
    game.engNoise = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const nd = game.engNoise.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    const noiseSrc = () => { const s = A.createBufferSource(); s.buffer = game.engNoise; s.loop = true; s.start(); return s; };
    game.engGain = gain(0); toBus(game.engGain, 0.07);
    // tone: fundamental + sub-octave rumble + detuned harmonic, driven through soft distortion and a body resonance
    ES.o1 = osc('sawtooth'); ES.o2 = osc('square'); ES.o3 = osc('sawtooth'); ES.o3.detune.value = 9;
    const mix = gain(1); [[ES.o1, 0.5], [ES.o2, 0.32], [ES.o3, 0.18]].forEach(([o, v]) => { const g = gain(v); o.connect(g); g.connect(mix); });
    const shaper = A.createWaveShaper(), curve = new Float32Array(1024); for (let i = 0; i < 1024; i++){ const x = i / 512 - 1; curve[i] = Math.tanh(x * 2.6); } shaper.curve = curve;
    const body = A.createBiquadFilter(); body.type = 'peaking'; body.frequency.value = 160; body.Q.value = 1.2; body.gain.value = 7;
    ES.lp = A.createBiquadFilter(); ES.lp.type = 'lowpass'; ES.lp.Q.value = 1.4; ES.lp.frequency.value = 600;
    ES.am = gain(0.75);
    mix.connect(shaper); shaper.connect(body); body.connect(ES.lp); ES.lp.connect(ES.am); ES.am.connect(game.engGain);
    // the engine: the bangs (two looping cycles, pulling and coasting, crossfaded) -> the exhaust pipe's three resonances ->
    // the echo inside the pipe -> the silencer (opens up with throttle) -> a touch of warmth -> out
    ES.cyc = gain(1); ES.onG = gain(0); ES.offG = gain(1); ES.onG.connect(ES.cyc); ES.offG.connect(ES.cyc);
    ES.pipe = [0, 1, 2].map(() => { const F = A.createBiquadFilter(); F.type = 'peaking'; return F; });
    ES.cyc.connect(ES.pipe[0]); ES.pipe[0].connect(ES.pipe[1]); ES.pipe[1].connect(ES.pipe[2]);
    const pipeSum = gain(1); ES.pipe[2].connect(pipeSum);
    ES.echo1 = A.createDelay(0.05); ES.echo2 = A.createDelay(0.05); const e1 = gain(0.55), e2 = gain(0.3);
    ES.pipe[2].connect(ES.echo1); ES.echo1.connect(e1); e1.connect(pipeSum); ES.pipe[2].connect(ES.echo2); ES.echo2.connect(e2); e2.connect(pipeSum);
    ES.cycLP = A.createBiquadFilter(); ES.cycLP.type = 'lowpass'; ES.cycLP.Q.value = 0.6; ES.cycLP.frequency.value = 1400;
    const lp2 = A.createBiquadFilter(); lp2.type = 'lowpass'; lp2.Q.value = 0.5; lp2.frequency.value = 9000;
    const hp = A.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 28; hp.Q.value = 0.7;
    pipeSum.connect(ES.cycLP); ES.cycLP.connect(lp2); lp2.connect(hp); ES.lp2 = lp2;
    const warm = A.createWaveShaper(), wc = new Float32Array(2048); for (let i = 0; i < 2048; i++){ const x = i / 1024 - 1; wc[i] = Math.tanh(x * 1.4) / Math.tanh(1.4); } warm.curve = wc;
    ES.drive = gain(1); ES.post = gain(0.8); hp.connect(ES.drive); ES.drive.connect(warm); warm.connect(ES.post);
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.12;
    ES.cycOut = gain(0); ES.post.connect(comp);
    // howl: a resonance that sweeps up with the revs (the scream of a high-revving engine)
    ES.howl = A.createBiquadFilter(); ES.howl.type = 'bandpass'; ES.howl.Q.value = 4; ES.howl.frequency.value = 600; ES.howlG = gain(0); pipeSum.connect(ES.howl); ES.howl.connect(ES.howlG); ES.howlG.connect(comp);
    comp.connect(ES.cycOut); ES.cycOut.connect(game.engGain);
    // deep rumble under it all: a sine an octave below the firing note (big engines shake the floor)
    ES.sub = osc('sine'); ES.subLP = A.createBiquadFilter(); ES.subLP.type = 'lowpass'; ES.subLP.frequency.value = 160; ES.subG = gain(0); ES.sub.connect(ES.subLP); ES.subLP.connect(ES.subG); ES.subG.connect(game.engGain);
    // the tyres on the road (a low hum that grows with speed) and gravel / grass crunching off-road
    ES.roadF = A.createBiquadFilter(); ES.roadF.type = 'lowpass'; ES.roadF.frequency.value = 380; ES.roadG = gain(0); noiseSrc().connect(ES.roadF); ES.roadF.connect(ES.roadG); toBus(ES.roadG, 0);
    ES.gravF = A.createBiquadFilter(); ES.gravF.type = 'bandpass'; ES.gravF.Q.value = 0.6; ES.gravF.frequency.value = 900; ES.gravG = gain(0); ES.gravAM = gain(1); noiseSrc().connect(ES.gravF); ES.gravF.connect(ES.gravAM); ES.gravAM.connect(ES.gravG); toBus(ES.gravG, 0.05);
    // turbo: the whistle (two tones) plus the rush of air through it
    ES.tw2 = osc('sine'); ES.tw2G = gain(0); ES.tw2.connect(ES.tw2G); ES.tw2G.connect(game.engGain);
    ES.tAirF = A.createBiquadFilter(); ES.tAirF.type = 'highpass'; ES.tAirF.frequency.value = 2600; ES.tAirG = gain(0); noiseSrc().connect(ES.tAirF); ES.tAirF.connect(ES.tAirG); ES.tAirG.connect(game.engGain);
    // one nearby traffic car you can hear going past (pitch shifts as it passes: the Doppler effect)
    ES.trSrc = null; ES.trLP = A.createBiquadFilter(); ES.trLP.type = 'lowpass'; ES.trLP.frequency.value = 700; ES.trG = gain(0); ES.trPipe = A.createBiquadFilter(); ES.trPipe.type = 'peaking'; ES.trPipe.frequency.value = 140; ES.trPipe.Q.value = 1.2; ES.trPipe.gain.value = 9; ES.trPipe.connect(ES.trLP);
    ES.trPan = A.createStereoPanner ? A.createStereoPanner() : null; ES.trLP.connect(ES.trG); if (ES.trPan){ ES.trG.connect(ES.trPan); toBus(ES.trPan, 0.12); } else toBus(ES.trG, 0.12);
    // burble: a slow wobble on the volume, stronger at idle and when you lift off
    ES.lfo = osc('sine'); ES.lfoG = gain(0.2); ES.lfo.connect(ES.lfoG); ES.lfoG.connect(ES.am.gain);
    // intake / jet / rocket roar: band-passed noise
    ES.nbp = A.createBiquadFilter(); ES.nbp.type = 'bandpass'; ES.nbp.Q.value = 0.8; ES.nG = gain(0); noiseSrc().connect(ES.nbp); ES.nbp.connect(ES.nG); ES.nG.connect(game.engGain);
    // turbo whistle / turbine whine / electric rover motor
    setEngineVoice('hatch');
    ES.tw = osc('sine'); ES.twG = gain(0); ES.tw.connect(ES.twG); ES.twG.connect(game.engGain);
    // tyre screech when drifting
    const sbp = A.createBiquadFilter(); sbp.type = 'bandpass'; sbp.frequency.value = 2300; sbp.Q.value = 7; ES.sbp = sbp; ES.scG = gain(0); noiseSrc().connect(sbp); sbp.connect(ES.scG); toBus(ES.scG, 0.15);
    // a second, lower squeal so the screech has a "chirp" to it
    const sbp2 = A.createBiquadFilter(); sbp2.type = 'bandpass'; sbp2.frequency.value = 1150; sbp2.Q.value = 9; ES.sbp2 = sbp2; noiseSrc().connect(sbp2); const s2 = gain(0.6); sbp2.connect(s2); s2.connect(ES.scG);
    // wind rushing past when you go fast
    ES.windF = A.createBiquadFilter(); ES.windF.type = 'bandpass'; ES.windF.Q.value = 0.5; ES.windF.frequency.value = 900; ES.windG = gain(0); noiseSrc().connect(ES.windF); ES.windF.connect(ES.windG); toBus(ES.windG, 0);
    // ---- jet and rocket engines: a deep rumble, a rushing roar, the turbine's whine and an afterburner that crackles ----
    const brown = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), bd = brown.getChannelData(0); let bl = 0; for (let i = 0; i < bd.length; i++){ bl = (bl + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = bl * 3.5; }
    const brownSrc = () => { const s = A.createBufferSource(); s.buffer = brown; s.loop = true; s.start(0, Math.random() * 2); return s; };
    const JS = ES.jet = {};
    JS.rumLP = A.createBiquadFilter(); JS.rumLP.type = 'lowpass'; JS.rumLP.frequency.value = 120; JS.rumG = gain(0); brownSrc().connect(JS.rumLP); JS.rumLP.connect(JS.rumG); JS.rumG.connect(game.engGain);
    JS.roarF = A.createBiquadFilter(); JS.roarF.type = 'bandpass'; JS.roarF.Q.value = 0.55; JS.roarF.frequency.value = 600; JS.roarG = gain(0); noiseSrc().connect(JS.roarF); JS.roarF.connect(JS.roarG); JS.roarG.connect(game.engGain);
    JS.abLP = A.createBiquadFilter(); JS.abLP.type = 'lowpass'; JS.abLP.frequency.value = 650; JS.abLP.Q.value = 0.7;
    const abSh = A.createWaveShaper(), ac = new Float32Array(1024); for (let i = 0; i < 1024; i++){ const x = i / 512 - 1; ac[i] = Math.tanh(x * 3); } abSh.curve = ac;
    JS.abAM = gain(1); JS.abG = gain(0); brownSrc().connect(JS.abLP); JS.abLP.connect(abSh); abSh.connect(JS.abAM); JS.abAM.connect(JS.abG); JS.abG.connect(game.engGain);
    JS.w1 = osc('sine'); JS.w2 = osc('triangle'); JS.w3 = osc('sine'); JS.wG = gain(0);
    [[JS.w1, 0.6], [JS.w2, 0.25], [JS.w3, 0.3]].forEach(([o, v]) => { const g = gain(v); o.connect(g); g.connect(JS.wG); }); JS.wG.connect(game.engGain);
  }
  // an exhaust pop: a sharp crack with a low boom behind it (unburnt fuel going bang in the exhaust)
  function exhaustPop(...a){ return api.exhaustPop.apply(this, a); }   // wrappable: wrap('exhaustPop', next => …)
  function exhaustPopBase(big){
    if (!game.actx || game.muted) return;
    const t = game.actx.currentTime + 0.002, out = game.actx.createGain(); toBus(out, 0.35); const k = big ? 1.5 : 1;
    sfxNoise('bandpass', 900 + Math.random() * 900, 0.9, t, 0.05 + Math.random() * 0.04, 0.22 * k, out, 0.001);
    sfxOsc('sine', 70 + Math.random() * 40, t, 0.12 * k, 0.32 * k, out, 0.002, 38);
    if (big) sfxNoise('highpass', 3000, 0.7, t, 0.04, 0.08, out, 0.001);
  }
  // turbo blow-off: air rushing out of a valve with a fluttery "chu-tu-tu" at the end
  function blowOff(...a){ return api.blowOff.apply(this, a); }   // wrappable: wrap('blowOff', next => …)
  function blowOffBase(){
    if (!game.actx || game.muted) return;
    const t = game.actx.currentTime + 0.003, ch = game.actx.createGain(); toBus(ch, 0.2); ch.gain.setValueAtTime(1, t);
    const f = sfxNoise('bandpass', 3600, 1.4, t, 0.55, 0.16, ch, 0.01); f.frequency.setValueAtTime(3800, t); f.frequency.exponentialRampToValueAtTime(1100, t + 0.5);
    for (let k = 0; k < 6; k++){ const tt = t + 0.18 + k * 0.045; ch.gain.setValueAtTime(1, tt); ch.gain.linearRampToValueAtTime(0.25, tt + 0.03); }
  }
  // a gear change: a little mechanical clunk
  function gearClunk(...a){ return api.gearClunk.apply(this, a); }   // wrappable: wrap('gearClunk', next => …)
  function gearClunkBase(sporty){
    if (!game.actx || game.muted) return;
    const t = game.actx.currentTime + 0.002, out = game.actx.createGain(); toBus(out, 0.1);
    sfxOsc('sine', 140, t, 0.09, 0.2, out, 0.002, 70); sfxNoise('bandpass', 1400, 2.5, t, 0.04, 0.07, out, 0.001);
    if (sporty) setTimeout(() => exhaustPop(false), 40);
  }
  // landing after a jump: the suspension bottoms out with a heavy thud and a rattle
  function landThud(k){
    if (!game.actx || game.muted) return;
    const t = game.actx.currentTime + 0.002, out = game.actx.createGain(), v = clamp(k, 0.3, 1.4); toBus(out, 0.25);
    sfxOsc('sine', 95, t, 0.3, 0.5 * v, out, 0.002, 34); sfxNoise('lowpass', 500, 0.8, t, 0.2, 0.3 * v, out, 0.002); sfxNoise('bandpass', 2600, 1.5, t + 0.03, 0.12, 0.06 * v, out, 0.002);
  }
  function engineBurst(dur, freq, type, vol){
    if (!game.actx || game.muted || !game.engNoise) return;
    const s = game.actx.createBufferSource(); s.buffer = game.engNoise; s.loopStart = Math.random(); const f = game.actx.createBiquadFilter(); f.type = type; f.frequency.value = freq; const g = game.actx.createGain(), t = game.actx.currentTime;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); toBus(g, 0.25); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  function updateEngineSound(...a){ return api.updateEngineSound.apply(this, a); }   // wrappable: wrap('updateEngineSound', next => …)
  function updateEngineSoundBase(dt, speed){
    if (!game.actx || !ES.o1) return;
    const t = game.actx.currentTime, set = (param, v, tc) => param.setTargetAtTime(v, t, tc || 0.04);
    const kind = game.onFoot ? 'off' : game.inSurface ? 'rover' : game.inSpace ? 'space' : game.inRocket ? 'rocket' : game.inPlane ? 'jet' : 'car';
    let master = 0, nG = 0, nF = 600, twG = 0, twF = 1000, scG = 0, tone = 0, cycVol = 0, rum = 0, rumF = 120, roar = 0, roarF = 600, abv = 0, wG = 0, wind = 0, windF = 900;
    const JS = ES.jet;
    if (kind === 'car' && game.player){
      const id = game.player.spec.id, [, turbo] = ENGINE_VOICE[id] || [4, 0], P = statsFor(game.player), gas = !!(keys.gas || game.nosOn) && game.mode !== null, EP = engineProfile(id), cyl = EP.cyl;
      setEngineVoice(id);
      const frac = clamp(speed / Math.max(10, P.max * 1.05), 0, 1), gears = (LG.RX.drag && LG.RX.drag.gears) || [0, 0.14, 0.28, 0.44, 0.6, 0.78, 1.01];
      let gear = 0; while (gear < 5 && frac > gears[gear + 1]) gear++;
      if (LG.RX.drag) gear = LG.RX.drag.gear;   // drag race: you change gear yourself (group R)
      else if (LG.AIG && LG.AIG.ok) gear = LG.AIG.gear;   // the gearbox that also drives the speedometer and the power cut (group AI)
      const isTurbo = !!(turbo || game.save.up.turbo), sporty = cyl >= 6 || isTurbo;
      if (gear > ES.gear && gas && speed > 3){ ES.shiftT = 0.16; gearClunk(sporty); }
      // changing down while braking: a quick blip of revs and a pop
      if (gear < ES.gear && !gas && speed > 8){ ES.rpm += EP.red * 0.2; if (sporty && Math.random() < 0.7) setTimeout(() => exhaustPop(cyl >= 8), 60); }
      ES.gear = gear;
      const inGear = (frac - gears[gear]) / (gears[gear + 1] - gears[gear]);
      // revs: from this engine's idle up to its redline in each gear (a racing engine revs much higher than a muscle car)
      let target = speed < 1 ? (gas ? EP.red * 0.4 : EP.idle) : EP.red * (0.2 + inGear * 0.76) + (gas ? EP.red * 0.04 : 0);
      if (keys.brake && speed < 1) target = EP.idle * 2.2;
      if (LG.AIG && LG.AIG.ok && !LG.RX.drag) target = Math.max(EP.idle, LG.AIG.r * EP.red);   // group AI: revs from the gearbox (drop on each upshift, kickdown flare)
      if (gas && target > EP.red * 0.97) target = (game.time * 14) % 1 < 0.5 ? EP.red : EP.red * 0.91;   // rev limiter bounce
      ES.rpm += (target - ES.rpm) * Math.min(1, dt * (ES.shiftT > 0 ? 18 : 8));
      if (ES.shiftT > 0) ES.shiftT -= dt;
      const rpm = ES.rpm, f = rpm / 60 * cyl / 2, r = clamp(rpm / EP.red, 0, 1.05);
      // the old buzzy tone generators stay silent for cars now: the sound is all bangs through the pipe
      tone = 0; set(ES.lfoG.gain, 0);
      master = (0.11 + (gas ? 0.07 : 0.02) + r * 0.07) * EP.vol * (ES.shiftT > 0 ? 0.55 : 1) * (game.camMode === 3 ? 0.85 : 1);
      // the silencer opens up with throttle and revs; nitro opens it right up
      const mufK = gas ? 0.3 + r * 0.7 : 0.08 + r * 0.25;
      set(ES.cycLP.frequency, (EP.muf[0] + (EP.muf[1] - EP.muf[0]) * mufK) * (game.nosOn ? 1.25 : 1), 0.05);
      set(ES.drive.gain, gas ? 1.1 + r * 0.9 + (game.nosOn ? 0.5 : 0) : 0.8, 0.05); set(ES.post.gain, gas ? 0.75 : 0.9, 0.05);
      set(ES.on.playbackRate, rpm / 1000, 0.03); set(ES.off.playbackRate, rpm / 1000, 0.03);
      set(ES.onG.gain, gas ? 1.0 : 0.08, 0.05); set(ES.offG.gain, gas ? 0.15 : speed < 1 ? 0.7 : 0.9, 0.05); cycVol = 1.4;
      // the rev howl (big for supercars and racers, small for muscle cars) and the deep rumble (big for V8s)
      set(ES.howl.frequency, Math.min(6000, f * EP.howl[0]), 0.05); set(ES.howlG.gain, (gas ? 0.12 + r * 0.8 : 0.04 + r * 0.12) * EP.howl[1] * (game.nosOn ? 1.3 : 1), 0.06);
      set(ES.sub.frequency, Math.max(20, f / 2), 0.05); set(ES.subG.gain, EP.sub * (gas ? 1 : 0.6) * (1 - r * 0.5), 0.08);
      // intake: a soft breath of air that rises with the revs (kept quiet so it doesn't hiss)
      nG = gas ? 0.004 + r * 0.012 : 0.002; nF = Math.min(5000, f * 4); set(ES.nbp.Q, 1.6, 0.1);
      // turbo: boost builds up a moment after you press the gas (turbo lag) and makes a rising whistle
      ES.boost = (ES.boost || 0) + ((isTurbo && gas ? r : 0) - (ES.boost || 0)) * Math.min(1, dt * (gas ? 1.6 : 5));
      const bst = ES.boost; twG = bst * 0.028 + (game.nosOn ? 0.01 : 0); twF = 2400 + bst * 4200;
      set(ES.tw2.frequency, twF * 1.51, 0.08); set(ES.tw2G.gain, bst * 0.008, 0.08); set(ES.tAirG.gain, bst * 0.006 + (game.nosOn ? 0.012 : 0), 0.1);
      // nitro: a deep rushing roar on top of the engine
      if (game.nosOn){ rum = 0.12; rumF = 150; roar = 0.04; roarF = 700 + r * 700; }
      // lift off at high revs: exhaust pops and crackles, plus a turbo blow-off
      if (ES.wasGas && !gas && rpm > 3500){ ES.popT = sporty ? 1.1 : 0.6; if (isTurbo && ES.boost > 0.3) blowOff(); }
      if (ES.popT > 0){ ES.popT -= dt; ES.popAcc += dt; if (ES.popAcc > 0.09 && Math.random() < (sporty ? 0.35 : 0.18)){ ES.popAcc = 0; exhaustPop(cyl >= 8 && Math.random() < 0.4); } }
      // hitting the rev limiter: the engine cuts in and out with the odd crackle
      if (gas && rpm > EP.red * 0.96 && Math.random() < dt * 4) exhaustPop(false);
      // nitro kicking in: a rushing whoosh and a thump
      if (game.nosOn && !ES.wasNos && !game.muted){ const t0 = game.actx.currentTime + 0.003, out = game.actx.createGain(); toBus(out, 0.3); sfxOsc('sine', 85, t0, 0.35, 0.25, out, 0.003, 40);
        const f = sfxNoise('bandpass', 400, 1.2, t0, 0.7, 0.12, out, 0.05); f.frequency.setValueAtTime(400, t0); f.frequency.exponentialRampToValueAtTime(3200, t0 + 0.6); }
      ES.wasNos = game.nosOn;
      ES.wasGas = gas;
      const sh = Math.sin(game.player.h), ch = Math.cos(game.player.h), vR = Math.abs(game.player.vx * ch - game.player.vz * sh);
      // tyres: squeal when sliding (higher and louder the more you slide), and skid under very hard braking
      const onRoad = !game.player.surf || game.player.surf === SURF.road || game.player.surf === SURF.ice, ground = game.player.y < 0.1;
      const slide = ground && speed > 8 && vR > 3 ? Math.min(0.12, (vR - 3) * 0.014) : 0, skid = ground && keys.brake && !gas && speed > 14 ? clamp((speed - 14) / 40, 0, 1) * 0.06 : 0;
      scG = onRoad ? Math.max(slide, skid) : slide * 0.25;
      if (scG > 0){ set(ES.sbp.frequency, 1750 + Math.min(vR, 16) * 55 + Math.random() * 400, 0.02); set(ES.sbp2.frequency, 900 + Math.min(vR, 16) * 25 + Math.random() * 200, 0.02); }
      // road hum, and crunching on gravel, grass, sand or snow
      set(ES.roadG.gain, ground && onRoad ? Math.min(0.06, speed * 0.0012) : 0, 0.1); set(ES.roadF.frequency, 220 + speed * 5, 0.1);
      const rough = ground && !onRoad && !game.player.onWater ? Math.min(0.14, speed * 0.004 + (slide ? 0.04 : 0)) : 0;
      set(ES.gravG.gain, rough, 0.08); set(ES.gravF.frequency, game.player.surf === SURF.sand || game.player.surf === SURF.snow ? 650 : 1300, 0.2); if (rough) set(ES.gravAM.gain, 0.5 + Math.random() * 0.9, 0.01);
      // wind gets loud at high speed
      const wk = clamp((speed - 12) / 55, 0, 1.4); wind = wk * wk * 0.06 * (game.camMode === 3 ? 0.55 : 1); windF = 500 + speed * 9;
    } else if (kind === 'jet' && game.inPlane){
      // a jet: the turbine spools up slowly (whine rising), the exhaust roars, and the afterburner adds a deep crackling thunder
      const pl = game.inPlane, rp = pl.revP || 0, bk = pl.brk || 0, off = pl.out || pl.crash > 0, big = pl.acKind === 'liner' ? 1 : 0, thr = off ? 0 : Math.max(pl.thr, rp * 0.75), A = pl.mesh.userData.ab, abk = A ? A.k : 0, air = clamp(1 - (pl.y - 450) / 450, 0.15, 1);
      ES.spool = (ES.spool || 0) + ((off ? 0 : 0.18 + thr * 0.82) - (ES.spool || 0)) * Math.min(1, dt * (pl.crash > 0 ? 6 : 0.9)); const sp = ES.spool;
      master = 0.9;
      rum = (0.08 + thr * 0.22 + abk * 0.5) * air; rumF = 80 + thr * 70 + abk * 90;
      roar = (0.01 + thr * 0.045 + abk * 0.05) * air; roarF = 300 + thr * 800 + abk * 250 + Math.min(600, pl.v * 1.2);
      if (rp > 0.01){ rum += rp * 0.16; roar += rp * 0.055; roarF *= 1 - rp * 0.3; }   // reverse thrust: rougher and louder, the blast hits the doors
      abv = abk * 0.22 * air; if (abk > 0.05) set(JS.abAM.gain, 0.35 + Math.random() * 1.3, 0.006);
      if (abk > 0.5 && Math.random() < dt * 9) engineBurst(0.04 + Math.random() * 0.07, 160 + Math.random() * 380, 'lowpass', 0.06 * air);
      if (big){ rum *= 1.2; rumF *= 0.7; roar *= 0.8; roarF *= 0.6; }   // an airliner: big slow fans, a deeper and softer hum
      const wf = (1100 + sp * 2900) * (big ? 0.42 : 1); set(JS.w1.frequency, wf, 0.1); set(JS.w2.frequency, wf * 0.5, 0.1); set(JS.w3.frequency, wf * 1.53, 0.1);
      wG = (0.004 + sp * 0.016) * (game.camMode === 3 ? 1.5 : 1) * air;
      const wk = clamp((pl.v - 50) / 280, 0, 1); wind = wk * wk * 0.05 * air * (game.camMode === 3 ? 0.5 : 1); windF = 400 + Math.min(2600, pl.v * 5); if (pl.low > 0.01){ wind += pl.low * 0.05 * (game.camMode === 3 ? 0.7 : 1); windF *= 1 - pl.low * 0.3; }   // low and fast: the air rushes between the jet and the ground
      if (bk > 0.01){ const q = clamp(pl.v / 220, 0, 1); wind += bk * q * 0.075 * air * (game.camMode === 3 ? 0.7 : 1); windF *= 1 - bk * 0.35; }   // the air brake: a deep rush of wind
    } else if (kind === 'rocket'){
      // a rocket: a huge low roar with a crackle that you feel in your chest
      const on = LG.rocket.phase !== 'pad'; nF = 140 + Math.min(260, Math.abs(LG.rocket.vy)); twG = 0;
      set(ES.o1.frequency, 38); set(ES.o2.frequency, 19); set(ES.o3.frequency, 57); set(ES.lp.frequency, 220); set(ES.lfoG.gain, 0.3); set(ES.lfo.frequency, 9);
      master = on ? 1 : 0; tone = on ? 0.07 : 0; nG = on ? 0.02 : 0;
      const air = clamp(1 - LG.rocket.y / 1500, 0.1, 1), boostK = game.nosOn ? 1.3 : 1;
      rum = on ? 0.55 * air * boostK : 0; rumF = 130; roar = on ? 0.06 * air * boostK : 0; roarF = 260 + Math.min(300, Math.abs(LG.rocket.vy));
      abv = on ? 0.2 * air * boostK : 0; if (on){ set(JS.abAM.gain, 0.3 + Math.random() * 1.4, 0.006); if (Math.random() < dt * 12) engineBurst(0.05 + Math.random() * 0.08, 140 + Math.random() * 300, 'lowpass', 0.07 * air); }
    } else if (kind === 'rover'){
      master = 0.9; twG = 0.014 + Math.min(0.02, speed * 0.001); twF = 180 + speed * 45; nG = speed > 3 ? 0.006 : 0; nF = 900;
    }
    // in space there is no air, so there is no sound — a real fact!
    const mute = game.muted || game.state !== 'play';
    set(game.engGain.gain, mute ? 0 : kind === 'car' || (kind === 'rocket' && LG.rocket.phase !== 'pad') ? master : kind === 'off' || kind === 'space' ? 0 : 0.9, 0.08);
    set(ES.am.gain, tone * 0.75, 0.05); if (ES.cycOut) set(ES.cycOut.gain, cycVol, 0.05);
    if (JS){ set(JS.rumG.gain, rum, 0.08); set(JS.rumLP.frequency, rumF, 0.1); set(JS.roarG.gain, roar, 0.08); set(JS.roarF.frequency, roarF, 0.1); set(JS.abG.gain, abv, abv > JS.abG.gain.value ? 0.03 : 0.12); set(JS.wG.gain, wG, 0.1); }
    set(ES.windG.gain, mute ? 0 : wind, 0.15); set(ES.windF.frequency, windF, 0.2);
    if (kind !== 'car' || mute){ set(ES.howlG.gain, 0); set(ES.subG.gain, 0); set(ES.roadG.gain, 0); set(ES.gravG.gain, 0); set(ES.tw2G.gain, 0); set(ES.tAirG.gain, 0); }
    trafficVoice(dt, mute || kind === 'space' || kind === 'rover' || game.inSpace); set(ES.nG.gain, nG, 0.06); set(ES.nbp.frequency, nF, 0.08); set(ES.twG.gain, twG, 0.08); set(ES.tw.frequency, twF, 0.08); set(ES.scG.gain, mute ? 0 : scG, 0.05);
  }
  /* sound effects. Every game sound calls blip(pitch, length, kind) and gets a proper sound for that kind:
     - 'triangle' (or none): a bell chime for rewards, menus and checkpoints
     - 'sawtooth', low: a crash — a heavy thump, crunching metal and a growl
     - 'sawtooth', high: a falling zap
     - 'square', very high: glass, sparks and lasers — a bright tinkle
     - 'square': a clean electronic beep (warnings, buttons) */
  const sfxEnv = (g, t, peak, att, dur) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); };
  function sfxOsc(type, f, t, dur, peak, out, att, f2){ const o = game.actx.createOscillator(), g = game.actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * 0.8); sfxEnv(g, t, peak, att || 0.004, dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.03); return o; }
  function sfxNoise(ftype, f, q, t, dur, peak, out, att){ const s = game.actx.createBufferSource(); s.buffer = noiseBuffer(); const fl = game.actx.createBiquadFilter(); fl.type = ftype; fl.frequency.value = f; fl.Q.value = q || 0.7; const g = game.actx.createGain(); sfxEnv(g, t, peak, att || 0.002, dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03); return fl; }
  // the nearest traffic car makes engine noise too: louder as it gets close, panned left or right, and the pitch drops
  // as it passes you (the Doppler effect: sound waves get squashed when a car comes toward you and stretched as it goes)
  const _trV = new THREE.Vector3();
  function trafficVoice(dt, off){
    if (!ES.trLP) return;
    if (!ES.trSrc){ const s = game.actx.createBufferSource(); s.buffer = makeEngineCycle(4, 'even', false); s.loop = true; s.connect(ES.trPipe); s.start(); ES.trSrc = s; }
    const t = game.actx.currentTime; let best = null, bd = 60;
    if (!off && typeof game.traffic !== 'undefined') for (const c of game.traffic){ const d = Math.hypot(c.x - camera.position.x, c.z - camera.position.z); if (d < bd && c.mesh.visible !== false){ bd = d; best = c; } }
    if (!best){ ES.trG.gain.setTargetAtTime(0, t, 0.2); return; }
    const dx = best.x - camera.position.x, dz = best.z - camera.position.z, d = Math.max(1, Math.hypot(dx, dz)), sp = Math.hypot(best.vx || 0, best.vz || 0);
    const closing = -((best.vx || 0) * dx + (best.vz || 0) * dz) / d, dop = clamp(343 / (343 - closing), 0.8, 1.25);
    ES.trSrc.playbackRate.setTargetAtTime((0.9 + sp * 0.06) * dop, t, 0.08);
    ES.trG.gain.setTargetAtTime(clamp(6 / d, 0, 1) * 0.35 * (0.4 + Math.min(1, sp / 20)), t, 0.1);
    if (ES.trPan){ _trV.set(dx, 0, dz).applyQuaternion(LG._cQ.copy(camera.quaternion).invert()); ES.trPan.pan.setTargetAtTime(clamp(_trV.x / d, -0.85, 0.85), t, 0.1); }
  }
  // the air brake: the ram whirrs, then the panel thumps into the wind (or shuts with a clunk)
  function airBrakeSound(open, v){
    if (!game.actx || game.muted || game.state !== 'play') return;
    const t = game.actx.currentTime + 0.003, out = game.actx.createGain(), k = clamp((v || 0) / 150, 0, 1); toBus(out, 0.12);
    sfxOsc('sawtooth', open ? 150 : 190, t, 0.32, 0.03, out, 0.03, open ? 210 : 130); sfxOsc('sine', 85, t + 0.3, 0.16, 0.2, out, 0.003, 45);
    if (open && k > 0.1){ const f = sfxNoise('lowpass', 300, 0.8, t, 0.7, 0.22 * k, out, 0.2); f.frequency.setTargetAtTime(1100, t, 0.15); }
  }
  // the reverse-thrust doors shut behind the engine: a slide and two heavy clunks
  function reverseClunk(){
    if (!game.actx || game.muted || game.state !== 'play') return;
    const t = game.actx.currentTime + 0.003, out = game.actx.createGain(); toBus(out, 0.15);
    sfxNoise('bandpass', 620, 2, t, 0.5, 0.06, out, 0.08); for (const d of [0.5, 0.58]){ sfxOsc('sine', 78, t + d, 0.2, 0.28, out, 0.003, 40); sfxNoise('lowpass', 1000, 0.8, t + d, 0.08, 0.12, out); }
  }
  function blip(freq, dur, type){
    if (!game.actx || game.muted) return;
    const A = game.actx, t = A.currentTime + 0.003, out = A.createGain(); type = type || 'triangle';
    if (type === 'triangle' || type === 'sine'){
      // a bell: a clean tone plus shimmering overtones that fade faster, and a soft echo
      toBus(out, 0.45); const L = Math.max(0.25, dur * 2.2);
      sfxOsc('sine', freq, t, L, 0.09, out, 0.003); sfxOsc('sine', freq * 2, t, L * 0.55, 0.035, out); sfxOsc('sine', freq * 3.01, t, L * 0.3, 0.018, out); sfxOsc('triangle', freq * 1.004, t, L * 0.8, 0.03, out, 0.006);
    } else if (type === 'sawtooth' && freq < 260){
      // a crash: a thump that drops in pitch, a crunch of bent metal, a rattle of bits, and a low growl
      toBus(out, 0.3); const big = clamp(dur / 0.4, 0.4, 1.6) * 1.6;
      sfxOsc('sine', freq * 1.6, t, 0.25 + dur * 0.5, 0.3 * big, out, 0.002, Math.max(25, freq * 0.4));
      sfxNoise('bandpass', 700 + freq * 3, 0.8, t, 0.12 + dur * 0.45, 0.22 * big, out);
      sfxNoise('highpass', 3200, 0.7, t + 0.02, 0.1 + dur * 0.3, 0.05 * big, out);
      const g = A.createGain(), lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420; g.connect(lp); lp.connect(out); sfxOsc('sawtooth', freq, t, dur, 0.07, g, 0.004, freq * 0.6);
    } else if (type === 'sawtooth'){
      // a zap that falls in pitch through a closing filter
      toBus(out, 0.3); const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 6; lp.frequency.setValueAtTime(freq * 6, t); lp.frequency.exponentialRampToValueAtTime(Math.max(80, freq * 0.8), t + dur); lp.connect(out);
      sfxOsc('sawtooth', freq, t, dur, 0.06, lp, 0.004, freq * 0.5);
    } else if (type === 'square' && freq >= 1500){
      // glass, sparks, laser shots: a bright tinkle with a little ping
      toBus(out, 0.35); sfxNoise('highpass', Math.min(9000, freq * 1.4), 0.9, t, 0.05 + dur * 1.6, 0.07, out); sfxOsc('sine', freq, t, 0.03 + dur * 0.6, 0.04, out, 0.001, freq * 0.7);
      sfxOsc('sine', freq * 1.47, t + 0.012, 0.03 + dur * 0.5, 0.022, out, 0.001);
    } else {
      // a clean electronic beep, rounded off so it doesn't buzz
      toBus(out, 0.2); const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, freq * 4); lp.connect(out);
      sfxOsc('square', freq, t, dur, 0.045, lp, 0.004); sfxOsc('sine', freq, t, dur, 0.03, out, 0.004);
    }
  }
  // the afterburner lighting: a deep "whump" like a giant gas stove catching, a crack and a rising roar
  function afterburnerBang(){
    if (!game.actx || game.muted) return;
    const t = game.actx.currentTime + 0.003, out = game.actx.createGain(); toBus(out, 0.45);
    sfxOsc('sine', 120, t, 0.55, 0.55, out, 0.004, 30);
    sfxNoise('lowpass', 520, 0.9, t, 0.7, 0.4, out, 0.008);
    sfxNoise('bandpass', 2200, 0.8, t, 0.12, 0.12, out, 0.001);
    const f = sfxNoise('bandpass', 300, 0.7, t + 0.05, 0.9, 0.14, out, 0.15); f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.8);
  }
  // letting go of the afterburner: a soft pop as the flame goes out
  function afterburnerPop(){ if (!game.actx || game.muted) return; const t = game.actx.currentTime + 0.003, out = game.actx.createGain(); toBus(out, 0.3); sfxOsc('sine', 90, t, 0.25, 0.18, out, 0.003, 45); sfxNoise('lowpass', 380, 0.8, t, 0.3, 0.12, out); }
}
