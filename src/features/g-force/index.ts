// High g: pull a fighter jet or a spaceship round too hard for too long and you black out like a real pilot. First a HIGH G
// warning, heavy breathing and a loud heart, then the colours go, the edges go dark, and at last you pass out for two seconds:
// nobody steers (game.faint > 0), the jet levels itself (src/world/islands-planes/flying.ts), then you wake up. Ease off in
// time and your sight comes back. The sums are in ./rules.ts. Airliners and cars can't pull that hard, so they are left out.
import { L, $, game, onHook, provide } from '@core';
import { START, fresh, sight, step } from './rules';

export const slot = '739-h-g-force';

declare module '../../core/legacy-api' { interface ModuleApi { /** high g: the pilot's body { g, dark, out } */ gForce: any } }

const CSS = `#gEyes{position:fixed;inset:0;z-index:5;pointer-events:none}#gEyes[hidden],#gWarn[hidden]{display:none}
#gWarn{position:fixed;z-index:8;pointer-events:none;left:50%;top:27vh;transform:translateX(-50%);padding:5px 18px 4px;border-radius:4px;background:rgba(20,2,2,.72);border:2px solid #ff4a30;color:#ff6a4c;font:italic 700 clamp(20px,3.6vh,32px)/1.05 var(--display);letter-spacing:.05em;text-align:center;white-space:nowrap}
#gWarn small{display:block;font:600 12px/1.3 var(--ui);letter-spacing:.06em;color:#fff}#gWarn.on{animation:gBlink .5s steps(2,jump-none) infinite}@keyframes gBlink{from{opacity:1}to{opacity:.45}}
#gWarn.out{border-color:transparent;background:none;color:#cfd6e6}@media (max-height:520px){#gWarn{top:24vh;padding:3px 12px 2px}}@media (prefers-reduced-motion:reduce){#gWarn.on{animation:none}}`;

export function init(): void {
  const F = L as any, B = fresh();
  document.head.appendChild(Object.assign(document.createElement('style'), { textContent: CSS }));
  const eyes = Object.assign(document.createElement('div'), { id: 'gEyes', hidden: true }), warn = Object.assign(document.createElement('div'), { id: 'gWarn', hidden: true });
  warn.innerHTML = '<b></b><small></small>'; warn.setAttribute('role', 'status'); document.body.append(eyes, warn);
  const big = warn.firstElementChild as HTMLElement, small = warn.lastElementChild as HTMLElement, set = (e: HTMLElement, t: string) => { if (e.textContent !== t) e.textContent = t; };
  provide({ gForce: B });

  // ---------- what you see ----------
  let shown = -1;
  function look(dark: number): void {
    const k = Math.round(dark * 200) / 200; if (k === shown) return; shown = k;
    const s = sight(k), pic = $('game'); eyes.hidden = s.edge <= 0 && s.black <= 0; pic.style.filter = s.grey > 0 ? `grayscale(${s.grey.toFixed(2)}) brightness(${(1 - s.grey * 0.25).toFixed(2)})` : '';
    if (eyes.hidden) return;
    const r = 78 - s.edge * 66, b = s.black.toFixed(3);   // the clear hole in the middle gets smaller and smaller
    eyes.style.background = `radial-gradient(ellipse farthest-side at 50% 50%,rgba(0,0,0,${b}) ${r.toFixed(1)}%,rgba(0,0,0,${Math.max(s.black, s.edge * 0.75).toFixed(3)}) ${(r + 32).toFixed(1)}%,rgba(0,0,0,${Math.max(s.black, s.edge).toFixed(3)}) ${(r + 62).toFixed(1)}%)`;
  }

  // ---------- what you hear: the world far away, your own heart and breath close by ----------
  let beatT = 0, breathT = 0, inhale = true, dull = 0;
  function ears(k: number): void {
    const A = game.AB; if (!A || !A.dull || Math.abs(k - dull) < 0.01 && (k > 0 || dull === 0)) return; dull = k;
    const t = game.actx.currentTime; A.dull.frequency.setTargetAtTime(k > 0 ? 9000 * Math.pow(0.035, k) : 24000, t, 0.12); A.ears.gain.setTargetAtTime(1 - 0.6 * k, t, 0.12);
  }
  function body(dt: number, k: number): void {
    if (k <= 0 || !game.actx || game.muted || !game.AB || !game.AB.near) { beatT = breathT = 0; return; }
    const t = game.actx.currentTime + 0.02, out = (v: number) => { const g = game.actx.createGain(); g.gain.value = v * (game.AB.out.gain.value / 0.95); g.connect(game.AB.near); setTimeout(() => g.disconnect(), 2500); return g; };
    if ((beatT -= dt) <= 0) { beatT = B.out > 0 ? 0.95 : 0.82 - 0.34 * k; const g = out(0.5 + 0.5 * k); F.sfxOsc('sine', 78, t, 0.16, 0.6, g, 0.008, 44); F.sfxOsc('sine', 66, t + 0.17, 0.2, 0.42, g, 0.008, 38); }
    if (B.out <= 0 && (breathT -= dt) <= 0) { breathT = inhale ? 0.5 : 1.1 - 0.4 * k; F.sfxNoise('bandpass', inhale ? 1500 : 850, 1.1, t, inhale ? 0.4 : 0.6, 0.1 + 0.1 * k, out(1), inhale ? 0.16 : 0.06); inhale = !inhale; }
  }

  function clear(): void { Object.assign(B, fresh()); game.faint = 0; }
  let seat: unknown = null;
  onHook('frame', (realDt: number) => {
    const ship = game.shipG; game.shipG = undefined;   // the ship says it anew every step
    if (game.state !== 'play') { clear(); look(0); ears(0); warn.hidden = true; return; }
    const pl = game.inPlane as any, jet = ship === undefined && pl && !pl.acKind && F.planes.includes(pl), g = jet && !(pl.crash > 0) ? pl.gLoad || 1 : ship, now = g === undefined ? null : jet ? pl : 'ship';
    if (now !== seat) { seat = now; clear(); }
    if (now && step(B, g as number, Math.min(0.1, realDt))) game.shake = Math.max(game.shake, 0.2);
    game.faint = B.out;
    look(B.dark); ears(B.dark > 0.1 ? Math.min(1, B.dark) : 0); body(realDt, B.dark > 0.08 ? Math.min(1, B.dark) : 0);
    const hot = !!now && B.g > START - 0.2; warn.hidden = !hot && B.out <= 0; warn.className = B.out > 0 ? 'out' : 'on';
    if (B.out > 0) { set(big, 'YOU PASSED OUT'); set(small, jet ? 'The jet is levelling itself…' : 'Waking up…'); } else if (hot) { set(big, `HIGH G · ${B.g.toFixed(1)}`); set(small, 'Ease off or you will black out'); }
  });
}
