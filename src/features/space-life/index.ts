// @ts-nocheck — space life: your own ship, missions, pirates, the walk-in station, aliens and secrets (see each file for how it works)
import { L as LG, game, provide, wrap } from '@core';
import { SX } from './shared';
import { modelKit } from './models';
import { initShips } from './ships';
import { initMissions } from './missions';
import { initStation } from './station';
import { initSecrets } from './secrets';

/** boots after the sea (705) and before the settings (710) */
export const slot = '706-space-life';
const CSS = `#sxHud{position:fixed;z-index:4;right:max(16px,env(safe-area-inset-right,0px));top:calc(64px + env(safe-area-inset-top,0px));width:200px;padding:10px 14px;border-radius:12px;background:rgba(6,18,34,.66);color:#fff;pointer-events:none;font-size:12px;letter-spacing:.06em}
#sxHud b{display:block;font-family:var(--display);font-size:24px;line-height:1;color:var(--cyan);margin-bottom:4px}#sxHud i{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.16);overflow:hidden;margin:3px 0 7px}#sxHud u{display:block;height:100%;background:#4ac8ff;transition:width .15s}#sxHud #sxHo{background:#ffc84a}#sxHud u.low{background:#ff4a5a}#sxHud p{margin:2px 0 0;font-size:14px;font-weight:600;letter-spacing:0;color:var(--gold)}#sxHud p:empty{display:none}#sxHud.rk span,#sxHud.rk i{display:none}
#sxCross{position:fixed;z-index:3;width:34px;height:34px;margin:-17px 0 0 -17px;pointer-events:none;border-radius:50%;border:2px solid rgba(120,240,255,.75);box-shadow:0 0 6px rgba(0,0,0,.5)}#sxCross:after{content:'';position:absolute;left:13px;top:13px;width:4px;height:4px;border-radius:50%;background:#8af4ff}
.sxFoe{position:fixed;z-index:3;width:30px;height:30px;margin:-15px 0 0 -15px;pointer-events:none;border:2px solid #ff4a5a;transform:rotate(45deg);box-shadow:0 0 6px rgba(0,0,0,.5)}#sxHud[hidden],#sxCross[hidden],.sxFoe[hidden]{display:none}
body.shipPov #br{visibility:hidden!important}html body.shipPov #bl{bottom:30vh;max-width:192px}body.shipPov:not(.touch) #prompt{bottom:calc(28vh + env(safe-area-inset-bottom,0px))}@media (orientation:landscape) and (max-height:520px){html body.touch.shipPov #prompt{bottom:calc(27vh + env(safe-area-inset-bottom,0px));font-size:10.5px;letter-spacing:0;padding:4px 12px}}
#sxKeys,body.space #blKeys,body.sxWalk #blKeys{display:none}body.space #sxKeys,body.sxWalk #sxKeys{display:block}body.touch #sxKeys{display:none!important}body.space #touch button[data-k=hand],body.space #touch button[data-a=use]{display:grid}@media (max-width:900px),(pointer:coarse){#sxHud{width:150px;padding:7px 10px;font-size:10px}#sxHud b{font-size:19px}#sxHud p{font-size:12px}}`;

export function init(): void {
  const { HDR, glowTex } = LG, st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  SX.kit = modelKit({ HDR, glowTex, game }); game.sx = SX; initShips(); initMissions(); initStation(); initSecrets();
  // two devices, one save: keep every ship, upgrade and secret from both
  wrap('mergeSaves', n => function(a, b){ const m = n.apply(this, arguments), x = (a && a.space) || {}, y = (b && b.space) || {}; if (x.own || y.own || x.found || y.found){ m.space = Object.assign({}, x, y, m.space); for (const k of ['own', 'found', 'col']) m.space[k] = Object.assign({}, x[k], y[k]); m.space.gold = x.gold || y.gold || 0; const up = {}; for (const u of [x.up || {}, y.up || {}]) for (const s in u){ up[s] = up[s] || {}; for (const q in u[s]) up[s][q] = Math.max(up[s][q] || 0, u[s][q]); } m.space.up = up; const best = Object.assign({}, x.best); for (const c in y.best || {}) best[c] = best[c] ? Math.min(best[c], y.best[c]) : y.best[c]; m.space.best = best; } return m; });
  provide({ SX });
}
declare module '../../core/legacy-api' { interface ModuleApi { SX: any } }
