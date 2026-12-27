// Vehicle feel: small real-life touches that need no new models.
//  - cars: a starter motor whirrs and the engine catches when you get in (electric cars hum softly instead)
//  - planes: the tyres chirp and smoke when they touch the runway, the gear and flaps whirr, and the whole jet shakes
//    just before it stalls or when you pull very hard
import { L, game, onHook, wrap } from '@core';

/** after the FPS monitor (736) and before the game starts (740) */
export const slot = '738-vehicle-feel';

type Out = AudioNode;
interface Feel {
  sfxOsc(type: OscillatorType, f: number, t: number, dur: number, peak: number, out: Out, att?: number, f2?: number): OscillatorNode;
  sfxNoise(type: BiquadFilterType, f: number, q: number, t: number, dur: number, peak: number, out: Out, att?: number): BiquadFilterNode;
  toBus(n: AudioNode, echo?: number): void;
  mfxEV(s: unknown): boolean;
  /** the shared particle pool: x, y, z, vx, vy, vz, life, start size, end size, r, g, b, alpha, lift, drag */
  PX: { emit(...n: number[]): void };
}

export function init(): void {
  const F = L as unknown as Feel;
  const ready = () => game.actx && !game.muted && game.state === 'play';
  const bus = (vol: number): GainNode => { const g = game.actx.createGain(); g.gain.value = vol; F.toBus(g, 0.08); setTimeout(() => g.disconnect(), 4000); return g; };

  // ---------- starting the engine ----------
  let lastFoot = false, coolT = 0;
  function startEngine(spec: { bike?: boolean; id?: string }): void {
    const t = game.actx.currentTime + 0.02, out = bus(0.8);
    if (F.mfxEV(spec)) { F.sfxOsc('sine', 420, t, 0.5, 0.05, out, 0.03, 640); F.sfxOsc('sine', 630, t + 0.16, 0.5, 0.04, out, 0.03, 960); return; }
    const turns = spec.bike ? 3 : 5, gap = 0.105;
    F.sfxNoise('highpass', 2500, 0.7, t, 0.03, 0.09, out);                                    // the key and the solenoid click
    for (let i = 0; i < turns; i++) {                                                         // the starter turning the engine over
      F.sfxOsc('sawtooth', 150 - i * 3, t + 0.05 + i * gap, gap * 0.95, 0.05, out, 0.02, 195);
      F.sfxNoise('bandpass', 700, 1.4, t + 0.05 + i * gap, gap * 0.8, 0.05, out, 0.02);
    }
    const t1 = t + 0.05 + turns * gap;                                                        // it fires
    F.sfxOsc('triangle', 58, t1, 0.4, 0.22, out, 0.006, 90); F.sfxNoise('lowpass', 420, 0.8, t1, 0.45, 0.16, out, 0.01);
  }

  // ---------- planes ----------
  let wasAir = false, gearK = -1, whirrT = 0, seen: unknown = null;
  wrap('updatePlane', next => function (this: unknown, dt: number) {
    const pl = game.inPlane as any, y0 = pl.y, p0 = pl.p, v0 = pl.v, r = next.call(this, dt);
    if (pl !== seen) { seen = pl; wasAir = pl.y > 0.05; gearK = -1; }
    if (pl.crash > 0) { wasAir = false; return r; }
    const air = pl.y > 0.05;
    if (wasAir && !air && pl.air !== undefined && v0 > 25) {
      const sink = Math.min(1, Math.max(0.25, Math.abs(Math.sin(p0) * v0) / 14 + (y0 > 0.4 ? 0.2 : 0)));
      game.shake = Math.max(game.shake, 0.12 + sink * 0.35); if (pl.belly) { wasAir = air; return r; }   // a belly landing has its own noise and sparks (src/features/jet-gear)
      const s = Math.sin(pl.h), c = Math.cos(pl.h);
      if (pl.acKind) for (let i = 0; i < 8; i++) { const side = i % 2 ? 1.6 : -1.6; F.PX.emit(pl.x + c * side - s * 1.5, 0.3, pl.z - s * side - c * 1.5, s * v0 * 0.15 + Math.random() - 0.5, 1 + Math.random(), c * v0 * 0.15 + Math.random() - 0.5, 1.1, 0.6, 3.2, 0.82, 0.82, 0.86, 0.4, 0.4, 1.2); }
      if (ready()) {
        const t = game.actx.currentTime + 0.01, out = bus(0.9);
        for (const d of [0, 0.07]) { const f = F.sfxNoise('bandpass', 1900, 3, t + d, 0.22, 0.2 * sink + 0.05, out, 0.004); f.frequency.setTargetAtTime(1100, t + d, 0.08); }
        F.sfxOsc('sine', 70, t, 0.3, 0.3 * sink, out, 0.004, 38);
      }
    }
    wasAir = air;
    // shaking: the air breaks away from the wings just above the stall speed, and in very hard turns
    const near = air && pl.v < 78 ? Math.min(1, (78 - pl.v) / 18) : 0, hard = air ? Math.max(0, (pl.gLoad || 1) - 6.5) / 3 : 0, k = Math.max(near * 0.16, Math.min(1, hard) * 0.1);
    if (k > 0.01) game.shake = Math.max(game.shake, k);
    return r;
  });

  onHook('frame', (realDt: number) => {
    coolT = Math.max(0, coolT - realDt); whirrT = Math.max(0, whirrT - realDt);
    const foot = !!game.onFoot;
    if (lastFoot && !foot && !game.inPlane && !game.inRocket && coolT <= 0 && ready() && game.player && game.player.spec && game.player.spec.size) { coolT = 3; startEngine(game.player.spec); }
    lastFoot = foot;
    // the wheels of an airliner folding away or coming down: an electric whirr, then a clunk when they lock (the fighter jet's are in src/features/jet-gear)
    const g = game.inPlane && (game.inPlane as any).acKind && (game.inPlane as any).mesh?.userData?.gearT;
    if (typeof g === 'number') {
      if (gearK >= 0 && Math.abs(g - gearK) > 0.001 && whirrT <= 0 && ready()) { whirrT = 0.45; const t = game.actx.currentTime + 0.01, out = bus(0.5); F.sfxOsc('sawtooth', 210, t, 0.5, 0.035, out, 0.06, 235); F.sfxNoise('bandpass', 520, 2, t, 0.5, 0.05, out, 0.06); }
      if (gearK > 0 && gearK < 1 && (g === 0 || g === 1) && ready()) { const t = game.actx.currentTime + 0.01, out = bus(0.8); F.sfxOsc('sine', 95, t, 0.16, 0.25, out, 0.003, 50); F.sfxNoise('lowpass', 900, 0.8, t, 0.07, 0.14, out); }
      gearK = g;
    }
  });
}
