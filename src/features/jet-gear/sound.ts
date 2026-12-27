// @ts-nocheck — the sounds of the jet's wheels, all made in code: motor, wind, clunks, and grinding along on the belly
import { L as LG, game } from '@core';

export function soundKit(){
  const ok = () => game.actx && !game.muted && game.state === 'play', V = {};
  const bus = (vol, echo, ms) => { const g = game.actx.createGain(); g.gain.value = vol; LG.toBus(g, echo); setTimeout(() => g.disconnect(), ms); return g; };
  // a sound that runs on and on: made when it is first heard, thrown away when it is quiet
  const noise = (A, type, f, q) => { const s = A.createBufferSource(), b = A.createBiquadFilter(); s.buffer = LG.noiseBuffer(); s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); return [s, b, b]; };
  const osc = (A, type, f, vol) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.value = f; g.gain.value = vol; o.connect(g); return [o, g, o]; };
  const MAKE = {
    motor: A => [osc(A, 'sawtooth', 176, 0.16), osc(A, 'triangle', 529, 0.2), noise(A, 'bandpass', 640, 2.2)],
    wind: A => [noise(A, 'bandpass', 420, 0.7), noise(A, 'highpass', 2600, 0.5)],
    grind: A => [noise(A, 'bandpass', 760, 1.1), noise(A, 'bandpass', 2900, 2.5), osc(A, 'sawtooth', 58, 0.35)] };
  // vol 0 stops it; k: how fast or hard, it moves the pitch
  function run(name, vol, k = 0){
    let v = V[name]; if (vol < 0.004 || !ok()){ if (v){ const T = game.actx.currentTime; V[name] = null; v.g.gain.setTargetAtTime(0, T, 0.06); for (const [s] of v.L) s.stop(T + 0.4); setTimeout(() => v.g.disconnect(), 700); } return; }
    if (!v){ const A = game.actx, g = A.createGain(), L = MAKE[name](A); g.gain.value = 0; for (const [s, out] of L){ out.connect(g); s.start(); } LG.toBus(g, 0.08); v = V[name] = { g, L, f: L.map(l => l[2].frequency.value) }; }
    const T = game.actx.currentTime; v.g.gain.setTargetAtTime(vol, T, 0.05); v.L.forEach((l, i) => l[2].frequency.setTargetAtTime(v.f[i] * (1 + k), T, 0.08));
  }
  const S = fn => (...a) => { if (ok()) fn(game.actx.currentTime + 0.01, ...a); };
  return { run, hush(){ for (const k in V) if (V[k]) run(k, 0); },
    // a leg locks: the nose is lighter than the main legs
    clunk: S((t, leg, down) => { const o = bus(down ? 0.95 : 0.6, 0.08, 900), f = leg ? 88 + leg * 5 : 112; LG.sfxOsc('sine', f, t, 0.18, 0.3, o, 0.003, f * 0.5); LG.sfxNoise('lowpass', 1000, 0.8, t, 0.07, 0.17, o); if (down) LG.sfxOsc('triangle', 1450, t + 0.02, 0.06, 0.05, o, 0.002, 900); }),
    doors: S(t => { const o = bus(0.5, 0.06, 600); LG.sfxOsc('sine', 130, t, 0.1, 0.2, o, 0.003, 70); LG.sfxNoise('bandpass', 1500, 1.2, t, 0.04, 0.12, o); }),
    thud: S(t => { const o = bus(1, 0.4, 2500); LG.sfxOsc('sine', 74, t, 0.6, 0.6, o, 0.004, 30); LG.sfxNoise('lowpass', 700, 0.7, t, 0.5, 0.5, o, 0.004); LG.sfxNoise('bandpass', 2300, 1.5, t, 0.35, 0.25, o, 0.004); }),
    warn: S(t => { const o = bus(0.55, 0.04, 700); for (const [d, f] of [[0, 1180], [0.12, 880]]) LG.sfxOsc('square', f, t + d, 0.09, 0.09, o, 0.004); }) };
}
