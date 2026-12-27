// @ts-nocheck — the jet's weapon sounds, all made in code: the gun's long BRRRT, missile launch, blasts, lock-on beeps
import { L as LG, game } from '@core';

export function soundKit(){
  const ok = () => game.actx && !game.muted && game.state === 'play';
  const bus = (vol, echo, ms) => { const g = game.actx.createGain(); g.gain.value = vol; LG.toBus(g, echo); setTimeout(() => g.disconnect(), ms); return g; };
  // the gun: one second of 22 bangs, made once and looped while you hold the trigger
  let buf = null, gun = null;
  function gunBuf(){
    if (buf) return buf; const A = game.actx, sr = A.sampleRate, n = sr | 0; buf = A.createBuffer(1, n, sr); const d = buf.getChannelData(0), G = 22, gap = n / G; let lp = 0;
    for (let i = 0; i < n; i++){ const t = (i % gap) / sr, w = Math.random() * 2 - 1; lp += (w - lp) * 0.32; d[i] = (lp * 1.5 * Math.exp(-t * 62) + w * 0.5 * Math.exp(-t * 420) + Math.sin(6.2832 * (150 * t - 700 * t * t)) * 0.75 * Math.exp(-t * 48)) * 0.8; }
    return buf;
  }
  function gunOn(on){
    if (on && !gun && ok()){ const A = game.actx, s = A.createBufferSource(), g = A.createGain(), f = A.createBiquadFilter(); s.buffer = gunBuf(); s.loop = true; f.type = 'lowpass'; f.frequency.value = game.camMode === 3 ? 1500 : 5200; g.gain.value = 0.34; s.connect(f); f.connect(g); LG.toBus(g, 0.22); s.start(0, Math.random() * 0.5); gun = { s, g }; }
    else if (!on && gun){ const T = game.actx.currentTime, G = gun; gun = null; G.g.gain.setTargetAtTime(0, T, 0.03); G.s.stop(T + 0.25); setTimeout(() => G.g.disconnect(), 600); if (ok()) LG.sfxNoise('lowpass', 900, 0.6, T, 0.7, 0.16, bus(0.8, 0.5, 1500), 0.005); }
  }
  // the lock-on tone: beeps come from beep(); the steady tone is one oscillator that only exists while it is needed
  let tone = null;
  function lockTone(v){
    if (v > 0 && ok()){ if (!tone){ const A = game.actx, o = A.createOscillator(), g = A.createGain(), f = A.createBiquadFilter(); o.type = 'square'; o.frequency.value = 1240; f.type = 'lowpass'; f.frequency.value = 2600; g.gain.value = 0; o.connect(f); f.connect(g); LG.toBus(g, 0.04); o.start(); tone = { o, g }; } tone.g.gain.setTargetAtTime(v, game.actx.currentTime, 0.02); }
    else if (tone){ const T = game.actx.currentTime, t = tone; tone = null; t.g.gain.setTargetAtTime(0, T, 0.015); t.o.stop(T + 0.12); setTimeout(() => t.g.disconnect(), 400); }
  }
  const S = fn => (...a) => { if (ok()) fn(game.actx.currentTime + 0.01, ...a); };
  return { gunOn, lockTone,
    beep: S((t, f) => LG.sfxOsc('square', f, t, 0.05, 0.05, bus(0.7, 0.03, 300), 0.003)),
    dry: S(t => LG.sfxNoise('highpass', 3000, 0.7, t, 0.03, 0.12, bus(0.8, 0.05, 300))),
    tick: S(t => { const o = bus(0.7, 0.05, 400); LG.sfxOsc('triangle', 2100, t, 0.05, 0.12, o, 0.002, 1500); LG.sfxNoise('bandpass', 3800, 2, t, 0.05, 0.12, o); }),
    // a clunk as it drops off the wing, then the motor lights and tears away
    launch: S(t => { const o = bus(0.95, 0.35, 5000); LG.sfxNoise('lowpass', 400, 1, t, 0.08, 0.3, o); LG.sfxOsc('sine', 120, t, 0.1, 0.2, o, 0.003, 60); const f = LG.sfxNoise('bandpass', 700, 0.6, t + 0.3, 2.4, 0.5, o, 0.04); f.frequency.setValueAtTime(700, t + 0.3); f.frequency.exponentialRampToValueAtTime(2400, t + 0.6); f.frequency.exponentialRampToValueAtTime(260, t + 2.6); LG.sfxNoise('lowpass', 240, 0.8, t + 0.3, 1.7, 0.5, o, 0.05); }),
    // far blasts arrive later, quieter and duller, like real ones (but never so late that it feels broken)
    boom: S((t, dist, k) => { const T = t + Math.min(0.5, dist / 1400), n = Math.max(0.16, 1 / (1 + dist / 420)) * k, o = bus(1, 0.6, 6000); LG.sfxNoise('lowpass', 500 + 3500 / (1 + dist / 120), 0.5, T, 0.25, 0.7 * n, o); LG.sfxNoise('lowpass', 260, 0.6, T, 2.2, 0.75 * n, o, 0.01); LG.sfxOsc('sine', 92, T, 0.9, 0.8 * n, o, 0.004, 28); }),
    pop: S((t, dist) => { const n = Math.max(0.25, 1 / (1 + dist / 500)), o = bus(1, 0.3, 1500); LG.sfxNoise('bandpass', 1500, 0.6, t, 0.12, 0.7 * n, o); LG.sfxOsc('sine', 420, t, 0.12, 0.4 * n, o, 0.002, 90); }),
    hot: S(t => { const o = bus(0.8, 0.1, 1500); LG.sfxNoise('highpass', 4200, 0.7, t, 0.8, 0.14, o, 0.03); LG.sfxOsc('square', 300, t, 0.16, 0.06, o, 0.003, 180); }),
    ready: S(t => { const o = bus(0.7, 0.05, 500); LG.sfxOsc('triangle', 520, t, 0.06, 0.1, o); LG.sfxOsc('triangle', 780, t + 0.07, 0.08, 0.1, o); }),
    hush(){ gunOn(false); lockTone(0); } };
}
