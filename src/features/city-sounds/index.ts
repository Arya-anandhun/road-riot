// @ts-nocheck — converted from src/legacy/700-AR-city-sounds.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, clamp, game, onHook, override, store } from '@core';

/** boots exactly where src/legacy/700-AR-city-sounds.js used to run (src/modules/index.ts) */
export const slot = '700-AR-city-sounds';

// for the tests and the console only (__ev); no legacy file reads it
declare module '../../core/legacy-api' { interface ModuleApi { readonly ARS: any } }

export function init(): void {
  const { camera, pagodaSpots, inHillBox, groundAt, focus, peds, thunder, audioBus, toBus, makeEngineCycle, blip,
    onLand, hideSpotAt, CROWD, RX, RLY, ABX, AJ, AKX } = LG;
  provide({ get ARS(){ return ARS; } });   // for the tests and the console: __ev('ARS…')
  // ---
  /*@@JS_AR@@*/
  /* ================= group AR: a city you can hear =================
     All made with WebAudio (no recordings): a sound "bed" that follows where you are and the time (traffic hum, crowds,
     wind, sea, insects), spatial sounds around you (horns, sellers, bells, birds, dogs, pressure cookers, shutters, tea
     glasses, road works, ships, jets, trains, buses), layered rain (patter, downpour, rain on the roof), better thunder,
     a muffled world in the cockpit and an echo under flyovers, in tunnels and in the container maze.
     Loops only exist while you can hear them. Settings: "Ambience volume" and "Busy city sounds". */
  const ARS = (() => {
    const PI = Math.PI, TAU = PI * 2, SR = 22050, rnd = Math.random;
    const sv = store.get('roadRiot.ambVol');
    const S = { vol: sv === null || sv === '' || isNaN(+sv) ? 0.8 : clamp(+sv / 100, 0, 1), busy: store.get('roadRiot.busyCity') !== '0' };
    let A = null, IN = null, LP = null, OUT = null, ROOF = null, TH = null, RVS = null, RV = null, RVO = null, rvOn = false, tapped = null;
    const BUF = {}, L = {}, LOG = [], live = [], cd = {};
    const K = { on: false, hour: 12, city: 0, urban: 0, crowd: 0, market: 0, sea: 0, big: 0, hill: 0, rural: 0, port: 0, air: 0, wind: 0, night: 0, dawn: 0, dusk: 0,
      dens: 1, rush: 0, rain: 0, wet: 0, cover: 0, encl: 0, seal: false, open: true, race: false, alt: 1, speed: 0 };
    let evN = 0;
    const sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
    const bump = (h, a, b, c, d) => sm(a, b, h) * (1 - sm(c, d, h));

    /* ---------- sound loops, generated once (22 kHz, not tied to a context so offline tests can use them too) ---------- */
    function mkBuf(ch, n, sr){ try { return new AudioBuffer({ length: n, numberOfChannels: ch, sampleRate: sr }); } catch (e){ return game.actx.createBuffer(ch, n, sr); } }
    function norm(d, pk){ let m = 0; for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); if (m > 0){ const k = pk / m; for (let i = 0; i < d.length; i++) d[i] *= k; } }
    // continuous noise: the end is cross-faded into the start so the loop has no click
    function loopNoise(sec, gen){ const n = Math.round(sec * SR), X = 3000, b = mkBuf(2, n, SR);
      for (let c = 0; c < 2; c++){ const d = new Float32Array(n + X); gen(d); for (let i = 0; i < X; i++){ const k = i / X; d[i] = d[i] * k + d[n + i] * (1 - k); } const o = d.slice(0, n); norm(o, 0.9); b.copyToChannel(o, c); }
      return b; }
    const GEN = {
      brown: () => loopNoise(4, d => { let y = 0; for (let i = 0; i < d.length; i++){ y = (y + 0.02 * (rnd() * 2 - 1)) / 1.02; d[i] = y; } }),
      white: () => { const b = mkBuf(1, SR * 2, SR), d = new Float32Array(SR * 2); for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1; b.copyToChannel(d, 0); return b; },
      // many people talking: syllables of buzzy voice through two vowel resonances, with breaths and pauses
      babble: () => {
        const n = SR * 6, b = mkBuf(2, n, SR), Lc = new Float32Array(n), Rc = new Float32Array(n);
        const VOW = [[730, 1090], [530, 1840], [300, 2200], [570, 840], [440, 1020], [660, 1700]];
        for (let v = 0; v < 16; v++){
          const fem = rnd() < 0.5, base = fem ? 190 + rnd() * 60 : 105 + rnd() * 35, p = rnd(), gl = Math.cos(p * PI / 2), gr = Math.sin(p * PI / 2), amp = 0.4 + rnd() * 0.6, fs = fem ? 1.15 : 1;
          let i = (rnd() * n) | 0, left = n, ph = 0, y1 = 0, y2 = 0, z1 = 0, z2 = 0;
          while (left > 0){
            if (rnd() < 0.2){ const g = Math.round((0.25 + rnd() * 0.9) * SR); i += g; left -= g; continue; }
            const D = Math.round((0.09 + rnd() * 0.17) * SR), F = VOW[(rnd() * VOW.length) | 0], f0 = base * (0.85 + rnd() * 0.35), f1 = f0 * (0.85 + rnd() * 0.3), sa = amp * (0.5 + rnd() * 0.5);
            const r1 = Math.exp(-PI * 90 / SR), r2 = Math.exp(-PI * 130 / SR), c1 = 2 * r1 * Math.cos(TAU * F[0] * fs / SR), c2 = 2 * r2 * Math.cos(TAU * F[1] * fs / SR), q1 = r1 * r1, q2 = r2 * r2;
            const cons = rnd() < 0.6 ? Math.round(SR * (0.01 + rnd() * 0.03)) : 0;
            for (let k = 0; k < D + cons; k++){
              let x; if (k < cons) x = (rnd() * 2 - 1) * 0.3; else { const u = (k - cons) / D; ph += (f0 + (f1 - f0) * u) / SR; ph -= Math.floor(ph); x = (ph * 2 - 1) * Math.sin(PI * u); }
              const a = (1 - r1) * x + c1 * y1 - q1 * y2; y2 = y1; y1 = a; const q = (1 - r2) * x + c2 * z1 - q2 * z2; z2 = z1; z1 = q;
              const s = (a + q * 0.6) * sa, j = (i + k) % n; Lc[j] += s * gl; Rc[j] += s * gr;
            }
            const st = D + cons + Math.round((0.02 + rnd() * 0.08) * SR); i += st; left -= st;
          }
        }
        norm(Lc, 0.9); norm(Rc, 0.9); b.copyToChannel(Lc, 0); b.copyToChannel(Rc, 1); return b;
      },
      // crickets chirping in pulses, plus a katydid-like buzz that swells and fades over the loop
      insects: () => {
        const sec = 4, n = SR * sec, b = mkBuf(2, n, SR), Lc = new Float32Array(n), Rc = new Float32Array(n);
        for (let c = 0; c < 6; c++){
          const f = 3900 + rnd() * 1100, per = sec / (5 + ((rnd() * 6) | 0)), pulses = 3 + ((rnd() * 2) | 0), p = rnd(), gl = Math.cos(p * PI / 2), gr = Math.sin(p * PI / 2), a = 0.25 + rnd() * 0.5, off = rnd() * per;
          for (let t0 = off; t0 < off + sec - 1e-6; t0 += per) for (let q = 0; q < pulses; q++){
            const s0 = Math.round((t0 + q * 0.032) * SR), len = Math.round(0.016 * SR);
            for (let k = 0; k < len; k++){ const s = Math.sin(TAU * f * k / SR) * Math.sin(PI * k / len) * a, j = (s0 + k) % n; Lc[j] += s * gl; Rc[j] += s * gr; }
          }
        }
        const r = Math.exp(-PI * 500 / SR), cth = 2 * r * Math.cos(TAU * 5600 / SR), q = r * r; let y1 = 0, y2 = 0;
        for (let i = 0; i < n; i++){ const y = (1 - r) * (rnd() * 2 - 1) + cth * y1 - q * y2; y2 = y1; y1 = y; const s = y * (0.5 + 0.5 * Math.sin(TAU * 32 * i / SR)) * (0.6 + 0.4 * Math.sin(TAU * i / n)) * 2.5; Lc[i] += s * 0.7; Rc[i] += s; }
        norm(Lc, 0.8); norm(Rc, 0.8); b.copyToChannel(Lc, 0); b.copyToChannel(Rc, 1); return b;
      },
      // light rain: lots of tiny ticks on the ground and leaves, a few "plips"
      patter: () => { const n = SR * 3, b = mkBuf(2, n, SR);
        for (let c = 0; c < 2; c++){ const d = new Float32Array(n);
          for (let m = 0; m < 3 * 650; m++){ const p = (rnd() * n) | 0, A0 = 0.04 + Math.pow(rnd(), 3) * 0.9;
            if (rnd() < 0.9){ const tau = SR * (0.0004 + rnd() * 0.0012); let pv = 0; for (let k = 0; k < tau * 6; k++){ const w = rnd() * 2 - 1; d[(p + k) % n] += (w - pv * 0.6) * A0 * Math.exp(-k / tau); pv = w; } }
            else { const f = 1400 + rnd() * 3200, tau = SR * (0.004 + rnd() * 0.008); for (let k = 0; k < tau * 5; k++) d[(p + k) % n] += Math.sin(TAU * f * k / SR) * A0 * 0.5 * Math.exp(-k / tau); }
          }
          norm(d, 0.8); b.copyToChannel(d, c); }
        return b; },
      // rain drumming on a metal roof: a click, two ringing panel notes and a soft thud for every drop
      roof: () => { const n = SR * 2, b = mkBuf(2, n, SR), MODES = [430, 790, 1380, 2150, 3300];
        for (let c = 0; c < 2; c++){ const d = new Float32Array(n);
          for (let m = 0; m < 2 * 450; m++){ const p = (rnd() * n) | 0, A0 = 0.1 + Math.pow(rnd(), 2) * 0.9;
            for (let k = 0; k < 22; k++) d[(p + k) % n] += (rnd() * 2 - 1) * A0 * 0.8 * (1 - k / 22);
            for (let j = 0; j < 2; j++){ const f = MODES[(rnd() * 5) | 0] * (0.92 + rnd() * 0.16), tau = SR * (0.006 + rnd() * 0.014), a = A0 * (0.2 + rnd() * 0.3); for (let k = 0; k < tau * 4; k++) d[(p + k) % n] += Math.sin(TAU * f * k / SR) * a * Math.exp(-k / tau); }
            const tau = SR * 0.012; for (let k = 0; k < tau * 4; k++) d[(p + k) % n] += Math.sin(TAU * 150 * k / SR) * A0 * 0.4 * Math.exp(-k / tau);
          }
          norm(d, 0.8); b.copyToChannel(d, c); }
        return b; },
    };
    const buf = name => BUF[name] || (BUF[name] = name.startsWith('eng') ? makeEngineCycle(+name[3], 'even', true) : GEN[name]());
    // the echo of a concrete tube: quick hard reflections, then a darkening tail
    function tunnelIR(){ const sr = A.sampleRate, n = Math.round(sr * 1.6), b = A.createBuffer(2, n, sr);
      for (let c = 0; c < 2; c++){ const d = b.getChannelData(c); let lp = 0;
        for (let i = 0; i < n; i++){ const t = i / n, k = 0.5 * (1 - t) + 0.08; lp += k * ((rnd() * 2 - 1) - lp); d[i] = lp * Math.exp(-i / (sr * 0.42)) * (i < sr * 0.02 ? 0 : 0.7); }
        for (let r = 0; r < 12; r++){ const i = Math.round(sr * (0.008 + r * 0.007 + rnd() * 0.006)); d[i] += (rnd() < 0.5 ? -1 : 1) * (0.7 - r * 0.045); }
      }
      return b; }

    /* ---------- the mixer: IN -> muffle (cockpit) -> OUT (ambience volume) -> the game's bus ---------- */
    function A0(){
      if (!game.actx) return false; if (A === game.actx) return true; A = game.actx;
      IN = A.createGain(); LP = A.createBiquadFilter(); LP.type = 'lowpass'; LP.frequency.value = 18000; LP.Q.value = 0.5; OUT = A.createGain(); OUT.gain.value = 0;
      IN.connect(LP); LP.connect(OUT); toBus(OUT, 0.08);
      ROOF = A.createGain(); ROOF.connect(OUT);
      TH = A.createGain(); TH.gain.value = 0.4; TH.connect(audioBus().send);
      RVS = A.createGain(); RVS.gain.value = 0; RV = A.createConvolver(); RV.buffer = tunnelIR(); RVO = A.createGain(); RVO.gain.value = 0.85; RV.connect(RVO); RVO.connect(audioBus().out); LP.connect(RVS);
      return true;
    }
    function rv(on){
      if (on === rvOn) return; rvOn = on;
      try { if (on){ RVS.connect(RV); tapped = typeof game.engGain !== 'undefined' && game.engGain ? game.engGain : null; if (tapped) tapped.connect(RVS); }
        else { RVS.disconnect(RV); if (tapped) tapped.disconnect(RVS); tapped = null; } } catch (e){}
    }

    /* ---------- persistent layers ---------- */
    const flt = (type, f, q) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; };
    function def(name, bufName, build, o){ L[name] = Object.assign({ name, bufName, build, src: null, g: null, n: null, tgt: 0, quiet: 0, rate: 1, dest: 'in', manual: false, pan: false }, o || {}); }
    function lSet(l, v, tc){
      l.tgt = v;
      if (v > 0.0004 && !l.src){
        const s = A.createBufferSource(); s.buffer = buf(l.bufName); s.loop = true; s.playbackRate.value = l.rate; const g = A.createGain(); g.gain.value = 0;
        l.n = {}; let tail = l.build(s, l.n); if (l.pan && A.createStereoPanner){ l.n.pan = A.createStereoPanner(); tail.connect(l.n.pan); tail = l.n.pan; }
        tail.connect(g); g.connect(l.dest === 'roof' ? ROOF : IN); s.start(0, rnd() * s.buffer.duration); l.src = s; l.g = g; l.quiet = 0; l.t0 = A.currentTime;
      }
      if (!l.src) return;
      if (!l.manual) l.g.gain.setTargetAtTime(v, A.currentTime, tc || 0.6);
      if (v <= 0.0004){ l.quiet += 0.25; if (l.quiet > 4) lStop(l); } else l.quiet = 0;
    }
    function lStop(l){ if (!l.src) return; try { l.src.stop(); } catch (e){} try { l.src.disconnect(); l.g.disconnect(); } catch (e){} l.src = l.g = l.n = null; l.tgt = 0; }
    const B = (type, f, q) => (s, n) => { n.f = flt(type, f, q); s.connect(n.f); return n.f; };
    def('hum', 'brown', (s, n) => { n.f = flt('lowpass', 280, 0.7); const pk = flt('peaking', 95, 1); pk.gain.value = 5; s.connect(n.f); n.f.connect(pk); return pk; });
    def('crowd', 'babble', (s, n) => { n.f = flt('lowpass', 2600, 0.6); const hp = flt('highpass', 170); s.connect(hp); hp.connect(n.f); return n.f; });
    def('wind', 'brown', B('bandpass', 500, 0.8), { rate: 1.6 });
    def('waves', 'brown', B('lowpass', 500, 0.5), { manual: true, rate: 1.4 });
    def('insects', 'insects', B('highpass', 2200));
    def('patter', 'patter', B('highpass', 500));
    def('roar', 'brown', B('lowpass', 1300, 0.5), { rate: 2 });
    def('roof', 'roof', B('lowpass', 5500, 0.6), { dest: 'roof' });
    def('hiss', 'white', B('bandpass', 3000, 0.6));
    def('train', 'brown', B('lowpass', 220, 0.8), { pan: true });
    // vehicles near you: the game's own engine-cycle sound, slowed or sped up, through a small "far away" filter
    def('idle1', 'eng4', B('lowpass', 650, 0.8), { pan: true, rate: 0.8 });
    def('idle2', 'eng4', B('lowpass', 600, 0.8), { pan: true, rate: 0.93 });
    def('auto', 'eng1', (s, n) => { n.f = flt('bandpass', 520, 0.8); const hp = flt('highpass', 140); s.connect(hp); hp.connect(n.f); return n.f; }, { pan: true, rate: 3 });
    def('bike', 'eng2', B('bandpass', 820, 0.7), { pan: true, rate: 3.5 });
    def('heavy', 'eng6', B('lowpass', 380, 0.9), { pan: true, rate: 0.6 });

    /* ---------- one-shot sounds: each takes (context, output, start time, options) and returns how long it lasts ---------- */
    let WB = null; const white = () => WB || (WB = buf('white'));
    function o_(C, type, f, t, dur, peak, out, att, f2){ const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (att || 0.005)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05); return o; }
    function n_(C, type, f, q, t, dur, peak, out, att, f2){ const s = C.createBufferSource(); s.buffer = white(); s.loop = true; const fl = C.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur); fl.Q.value = q;
      const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + (att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(fl); fl.connect(g); g.connect(out); s.start(t, rnd() * 1.5); s.stop(t + dur + 0.05); return s; }
    const bp = (C, f, q, out) => { const b = C.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; b.connect(out); return b; };
    const lpf = (C, f, out) => { const b = C.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.connect(out); return b; };
    // a held tone with an on/off envelope
    function tone(C, type, f, t, L, a, out, att, rel){ const o = C.createOscillator(), g = C.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + (att || 0.01)); g.gain.setValueAtTime(a, t + L); g.gain.exponentialRampToValueAtTime(0.0001, t + L + (rel || 0.05)); o.connect(g); g.connect(out); o.start(t); o.stop(t + L + (rel || 0.05) + 0.05); return o; }
    // pulsing gate (a square wave swinging the gain 0..1): frogs, shutters, jackhammers, electric bells
    function gate(C, t, L, hz, src, out){ const am = C.createGain(); am.gain.value = 0.5; const lfo = C.createOscillator(); lfo.type = 'square'; lfo.frequency.value = hz; const lg = C.createGain(); lg.gain.value = 0.5; lfo.connect(lg); lg.connect(am.gain); src.connect(am); am.connect(out); lfo.start(t); lfo.stop(t + L + 0.1); return lfo; }
    function env(C, t, L, a, out, att, rel){ const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + (att || 0.02)); g.gain.setValueAtTime(a, t + Math.max(att || 0.02, L - (rel || 0.1))); g.gain.exponentialRampToValueAtTime(0.0001, t + L); g.connect(out); return g; }
    const bell = (C, out, t, f, dec, pk, parts) => { for (const [m, a, d] of parts) o_(C, 'sine', f * m, t, dec * d, pk * a, out, 0.002); };
    const TBELL = [[0.5, 0.45, 1], [1, 1, 0.8], [1.19, 0.55, 0.6], [1.5, 0.4, 0.5], [2, 0.5, 0.4], [2.52, 0.25, 0.3]];
    const CBELL = [[0.5, 0.6, 1], [1, 1, 0.8], [1.2, 0.6, 0.6], [1.5, 0.35, 0.5], [2, 0.45, 0.35], [2.6, 0.2, 0.25]];
    const VOW = [[700, 1150], [450, 1900], [320, 2300], [560, 880], [420, 1000]];
    const SYN = {
      horn(C, out, t, o){ const k = o.kind || (rnd() < 0.3 ? 'auto' : rnd() < 0.15 ? 'lorry' : 'car'), lp = lpf(C, 2600, out);
        const pat = k === 'auto' ? [[0, 0.11], [0.17, 0.11]] : k === 'lorry' ? [[0, 0.9]] : rnd() < 0.5 ? [[0, 0.35]] : [[0, 0.12], [0.18, 0.4]];
        const fr = k === 'auto' ? [610, 690] : k === 'lorry' ? [233, 294, 349] : [370 + rnd() * 60, 470 + rnd() * 60];
        for (const [d0, Lh] of pat) for (const f of fr) tone(C, 'square', f, t + d0, Lh, 0.06, lp, 0.015, 0.06);
        return 1.3; },
      caw(C, out, t){ const n = 1 + (rnd() * 3 | 0), f = 480 + rnd() * 160, b1 = bp(C, 1250, 2, out), b2 = bp(C, 2500, 3, out);
        for (let i = 0; i < n; i++){ const tt = t + i * (0.38 + rnd() * 0.15), Lc = 0.22 + rnd() * 0.12, os = C.createOscillator(), g = C.createGain(); os.type = 'sawtooth';
          os.frequency.setValueAtTime(f * 1.08, tt); os.frequency.linearRampToValueAtTime(f, tt + 0.05); os.frequency.exponentialRampToValueAtTime(f * 0.82, tt + Lc);
          g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.6, tt + 0.03); g.gain.setValueAtTime(0.5, tt + Lc * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, tt + Lc);
          os.connect(g); g.connect(b1); g.connect(b2); os.start(tt); os.stop(tt + Lc + 0.05); n_(C, 'bandpass', 1800, 1, tt, Lc, 0.12, out); }
        return n * 0.55 + 0.4; },
      myna(C, out, t){ let tt = t; const n = 4 + (rnd() * 6 | 0);
        for (let i = 0; i < n; i++){ const r = rnd();
          if (r < 0.55){ const f = 1300 + rnd() * 2200; o_(C, 'sine', f, tt, 0.06 + rnd() * 0.12, 0.35, out, 0.01, f * (0.6 + rnd() * 0.9)); }
          else if (r < 0.8) o_(C, 'sawtooth', 700 + rnd() * 300, tt, 0.08 + rnd() * 0.06, 0.6, bp(C, 2600, 2, out), 0.004);
          else { const f = 2000 + rnd() * 1500; for (let k = 0; k < 4; k++) o_(C, 'sine', f * (1 + k * 0.05), tt + k * 0.035, 0.03, 0.25, out, 0.003); }
          tt += 0.12 + rnd() * 0.22; }
        return tt - t + 0.3; },
      koel(C, out, t){ const n = 3 + (rnd() * 4 | 0); let f = 640 + rnd() * 80, tt = t, gap = 0.85;
        for (let i = 0; i < n; i++){ const os = C.createOscillator(), g = C.createGain(); os.type = 'sine';
          os.frequency.setValueAtTime(f * 0.92, tt); os.frequency.linearRampToValueAtTime(f, tt + 0.06); os.frequency.setValueAtTime(f, tt + 0.16); os.frequency.linearRampToValueAtTime(f * 1.32, tt + 0.24); os.frequency.linearRampToValueAtTime(f * 1.38, tt + 0.5);
          g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.4, tt + 0.04); g.gain.linearRampToValueAtTime(0.15, tt + 0.18); g.gain.linearRampToValueAtTime(0.45, tt + 0.26); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.55);
          os.connect(g); g.connect(out); os.start(tt); os.stop(tt + 0.6); tt += gap; gap *= 0.93; f *= 1.045; }
        return tt - t + 0.6; },
      sparrow(C, out, t){ let tt = t; const n = 5 + (rnd() * 7 | 0); for (let i = 0; i < n; i++){ const f = 3200 + rnd() * 2200; o_(C, 'sine', f, tt, 0.05 + rnd() * 0.04, 0.3, out, 0.004, f * (0.7 + rnd() * 0.3)); tt += 0.07 + rnd() * 0.18; } return tt - t + 0.2; },
      hillbird(C, out, t){
        if (rnd() < 0.5){ let tt = t, f = 4600 + rnd() * 800; const n = 10 + (rnd() * 10 | 0); for (let i = 0; i < n; i++){ o_(C, 'sine', f, tt, 0.05, 0.25, out, 0.004, f * 0.85); f *= 0.97; tt += 0.065; } return tt - t + 0.2; }
        const f = 900 + rnd() * 500, n = 2 + (rnd() * 3 | 0); for (let i = 0; i < n; i++){ const tt = t + i * 0.9; o_(C, 'sine', f, tt, 0.28, 0.35, out, 0.02, f * 0.98); o_(C, 'sine', f * 0.8, tt + 0.32, 0.4, 0.3, out, 0.02, f * 0.78); }
        return n * 0.9 + 0.5; },
      frog(C, out, t){ const n = 2 + (rnd() * 4 | 0), f = 160 + rnd() * 120, pr = 22 + rnd() * 18, b1 = bp(C, 520 + rnd() * 200, 3, out), b2 = bp(C, 1300, 4, out);
        for (let i = 0; i < n; i++){ const tt = t + i * (0.45 + rnd() * 0.3), Lf = 0.18 + rnd() * 0.2, os = C.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f, tt); os.frequency.linearRampToValueAtTime(f * 1.1, tt + Lf);
          const g = env(C, tt, Lf, 0.8, b1, 0.03, 0.06); g.connect(b2); gate(C, tt, Lf, pr, os, g); os.start(tt); os.stop(tt + Lf + 0.05); }
        return n * 0.8 + 0.4; },
      dog(C, out, t){ const big = rnd() < 0.5, n = 1 + (rnd() * 4 | 0), f = big ? 300 + rnd() * 80 : 480 + rnd() * 160, b = bp(C, big ? 750 : 1150, 1.1, out); let tt = t;
        for (let i = 0; i < n; i++){ const Ld = 0.1 + rnd() * 0.07, os = C.createOscillator(), g = C.createGain(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f * 0.8, tt); os.frequency.linearRampToValueAtTime(f * 1.15, tt + 0.03); os.frequency.exponentialRampToValueAtTime(f * 0.6, tt + Ld);
          g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(0.9, tt + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, tt + Ld); os.connect(g); g.connect(b); os.start(tt); os.stop(tt + Ld + 0.05);
          n_(C, 'bandpass', big ? 1100 : 1700, 0.9, tt, Ld * 0.8, 0.4, out, 0.004); tt += 0.22 + rnd() * 0.25; }
        return tt - t + 0.3; },
      // a pressure cooker letting off steam: a shrill whistle that rises as it opens, then a puff
      cooker(C, out, t){ const Lc = 1.4 + rnd() * 1.4, f = 2300 + rnd() * 600, s = C.createBufferSource(); s.buffer = white(); s.loop = true;
        const b = C.createBiquadFilter(); b.type = 'bandpass'; b.Q.value = 18; b.frequency.setValueAtTime(f * 0.8, t); b.frequency.exponentialRampToValueAtTime(f, t + 0.35); b.frequency.setTargetAtTime(f * 1.03, t + 0.4, 0.4);
        s.connect(b); b.connect(env(C, t, Lc, 1.6, out, 0.25, 0.3)); s.start(t); s.stop(t + Lc + 0.05);
        const os = C.createOscillator(); os.frequency.setValueAtTime(f * 0.8, t); os.frequency.exponentialRampToValueAtTime(f, t + 0.35); os.frequency.setTargetAtTime(f * 1.03, t + 0.4, 0.4);
        const vib = C.createOscillator(), vg = C.createGain(); vib.frequency.value = 7; vg.gain.value = f * 0.006; vib.connect(vg); vg.connect(os.frequency);
        os.connect(env(C, t, Lc, 0.2, out, 0.3, 0.3)); os.start(t); vib.start(t); os.stop(t + Lc + 0.05); vib.stop(t + Lc + 0.05);
        n_(C, 'highpass', 3500, 0.7, t + Lc - 0.35, 0.9, 0.25, out, 0.05); return Lc + 1; },
      shutter(C, out, t){ const Ls = 1.3 + rnd() * 1.1, s = C.createBufferSource(); s.buffer = white(); s.loop = true; const g = env(C, t, Ls, 0.9, bp(C, 2200, 0.9, out), 0.08, 0.1);
        gate(C, t, Ls, 30 + rnd() * 10, s, g); const g2 = env(C, t, Ls, 0.7, lpf(C, 260, out), 0.1, 0.2); s.connect(g2); s.start(t); s.stop(t + Ls + 0.05);
        for (const [m, a, d] of [[1, 0.5, 0.5], [2.35, 0.3, 0.35], [3.9, 0.2, 0.25]]) o_(C, 'sine', 210 * m, t + Ls, d, a * 0.6, out, 0.002);
        n_(C, 'bandpass', 1500, 0.8, t + Ls, 0.08, 0.6, out, 0.002); return Ls + 0.8; },
      tea(C, out, t){ let tt = t; const n = 2 + (rnd() * 4 | 0);
        for (let i = 0; i < n; i++){ const f = 3000 + rnd() * 1600; o_(C, 'sine', f, tt, 0.18, 0.3, out, 0.001); o_(C, 'sine', f * 2.76, tt, 0.08, 0.12, out, 0.001); tt += 0.12 + rnd() * 0.4; }
        if (rnd() < 0.6){ const f = 2400 + rnd() * 600; for (let k = 0; k < 7; k++) o_(C, 'sine', f * (1 + (k % 2) * 0.04), tt + k * 0.13, 0.06, 0.12, out, 0.001); tt += 1; }
        if (rnd() < 0.4){ n_(C, 'bandpass', 1800, 0.6, tt, 0.9, 0.2, out, 0.1); tt += 0.9; }
        return tt - t + 0.4; },
      // a street seller's sing-song call: a voice moving through vowels on a little tune
      call(C, out, t){ const fem = rnd() < 0.4, f0 = fem ? 260 + rnd() * 60 : 165 + rnd() * 50, sy = 3 + (rnd() * 3 | 0), fs = fem ? 1.15 : 1;
        const tune = [[0, 2, 4, 2], [0, 5, 3, 0, -2], [4, 4, 2, 0], [0, 7, 5, 4, 0]][rnd() * 4 | 0];
        const os = C.createOscillator(); os.type = 'sawtooth'; os.frequency.value = f0; const vib = C.createOscillator(), vg = C.createGain(); vib.frequency.value = 5.5; vg.gain.value = f0 * 0.012; vib.connect(vg); vg.connect(os.frequency);
        const g = C.createGain(); g.gain.value = 0; const b1 = bp(C, 700, 5, out), b2 = bp(C, 1150, 6, out), b3 = bp(C, 2600, 6, out); os.connect(g); g.connect(b1); g.connect(b2); g.connect(b3);
        let tt = t; for (let i = 0; i < sy; i++){ const Lc = i === sy - 1 ? 0.6 + rnd() * 0.4 : 0.18 + rnd() * 0.14, f = f0 * Math.pow(2, tune[i % tune.length] / 12), V = VOW[rnd() * VOW.length | 0];
          os.frequency.setTargetAtTime(f, tt, 0.025); b1.frequency.setTargetAtTime(V[0] * fs, tt, 0.02); b2.frequency.setTargetAtTime(V[1] * fs, tt, 0.02); g.gain.setTargetAtTime(1.2, tt, 0.015); g.gain.setTargetAtTime(0, tt + Lc - 0.04, 0.03); tt += Lc + 0.04; }
        os.start(t); vib.start(t); os.stop(tt + 0.2); vib.stop(tt + 0.2); return tt - t + 0.5; },
      clank(C, out, t){ const f = 280 + rnd() * 450; for (const [m, a, d] of [[1, 0.5, 0.7], [2.31, 0.35, 0.5], [3.87, 0.25, 0.35], [5.4, 0.15, 0.2]]) o_(C, 'sine', f * m, t, d * (0.6 + rnd() * 0.6), a, out, 0.001);
        n_(C, 'highpass', 2500, 0.7, t, 0.05, 0.5, out, 0.001); return 1; },
      jackhammer(C, out, t){ const Lj = 0.8 + rnd() * 1.6, s = C.createBufferSource(); s.buffer = white(); s.loop = true; const g = env(C, t, Lj, 0.9, bp(C, 1300, 0.8, out), 0.03, 0.05); g.connect(lpf(C, 160, out));
        gate(C, t, Lj, 21 + rnd() * 6, s, g); s.start(t); s.stop(t + Lj + 0.1); return Lj + 0.3; },
      grinder(C, out, t){ const Lg = 1 + rnd() * 1.5, os = C.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(2600, t); os.frequency.linearRampToValueAtTime(3100 + rnd() * 300, t + 0.3); os.frequency.linearRampToValueAtTime(2700, t + Lg);
        os.connect(env(C, t, Lg, 0.3, bp(C, 3200, 3, out), 0.2, 0.3)); os.start(t); os.stop(t + Lg + 0.05); n_(C, 'highpass', 4000, 0.7, t, Lg, 0.2, out, 0.2); return Lg + 0.3; },
      tbell(C, out, t, o){ const n = o.n || 3 + (rnd() * 6 | 0), f = o.f || 560 + rnd() * 300, gap = 0.55 + rnd() * 0.5; for (let i = 0; i < n; i++) bell(C, out, t + i * gap, f, 2.4, 0.3, TBELL); return n * gap + 2.5; },
      handbell(C, out, t){ const Lh = 1.6 + rnd() * 1.6, f = 2500 + rnd() * 600; for (let k = 0; k * 0.11 < Lh; k++) bell(C, out, t + k * 0.11 + rnd() * 0.02, f * (1 + (k % 2) * 0.012), 0.5, 0.12, [[1, 1, 1], [2.4, 0.4, 0.5], [3.9, 0.2, 0.3]]); return Lh + 0.6; },
      cbell(C, out, t, o){ const n = o.n || 3, f = o.f || 247; for (let i = 0; i < n; i++) bell(C, out, t + i * 2.3, f, 4.5, 0.35, CBELL); return n * 2.3 + 4.5; },
      // a nadaswaram-like reed tune over a steady drone, with thavil drum beats (made up, not a real piece)
      nadas(C, out, t){ const T0 = 233 * (rnd() < 0.5 ? 1 : 1.122), Ln = 7 + rnd() * 4, pk = C.createBiquadFilter(); pk.type = 'peaking'; pk.frequency.value = 2500; pk.Q.value = 2; pk.gain.value = 6; pk.connect(bp(C, 1150, 1.4, out));
        const dr = C.createOscillator(); dr.type = 'sawtooth'; dr.frequency.value = T0 / 2; dr.connect(env(C, t, Ln, 0.18, pk, 0.6, 0.5));
        const m = C.createOscillator(); m.type = 'sawtooth'; const m2 = C.createOscillator(); m2.type = 'square'; const m2g = C.createGain(); m2g.gain.value = 0.25; m2.connect(m2g);
        const vib = C.createOscillator(), vg = C.createGain(); vib.frequency.value = 5.8; vg.gain.value = 0; vib.connect(vg); vg.connect(m.frequency); vg.connect(m2.frequency);
        const mg = C.createGain(); mg.gain.value = 0; m.connect(mg); m2g.connect(mg); mg.connect(pk);
        const SC = [0, 1, 4, 5, 7, 8, 11, 12, 13, 16]; let tt = t + 0.6, idx = 4 + (rnd() * 3 | 0); const f0 = T0 * Math.pow(2, SC[idx] / 12); m.frequency.setValueAtTime(f0, t); m2.frequency.setValueAtTime(f0, t);
        while (tt < t + Ln - 0.8){ const d = 0.3 + rnd() * 0.7; idx = clamp(idx + [-2, -1, -1, 1, 1, 2, 0][rnd() * 7 | 0], 0, SC.length - 1); const f = T0 * Math.pow(2, SC[idx] / 12);
          m.frequency.setTargetAtTime(f, tt, 0.04); m2.frequency.setTargetAtTime(f, tt, 0.04); vg.gain.setTargetAtTime(d > 0.6 ? f * 0.025 : 0, tt + 0.15, 0.1); mg.gain.setTargetAtTime(0.3, tt, 0.03); if (rnd() < 0.25) mg.gain.setTargetAtTime(0.05, tt + d - 0.06, 0.02); tt += d; }
        mg.gain.setTargetAtTime(0, t + Ln - 0.6, 0.15);
        for (let k = 0, tb = t + 0.6; tb < t + Ln - 0.5; k++, tb += 0.28){ const p = k % 8; if (p === 0 || p === 3 || p === 6) o_(C, 'sine', 95, tb, 0.25, 0.5, out, 0.002, 55); else if (rnd() < 0.6) n_(C, 'bandpass', 1900, 1.4, tb, 0.06, 0.3, out, 0.001); }
        for (const x of [dr, m, m2, vib]){ x.start(t); x.stop(t + Ln + 0.1); }
        return Ln + 0.5; },
      ship(C, out, t){ const Ls = 2 + rnd() * 2, f = 82 + rnd() * 25, lp = lpf(C, 700, out);
        for (const [m, a] of [[1, 0.5], [1.5, 0.22], [2, 0.18]]){ const o = tone(C, 'sawtooth', f * m, t, Ls, a, lp, 0.35, 0.9); o.detune.value = (rnd() - 0.5) * 12; }
        return Ls + 3; },
      crane(C, out, t){ const n = 4 + (rnd() * 5 | 0), f = 1050 + rnd() * 200; for (let i = 0; i < n; i++) tone(C, 'square', f, t + i * 0.5, 0.25, 0.15, out, 0.01, 0.02); return n * 0.5 + 0.3; },
      jet(C, out, t){ const Lj = 12 + rnd() * 6, s = C.createBufferSource(); s.buffer = buf('brown'); s.loop = true; const lp = C.createBiquadFilter(); lp.type = 'lowpass';
        lp.frequency.setValueAtTime(250, t); lp.frequency.linearRampToValueAtTime(1600, t + Lj * 0.45); lp.frequency.linearRampToValueAtTime(300, t + Lj);
        const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(1.4, t + Lj * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + Lj); s.connect(lp); lp.connect(g); g.connect(out); s.start(t, rnd() * 2); s.stop(t + Lj + 0.1);
        const w = C.createOscillator(), wg = C.createGain(); w.frequency.setValueAtTime(3300, t); w.frequency.linearRampToValueAtTime(3000, t + Lj * 0.5); w.frequency.linearRampToValueAtTime(2500, t + Lj);
        wg.gain.setValueAtTime(0.0001, t); wg.gain.exponentialRampToValueAtTime(0.03, t + Lj * 0.45); wg.gain.exponentialRampToValueAtTime(0.0001, t + Lj); w.connect(wg); wg.connect(out); w.start(t); w.stop(t + Lj + 0.1);
        return Lj + 0.5; },
      thorn(C, out, t){ const lp = lpf(C, 1800, out), n = rnd() < 0.5 ? 2 : 1; for (let k = 0; k < n; k++) for (const f of [277, 349]) tone(C, 'sawtooth', f, t + k * 1.3, 0.9, 0.12, lp, 0.04, 0.15); return n * 1.3 + 0.6; },
      clack(C, out, t){ for (const k of [0, 0.11]){ n_(C, 'lowpass', 1800, 1, t + k, 0.06, 0.8, out, 0.001); o_(C, 'sine', 140, t + k, 0.07, 0.4, out, 0.001, 90); } return 0.4; },
      busstop(C, out, t){ n_(C, 'highpass', 2200, 0.7, t, 0.7, 0.9, out, 0.003); n_(C, 'bandpass', 4500, 1, t + 0.05, 0.4, 0.4, out, 0.002); SYN.door(C, out, t + 0.9); return 2; },
      door(C, out, t){ n_(C, 'bandpass', 3000, 1.2, t, 0.45, 0.5, out, 0.02); o_(C, 'sine', 110, t + 0.45, 0.12, 0.6, out, 0.002, 70); n_(C, 'lowpass', 600, 1, t + 0.45, 0.1, 0.5, out, 0.002); return 1; },
      sbell(C, out, t){ const Lb = 2 + rnd(), os = C.createOscillator(); os.type = 'square'; os.frequency.value = 880; gate(C, t, Lb, 26, os, env(C, t, Lb, 0.35, bp(C, 1800, 1.5, out), 0.01, 0.05)); os.start(t); os.stop(t + Lb + 0.05); return Lb + 0.3; },
      moo(C, out, t){ const Lm = 1 + rnd() * 0.8, f = 115 + rnd() * 30, os = C.createOscillator(); os.type = 'sawtooth'; os.frequency.setValueAtTime(f * 0.9, t); os.frequency.linearRampToValueAtTime(f * 1.1, t + 0.3); os.frequency.linearRampToValueAtTime(f * 0.85, t + Lm);
        const lp = C.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.4); lp.frequency.linearRampToValueAtTime(500, t + Lm); lp.connect(bp(C, 450, 3, out)); lp.connect(bp(C, 900, 4, out));
        os.connect(env(C, t, Lm, 1, lp, 0.15, 0.3)); os.start(t); os.stop(t + Lm + 0.05); return Lm + 0.3; },
      drip(C, out, t){ const f = 900 + rnd() * 1700; o_(C, 'sine', f, t, 0.06, 0.35, out, 0.001, f * 0.55); n_(C, 'highpass', 5000, 0.7, t, 0.01, 0.1, out, 0.001); return 0.2; },
      spray(C, out, t){ n_(C, 'lowpass', 2600, 0.7, t, 0.25 + rnd() * 0.2, 0.5, out, 0.01, 600); return 0.6; },
    };
    // loudness at the reference distance, and the reference distance (m): further away = quieter, duller and later
    const LV = { horn: [0.5, 25], caw: [0.3, 8], myna: [0.22, 6], koel: [0.3, 15], sparrow: [0.16, 5], hillbird: [0.22, 10], frog: [0.3, 8], dog: [0.35, 10], cooker: [0.16, 8], shutter: [0.25, 8], tea: [0.2, 4],
      call: [0.25, 8], clank: [0.35, 10], jackhammer: [0.3, 12], grinder: [0.15, 10], tbell: [0.35, 25], handbell: [0.25, 10], cbell: [0.45, 60], nadas: [0.35, 30], ship: [0.9, 150], crane: [0.15, 25], jet: [0.6, 250],
      thorn: [0.6, 60], clack: [0.4, 15], busstop: [0.3, 8], door: [0.3, 6], sbell: [0.25, 20], moo: [0.35, 10], drip: [0.12, 2], spray: [0.12, 2] };
    const MAXEV = 10;
    function rel(x, z){ const c = camera.position, e = camera.matrixWorld.elements, dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz) || 1; return { d, pan: clamp((dx * e[0] + dz * e[2]) / d, -1, 1) * 0.85 }; }
    function emit(name, x, z, o){
      if (!A0() || game.muted || !K.on) return null; const fn = SYN[name]; if (!fn) return null; o = o || {};
      const now = A.currentTime; for (let i = live.length - 1; i >= 0; i--) if (live[i] < now) live.splice(i, 1);
      if (live.length >= MAXEV) return null;
      const r = rel(x, z), lv = LV[name] || [0.2, 10], g = (o.vol || 1) * lv[0] * lv[1] / (lv[1] + r.d);
      if (g < 0.003) return null;
      const out = A.createGain(); out.gain.value = g; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = clamp(16000 * Math.exp(-r.d / 260), 700, 16000); out.connect(lp);
      let tail = lp; if (A.createStereoPanner){ const p = A.createStereoPanner(); p.pan.value = r.pan; lp.connect(p); tail = p; } tail.connect(IN);
      const dur = fn(A, out, now + 0.02 + Math.min(r.d / 343, 1.5), o) || 2;
      live.push(now + dur + 0.5); evN++; LOG.push([name, Math.round(r.d), +K.hour.toFixed(1)]); if (LOG.length > 40) LOG.shift();
      return Math.round(r.d);
    }

    /* ---------- thunder: close = a tearing crack and a boom; far = long soft low rolls ---------- */
    function thunderAR(dist){
      if (!A0() || game.muted) return;
      const t = A.currentTime + Math.min(dist / 343, 6), close = dist < 650, far = dist > 1300, peak = clamp(1.4 - dist / 1700, 0.25, 1.15) * 0.5;
      const out = A.createGain(); let tail = out; if (A.createStereoPanner){ const p = A.createStereoPanner(); p.pan.value = (rnd() * 2 - 1) * 0.6; out.connect(p); tail = p; } tail.connect(IN); tail.connect(TH);
      if (close){ n_(A, 'highpass', 2400, 0.7, t, 0.12, peak * 1.3, out, 0.002); for (let k = 0; k < 5; k++) n_(A, 'bandpass', 1500 + rnd() * 2500, 0.8, t + 0.03 + rnd() * 0.3, 0.05 + rnd() * 0.08, peak * (0.5 + rnd() * 0.5), out, 0.002); }
      o_(A, 'sine', close ? 62 : 48, t + (close ? 0.05 : 0.2), 2.2, peak * (close ? 1 : 0.6), out, close ? 0.02 : 0.25, 26);
      const Lt = far ? 7 + rnd() * 5 : 4 + rnd() * 4, n = 3 + (rnd() * 4 | 0);
      for (let i = 0; i < n; i++){ const t0 = t + (close ? 0.1 : 0.3) + (i / n) * Lt * 0.7 + rnd() * 0.6, d = 1.2 + rnd() * 2.2, s = A.createBufferSource(); s.buffer = buf('brown'); s.loop = true;
        const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(far ? 220 : close ? 900 : 480, t0); lp.frequency.exponentialRampToValueAtTime(far ? 90 : 160, t0 + d);
        const g = A.createGain(), pk = peak * (i === 0 ? 1.6 : 0.6 + rnd() * 0.9) * (far ? 1.3 : 1.1); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(pk, t0 + (far ? 0.5 : 0.12)); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
        s.connect(lp); lp.connect(g); g.connect(out); s.start(t0, rnd() * 3); s.stop(t0 + d + 0.1); }
      LOG.push(['thunder', Math.round(dist), +K.hour.toFixed(1)]); if (LOG.length > 40) LOG.shift();
    }
    if (typeof thunder === 'function') override('thunder', d => thunderAR(d));

    /* ---------- places ---------- */
    const TOWNS = [[-800, -560, 420, 0.7], [-800, 401, 360, 0.6], [163, -1034, 560, 0.55], [140, -1460, 380, 0.5], [-1439, 1343, 150, 0.35], [-1670, 2120, 150, 0.35], [-560, 2180, 160, 0.35], [-1900, -380, 330, 0.3]];
    const HILLS = [[-1900, -380, 330], [-1940, 560, 300], [-2330, -150, 260], [-1929, -931, 120], [-1310, -362, 90]];   // Mukil Malai hill station, ghat road, tea estate, viewpoint, halt
    const VILLAGES = [[-1439, 1343, 200], [-1670, 2120, 200], [-560, 2180, 220]];
    // busy spots: x, z, r, k, kind
    const BUSY = [[80, 240, 110, 1, 'market'], [280, -40, 80, 0.8, 'station'], [512, 60, 150, 0.75, 'beach'], [-800, 401, 170, 0.6, 'market'], [300, -1000, 200, 0.45, 'town'], [-1900, -380, 200, 0.35, 'market'], [-800, -560, 260, 0.35, 'office'], [-1259, 1614, 60, 0.5, 'tea']];
    const actH = (h, kind) => kind === 'beach' ? 0.05 + 0.55 * bump(h, 5, 6, 8, 9) + 0.95 * bump(h, 15.5, 17, 21, 22.5) + 0.25 * bump(h, 9, 10, 15, 16)
      : kind === 'office' ? 0.1 + 0.9 * bump(h, 8, 9.5, 18, 19.5)
      : 0.08 + 0.75 * bump(h, 5.5, 8, 21, 23) + 0.2 * bump(h, 17, 18, 21, 22);
    let temples = null, churches = null, works = null;
    function lists(){
      if (temples) return; temples = (typeof pagodaSpots !== 'undefined' ? pagodaSpots.map(p => [p[0], p[1]]) : []).concat([[-870, 372], [-620, 2250]]);
      churches = [[362.75, -997.25]]; try { if (typeof LG.MKX !== 'undefined' && LG.MKX.church) churches.push([LG.MKX.church.x, LG.MKX.church.z]); } catch (e){}
      works = []; try { if (typeof AKX !== 'undefined' && AKX.WORKS) for (const W of AKX.WORKS){ const s = (W.s0 + W.s1) / 2; works.push(W.axis === 'z' ? [W.c, s] : [s, W.c]); } } catch (e){}
    }
    const nearest = (P, x, z) => { let b = null, bd = 1e9; for (const p of P){ const d = Math.hypot(p[0] - x, p[1] - z); if (d < bd){ bd = d; b = p; } } return [b, bd]; };
    const around = (x, z, r0, r1) => { const a = rnd() * TAU, r = r0 + rnd() * (r1 - r0); return [x + Math.cos(a) * r, z + Math.sin(a) * r]; };
    const racing = () => game.mode !== 'free' || (typeof RX !== 'undefined' && RX && RX.drag) || (typeof RLY !== 'undefined' && RLY && RLY.run) || (typeof game.race !== 'undefined' && game.race && (game.race.state === 'running' || game.race.state === 'countdown'));

    /* ---------- every quarter second: where am I, what time is it, what should I hear ---------- */
    let seaT = 0, gustT = 0, gust = 1, wave = { t: 99, P: 8 }, lastHr = -1, aqN = 0, trainHorn = {};
    function zone(dt){
      const t = A.currentTime;
      const play = game.state === 'play' && !game.muted && !game.inSpace && !game.inRocket && S.vol > 0;
      if (!play){ if (K.on){ K.on = false; OUT.gain.setTargetAtTime(0, t, 0.3); } for (const k in L) lSet(L[k], 0, 0.3); rv(false); return; }
      K.on = true; lists();
      const f = focus(), x = f.x, z = f.z, y = f.y || 0, h = K.hour = ((game.dayT * 24) % 24 + 24) % 24;
      K.race = racing();
      K.alt = game.inPlane ? clamp(1 - (y - 8) / 150, 0, 1) : 1;
      // the city, towns and villages
      const dOut = Math.hypot(Math.max(0, -497 - x, x - 568), Math.max(0, -497 - z, z - 497));
      K.city = 1 - sm(0, 260, dOut);
      let urb = 0; for (const T of TOWNS){ const d = Math.hypot(x - T[0], z - T[1]); urb = Math.max(urb, T[3] * (1 - sm(T[2], T[2] + 200, d))); } K.urban = Math.max(urb, K.city);
      let vil = 0; for (const V of VILLAGES) vil = Math.max(vil, 1 - sm(V[2], V[2] + 150, Math.hypot(x - V[0], z - V[1])));
      let hl = typeof inHillBox === 'function' && inHillBox(x, z) ? 1 : 0; for (const Hs of HILLS) hl = Math.max(hl, 1 - sm(Hs[2], Hs[2] + 150, Math.hypot(x - Hs[0], z - Hs[1]))); K.hill += (hl - K.hill) * 0.3;
      // crowds and markets
      let crowd = 0, market = 0, tea = 0; for (const Bs of BUSY){ const k = Bs[3] * (1 - sm(Bs[2], Bs[2] * 1.6, Math.hypot(x - Bs[0], z - Bs[1]))) * actH(h, Bs[4]); crowd = Math.max(crowd, k); if (Bs[4] === 'market' || Bs[4] === 'station' || Bs[4] === 'beach') market = Math.max(market, k); if (Bs[4] === 'tea') tea = Math.max(tea, k); }
      let pn = 0; for (const p of peds) if (p.on && Math.abs(p.x - x) < 40 && Math.abs(p.z - z) < 40) pn++;
      K.crowd = clamp(Math.max(crowd, K.city * 0.25 * actH(h, 'city')) + Math.min(0.35, pn * 0.05), 0, 1); K.market = market; K.tea = tea;
      // the sea and lakes (land checks in a ring round you, once a second)
      seaT -= dt; if (seaT <= 0){ seaT = 1; let wn = 0, wt = 0, bw = 0;
        for (let i = 0; i < 8; i++){ const a = i * TAU / 8 + 0.3; for (const [r, w] of [[45, 1.4], [130, 1], [260, 0.6]]){ const wet = !onLand(x + Math.cos(a) * r, z + Math.sin(a) * r); wt += w; if (wet){ wn += w; if (r === 260) bw++; } } }
        K.sea = game.inPlane ? 0 : onLand(x, z) ? wn / wt : 1; K.big = bw / 8; }
      K.port = 1 - sm(380, 700, Math.hypot(x - 70, z + 1960));
      K.air = 1 - sm(0, 900, Math.hypot(Math.max(0, Math.abs(x - 690) - 30), Math.max(0, Math.abs(z) - 460)));
      K.rural = clamp(1 - K.urban - K.hill * 0.5, 0, 1) * (1 - K.sea);
      // time of day
      K.dawn = bump(h, 4.8, 6, 7.5, 8.8); K.dusk = bump(h, 16.8, 17.6, 18.6, 19.4); K.night = h >= 12 ? sm(18.3, 19.6, h) : 1 - sm(4.8, 6, h); const day = 1 - K.night;
      if (typeof AJ !== 'undefined' && AJ && AJ.C){ K.dens = AJ.C.dens; K.rush = AJ.C.rush; } else { K.dens = 0.2 + actH(h, 'city') * 1.2; K.rush = bump(h, 7.5, 8.5, 9.5, 10.5) + bump(h, 17.5, 18.5, 19.5, 20.5); }
      // weather
      K.rain = game.rainI; K.wet = Math.max(game.rainI, game.roadWet);
      // inside: closed car in cockpit view, or under a roof / flyover / bridge, or the container maze
      const car = !game.onFoot && !game.inPlane && game.player && game.player.spec ? game.player.spec : null;
      K.open = !car || !!(car.bike || car.auto || car.monster);
      K.seal = (game.camMode === 3 && !game.onFoot && !K.open) || !!game.inPlane;
      const cov = !game.inPlane && (!!(typeof hideSpotAt === 'function' && hideSpotAt(x, z)) || groundAt(x, z, y + 80) > y + 3.5);
      K.cover = cov ? 1 : 0;
      const maze = x > -330 && x < 328 && z > -2092 && z < -1858 ? 0.55 : 0;
      K.encl += ((cov ? 1 : maze) - K.encl) * 0.35;
      K.speed = car ? Math.hypot(game.player.vx || 0, game.player.vz || 0) : 0;
      const busy = S.busy ? (K.race ? 0.5 : 1) : 0;
      // mixer: ambience volume, fade with height in a plane, muffled in a closed car
      OUT.gain.setTargetAtTime(S.vol * K.alt, t, 0.5);
      LP.frequency.setTargetAtTime(K.seal ? 900 : 18000, t, 0.15); IN.gain.setTargetAtTime(K.seal ? 0.55 : 1, t, 0.15);
      RVS.gain.setTargetAtTime(K.encl * 0.6, t, 0.2); rv(K.encl > 0.04);
      if (rvOn && typeof game.engGain !== 'undefined' && game.engGain && tapped !== game.engGain){ try { if (tapped) tapped.disconnect(RVS); game.engGain.connect(RVS); tapped = game.engGain; } catch (e){} }
      // --- the bed ---
      lSet(L.hum, 0.075 * (K.city * 0.85 + K.urban * 0.3) * (0.3 + 0.7 * clamp(K.dens / 1.6, 0, 1)) * busy * (1 - 0.6 * K.sea) * (0.8 + 0.4 * rnd()), 1.2);
      lSet(L.crowd, 0.09 * K.crowd * (S.busy ? (K.race ? 0.3 : 1) : 0) * (1 - K.rain * 0.6), 1);
      gustT -= dt; if (gustT <= 0){ gustT = 1.5 + rnd() * 3; gust = 0.4 + rnd() * 0.9; if (L.wind.n) L.wind.n.f.frequency.setTargetAtTime(300 + gust * 450, t, 0.9); }
      K.wind = clamp(clamp((game.WX.wind - 3) / 10, 0, 1) * 0.6 + (game.WX.storm || 0) * 0.5 + K.sea * 0.3 + K.hill * 0.4 + K.rain * 0.2, 0, 1.2);
      lSet(L.wind, 0.045 * K.wind * gust, 0.9);
      lSet(L.waves, K.sea > 0.04 ? 1 : 0);
      if (L.waves.src){ wave.t += dt; if (wave.t >= wave.P){ wave.t = 0; wave.P = L.waves.t0 > t - 1 ? 1.5 : 6 + rnd() * 5; const g = L.waves.g.gain, lp = L.waves.n.f.frequency, P = wave.P, base = 0.24 * Math.sqrt(K.sea), c = K.big, tc = t + P * 0.55;
          g.cancelScheduledValues(t); g.setValueAtTime(Math.max(g.value, 0.0001), t); g.linearRampToValueAtTime(base * (0.45 + 0.25 * c), tc); g.linearRampToValueAtTime(base * (0.5 + 0.9 * c), tc + 0.25); g.linearRampToValueAtTime(base * 0.3, t + P);
          lp.cancelScheduledValues(t); lp.setValueAtTime(Math.max(lp.value, 100), t); lp.linearRampToValueAtTime(500 + 300 * c, tc); lp.linearRampToValueAtTime(900 + 2200 * c, tc + 0.25); lp.exponentialRampToValueAtTime(450, t + P); } }
      lSet(L.insects, 0.05 * K.night * (1 - 0.6 * K.city) * (1 - 0.85 * K.rain) * (1 - 0.7 * K.sea) * (K.hill ? 0.7 : 1));
      const heavy = sm(0.45, 1, K.rain);
      lSet(L.patter, 0.07 * Math.pow(K.rain, 0.6) * (1 - 0.4 * heavy) * (K.cover ? 0.5 : 1), 0.5);
      lSet(L.roar, 0.09 * heavy, 0.6);
      const roofK = K.seal && !game.inPlane ? 1 : K.cover ? 0.8 : 0;
      if (L.roof.src){ L.roof.n.f.frequency.setTargetAtTime(K.cover && !K.seal ? 1500 : 5500, t, 0.3); L.roof.src.playbackRate.setTargetAtTime(K.cover && !K.seal ? 0.6 : 0.85 + 0.35 * K.rain, t, 0.5); }
      lSet(L.roof, 0.12 * roofK * Math.pow(K.rain, 0.7), 0.3);
      lSet(L.hiss, 0.05 * K.wet * clamp((K.speed - 3) / 27, 0, 1), 0.2); if (L.hiss.n) L.hiss.n.f.frequency.setTargetAtTime(2400 + K.speed * 40, t, 0.2);
      // --- things that happen now and then ---
      events(dt, x, z, h, day, busy, vil);
      // AQ (people + city life): sounds at the places it tells us about
      try { const Q = typeof window !== 'undefined' ? window.AQ_EVENTS : null; if (Array.isArray(Q)){ if (aqN > Q.length) aqN = Q.length; while (aqN < Q.length) aq(Q[aqN++]); } } catch (e){}
    }
    const R = (name, rate, dt, place, o) => { if (rate > 0 && rnd() < rate * dt && !(cd[name] > A.currentTime)){ const p = place(); if (p) emit(name, p[0], p[1], o); } };
    const cool = (name, s) => { cd[name] = A.currentTime + s; };
    function events(dt, x, z, h, day, busy, vil){
      const land = 1 - K.sea * 0.8, noRain = 1 - K.rain * 0.8, near = (a, b) => () => around(x, z, a, b), cityish = Math.max(K.city, K.urban * 0.7);
      if (busy && !K.race){
        R('horn', (0.04 + 0.45 * K.rush + 0.12 * clamp(K.dens, 0, 1.6)) * K.city + 0.04 * K.urban, dt, near(60, 380));
        R('call', 0.14 * K.market, dt, near(12, 60));
        R('shutter', 0.05 * (bump(h, 7, 7.5, 9.5, 10.5) + bump(h, 20.5, 21, 22.5, 23.5)) * (K.market + K.city * 0.4), dt, near(12, 60));
        if (h > 7.5 && h < 19 && works.length){ const [W, d] = nearest(works, x, z); if (d < 180){ const at = () => [W[0] + (rnd() - 0.5) * 16, W[1] + (rnd() - 0.5) * 16];
          R('clank', 0.45, dt, at); R('jackhammer', 0.1, dt, at); R('grinder', 0.05, dt, at); } }
      }
      R('dog', (0.012 + 0.045 * K.night) * (cityish * 0.7 + vil * 0.8 + K.rural * 0.4) * land, dt, near(25, 140));
      R('cooker', (bump(h, 6.3, 7, 8.5, 9.3) + bump(h, 11.3, 12, 13.3, 14) + 0.8 * bump(h, 18.5, 19.3, 20.5, 21.3)) * 0.035 * Math.max(cityish * (1 - K.crowd * 0.5), vil), dt, near(18, 80));
      R('tea', bump(h, 5.5, 6.5, 21, 22) * (0.04 * K.city + 0.35 * K.tea), dt, K.tea > 0.1 ? () => around(-1259, 1614, 2, 12) : near(6, 30));
      // temples and churches
      const [T, td] = nearest(temples, x, z);
      if (td < 280){ const pooja = bump(h, 5.3, 6, 7.5, 8.2) + bump(h, 11.5, 11.8, 12.4, 12.7) + bump(h, 17.3, 18, 19.5, 20.3), at = () => [T[0], T[1]];
        R('tbell', 0.015 + 0.07 * pooja, dt, at); R('handbell', 0.02 * pooja, dt, at);
        if (pooja > 0.3 && rnd() < 0.012 * dt * 4 && !(cd.nadas > A.currentTime)){ cool('nadas', 70); emit('nadas', T[0], T[1]); } }
      const hr = Math.floor(h);
      if (lastHr >= 0 && hr !== lastHr && hr >= 6 && hr <= 20){ const [Ch, cdist] = nearest(churches, x, z); if (cdist < 700) emit('cbell', Ch[0], Ch[1], { n: Math.min(6, ((hr + 11) % 12) + 1) }); }
      lastHr = hr;
      // birds and frogs
      const birds = day * land * noRain * K.alt;
      R('caw', (0.025 + 0.22 * K.dawn + 0.2 * K.dusk) * birds * (0.5 + 0.5 * cityish), dt, near(10, 70));
      R('myna', (0.02 + 0.15 * K.dawn) * birds * (1 - K.hill * 0.6), dt, near(8, 60));
      R('koel', (0.008 + 0.06 * K.dawn) * birds + 0.004 * K.night * land, dt, near(20, 120));
      R('sparrow', (0.02 + 0.1 * K.dawn) * birds * Math.max(cityish, vil), dt, near(5, 40));
      R('hillbird', K.hill * (0.06 + 0.2 * K.dawn) * birds, dt, near(10, 80));
      const frogK = Math.max(K.rural * 0.6, K.sea > 0.05 && K.big < 0.5 ? 0.8 : 0, K.wet > 0.35 ? 0.7 : 0) * (1 - K.big);
      R('frog', K.night * (0.02 + 0.3 * frogK), dt, near(10, 70));
      // the port, the airport, trains
      if (K.port > 0.05){ const CX = [-290, -210, -130, 100, 180, 260];
        if (rnd() < 0.025 * K.port * dt && !(cd.ship > A.currentTime)){ cool('ship', 20); emit('ship', rnd() < 0.5 ? -210 : 180, -2183); }
        R('crane', 0.07 * K.port, dt, () => [CX[rnd() * CX.length | 0], -2135]); }
      if (K.air > 0.05 && rnd() < 0.035 * K.air * dt && !(cd.jet > A.currentTime)){ cool('jet', 28); emit('jet', 690, (rnd() - 0.5) * 900); }
      if (busy) R('thorn', 0.02 * (1 - sm(150, 450, Math.hypot(x - 280, z + 40))), dt, () => [280 + (rnd() - 0.5) * 60, -40 + (rnd() - 0.5) * 60]);
      // cows (group AK)
      try { if (typeof AKX !== 'undefined' && AKX.COWS) for (const C of AKX.COWS){ if (C.on !== false && C.x !== undefined && Math.abs(C.x - x) < 60 && Math.abs(C.z - z) < 60){ R('moo', 0.03, dt, () => [C.x, C.z]); break; } } } catch (e){}
      // drips after rain or from a shelter while it rains; spray from the tyres on a wet road
      R('drip', (K.rain < 0.08 && game.roadWet > 0.12 ? 1.2 * game.roadWet : 0) + (K.cover && K.rain > 0.1 ? 2 * K.rain : 0), dt, near(2, 12));
      if (K.wet > 0.3 && K.speed > 8 && !K.seal) R('spray', 1.5 * K.wet, dt, () => [game.player.x + (rnd() - 0.5) * 3, game.player.z + (rnd() - 0.5) * 3]);
    }

    /* ---------- vehicles near you (ten times a second) ---------- */
    const busSt = new WeakMap();
    function voices(){
      const cx = camera.position.x, cz = camera.position.z, quiet = !S.busy || K.race;
      let i1 = null, i1d = 30, i2 = null, i2d = 30, au = null, aud = 45, bk = null, bkd = 40, hv = null, hvd = 45;
      const see = (o, kind, sp) => { const dx = o.x - cx, dz = o.z - cz; if (Math.abs(dx) > 50 || Math.abs(dz) > 50) return; const d = Math.hypot(dx, dz);
        if (kind === 'car'){ if (sp < 0.7){ if (d < i1d){ i2 = i1; i2d = i1d; i1 = o; i1d = d; } else if (d < i2d){ i2 = o; i2d = d; } } }
        else if (kind === 'auto'){ if (d < aud){ au = o; aud = d; } } else if (kind === 'bike'){ if (d < bkd){ bk = o; bkd = d; } } else if (d < hvd){ hv = o; hvd = d; } };
      if (!quiet){
        for (const t of game.traffic) if (t !== game.player && !t.gone) see(t, t.spec && t.spec.auto ? 'auto' : t.isBus ? 'heavy' : 'car', Math.abs(t.speed || 0));
        if (typeof CROWD !== 'undefined' && !CROWD.asleep) for (const c of CROWD.cars) see(c, c.ty === 0 ? 'auto' : 'car', Math.abs(c.speed || 0));
        if (typeof AJ !== 'undefined' && AJ.C && AJ.C.on) for (const a of AJ.AG) if (a.on) see(a, a.kind === 'bike' ? 'bike' : a.kind === 'auto' ? 'auto' : a.kind === 'truck' || a.kind === 'bus' ? 'heavy' : 'car', Math.abs(a.speed || 0));
        if (typeof ABX !== 'undefined' && ABX.buses) for (const Bu of ABX.buses) if (Bu.on){ see(Bu, 'heavy', Math.abs(Bu.speed || 0));
          const pv = busSt.get(Bu); if (pv !== undefined && pv !== Bu.st){ if (Bu.st === 'stop') emit('busstop', Bu.x, Bu.z); else if (pv === 'stop') emit('door', Bu.x, Bu.z); } busSt.set(Bu, Bu.st); }
      }
      const put = (l, o, d, base, ref, rate) => { if (!o){ lSet(l, 0, 0.3); return; } lSet(l, base * ref / (ref + d), 0.12); if (l.src){ const r = rel(o.x, o.z), t = A.currentTime; if (l.n.pan) l.n.pan.pan.setTargetAtTime(r.pan, t, 0.08); if (rate) l.src.playbackRate.setTargetAtTime(rate, t, 0.15); } };
      put(L.idle1, i1, i1d, 0.05, 6); put(L.idle2, i2, i2d, 0.04, 6);
      put(L.auto, au, aud, 0.06, 8, au ? clamp(2.6 + Math.abs(au.speed || 0) * 0.25, 2.6, 7) : 0);
      put(L.bike, bk, bkd, 0.05, 8, bk ? clamp(3.2 + Math.abs(bk.speed || 0) * 0.35, 3.2, 10) : 0);
      put(L.heavy, hv, hvd, 0.07, 10, hv ? clamp(0.55 + Math.abs(hv.speed || 0) * 0.03, 0.55, 1.4) : 0);
      // trains: a rumble that follows the nearest moving one, a horn as it comes close, wheels clacking
      let tr = null, trd = 320, trv = 0;
      try { for (const [id, T] of [['main', typeof LG.LX !== 'undefined' && LG.LX.TRAIN ? { p: LG.LX.TRAIN.mesh && LG.LX.TRAIN.mesh.position, v: LG.LX.TRAIN.v } : null], ['toy', typeof LG.MKX !== 'undefined' && LG.MKX.train ? { p: LG.MKX.train.pos, v: LG.MKX.train.v } : null]]){
        if (!T || !T.p || Math.abs(T.v || 0) < 0.5) continue; const d = Math.hypot(T.p.x - cx, T.p.z - cz); if (d < trd){ tr = T.p; trd = d; trv = Math.abs(T.v); }
        const was = trainHorn[id]; trainHorn[id] = d; if (was !== undefined && d < 260 && was >= 260) emit('thorn', T.p.x, T.p.z); } } catch (e){}
      if (tr){ const k = Math.pow(1 - trd / 320, 1.5) * Math.min(1, trv / 10); lSet(L.train, 0.14 * k, 0.3); if (L.train.n && L.train.n.pan) L.train.n.pan.pan.setTargetAtTime(rel(tr.x, tr.z).pan, A.currentTime, 0.1);
        if (k > 0.05 && rnd() < trv / 13 * 0.1) emit('clack', tr.x, tr.z); } else lSet(L.train, 0, 0.5);
    }
    function aq(d){
      if (!d) return; const k = String(d.kind || d.type || d.what || d.name || d.sound || ''), x = +d.x, z = +d.z; if (!isFinite(x) || !isFinite(z)) return;
      const MAP = [[/dog|bark/i, 'dog'], [/school|class/i, 'sbell'], [/temple/i, 'tbell'], [/church/i, 'cbell'], [/shutter|shop/i, 'shutter'], [/cooker|whistle/i, 'cooker'], [/tea|glass|clink/i, 'tea'], [/horn|honk/i, 'horn'], [/bus/i, 'busstop'], [/cow|moo/i, 'moo'], [/crow|bird/i, 'caw'], [/vendor|seller|hawker|market|call/i, 'call'], [/bell/i, 'sbell']];
      const m = MAP.find(e => e[0].test(k)); if (m) emit(m[1], x, z, { vol: d.vol });
    }
    onHook('event', (type, d) => { if (type === 'aqLife') aq(d); });

    let zT = 0, vT = 0;
    onHook('frame', (realDt) => {
      if (!game.actx || !A0()) return; const dt = Math.min(0.1, realDt || 0.016);
      zT -= dt; vT -= dt;
      if (zT <= 0){ zT = 0.25; zone(0.25); }
      if (vT <= 0 && K.on){ vT = 0.1; voices(); }
    });

    /* ---------- Settings: "Ambience volume" and "Busy city sounds" ---------- */
    (function ui(){
      const mv = $('setMusic'), row = mv && mv.closest('.krow'); if (!row || $('arAmb')) return;
      const r = document.createElement('div'); r.className = 'krow'; r.innerHTML = '<span>Ambience volume <b id="arAmbV"></b></span><input id="arAmb" type="range" min="0" max="100" step="5">'; row.after(r);
      const bt = document.createElement('button'); bt.className = 'btn'; bt.id = 'arBusy'; bt.title = 'Traffic hum, far-off horns, crowds, shop sellers, shutters and road works';
      const few = $('setFew'); if (few) few.after(bt); else r.after(bt);
      const show = () => { $('arAmb').value = Math.round(S.vol * 100); $('arAmbV').textContent = Math.round(S.vol * 100) + '%'; bt.textContent = 'Busy city sounds: ' + (S.busy ? 'On' : 'Off'); };
      $('arAmb').oninput = () => { S.vol = +$('arAmb').value / 100; store.set('roadRiot.ambVol', String(Math.round(S.vol * 100))); show(); };
      bt.onclick = () => { S.busy = !S.busy; store.set('roadRiot.busyCity', S.busy ? '1' : '0'); show(); blip(660, .05, 'triangle'); };
      show();
    })();

    /* ---------- test helpers ---------- */
    const r3 = v => +(+v).toFixed(3);
    const AN = {};
    return {
      S, K, L, LOG, emit, thunder: thunderAR,
      stat(){ const lay = {}; for (const k in L) if (L[k].src) lay[k] = r3(L[k].tgt);
        return { on: K.on, hour: r3(K.hour), zone: { city: r3(K.city), urban: r3(K.urban), crowd: r3(K.crowd), market: r3(K.market), sea: r3(K.sea), big: r3(K.big), hill: r3(K.hill), port: r3(K.port), air: r3(K.air), rural: r3(K.rural),
          night: r3(K.night), dawn: r3(K.dawn), rain: r3(K.rain), wind: r3(K.wind), cover: K.cover, encl: r3(K.encl), seal: K.seal, race: !!K.race }, layers: lay, reverb: rvOn, live: live.length, events: LOG.slice(-12), evN }; },
      // RMS (dB) of every playing layer and of the whole ambience output, measured live with analysers
      probe(){ if (!A0()) return null; const t = {}; const add = (k, node) => { if (!AN[k]){ AN[k] = A.createAnalyser(); AN[k].fftSize = 2048; } try { node.connect(AN[k]); } catch (e){} };
        for (const k in L) if (L[k].g) add(k, L[k].g); add('OUT', OUT); return Object.keys(AN); },
      read(){ const o = {}, d = new Float32Array(2048); for (const k in AN){ AN[k].getFloatTimeDomainData(d); let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i]; const rms = Math.sqrt(s / d.length); o[k] = rms > 1e-7 ? +(20 * Math.log10(rms)).toFixed(1) : -140; } return o; },
      // render one sound (or a loop buffer) offline and measure it: proves it makes sound and doesn't clip
      async offline(name, sec){ sec = sec || 4; const C = new OfflineAudioContext(2, Math.round(44100 * sec), 44100); const g = C.createGain(); g.connect(C.destination);
        if (SYN[name]) SYN[name](C, g, 0.01, {}); else { const s = C.createBufferSource(); s.buffer = buf(name); s.loop = true; s.connect(g); s.start(0); }
        const b = await C.startRendering(), d = b.getChannelData(0); let s2 = 0, pk = 0; for (let i = 0; i < d.length; i++){ s2 += d[i] * d[i]; pk = Math.max(pk, Math.abs(d[i])); }
        return [name, +(20 * Math.log10(Math.sqrt(s2 / d.length) + 1e-9)).toFixed(1), +pk.toFixed(3)]; },
      async offlineAll(){ const out = []; for (const n of Object.keys(SYN).concat(['brown', 'babble', 'insects', 'patter', 'roof'])) out.push(await this.offline(n, n === 'nadas' || n === 'jet' || n === 'cbell' ? 12 : 4)); return out; },
      bench(n){ n = n || 200; const t0 = performance.now(); for (let i = 0; i < n; i++){ zone(0.25); voices(); } return +((performance.now() - t0) / n).toFixed(4); },
      nodes(){ let n = 0; for (const k in L) if (L[k].src) n += 4 + (L[k].pan ? 1 : 0); return n + live.length * 8; },
    };
  })();
}
