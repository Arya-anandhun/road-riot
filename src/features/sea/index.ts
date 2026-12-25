// @ts-nocheck — the sea: boats, Pavalam Island, diving and treasure (see each file for how it works)
import { $, game, keys, provide, wrap, L as LG } from '@core';
import { SEA } from './shared';
import { initKit } from './kit';
import { initBoats } from './boats';
import { initTown } from './town';
import { initDive } from './dive';
import { initTreasure } from './treasure';

/** boots after the city sounds (700) and before the settings (710) */
export const slot = '705-sea';

const HTML = `<div id="seaHud" hidden></div><div id="seaInfo" hidden></div>
<div id="seaDet" hidden><b>METAL DETECTOR</b><i><u id="seaDetBar"></u></i></div>
<div id="seaNet" hidden><b>PULL THE NET</b><i><s id="seaNetZ"></s><u id="seaNetP"></u></i></div>
<div class="overlay" id="seaShop" hidden><div class="card acCard"><h2 id="seaDockName"></h2><div class="acList" id="seaList"></div><div id="seaCols"></div><p class="acNote" id="seaNote"></p>
<div class="row"><button class="btn primary" id="seaGo"></button><button class="btn" id="seaBuy"></button></div><div class="row"><button class="btn" id="seaRace">Boat race!</button><button class="btn" id="seaFerry"></button><button class="btn" id="seaBack">Back</button></div></div></div>
<div class="overlay" id="seaPanel" hidden><div class="card acCard"><h2 id="spTitle"></h2><p class="acNote" id="spSub"></p><div id="spPic"></div><p class="acNote" id="spNote"></p><div class="acList" id="spBtns"></div><div class="row"><button class="btn" id="spBack">Back</button></div></div></div>`;
const CSS = `#seaHud{position:fixed;z-index:4;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom,0px));text-align:center;font-size:12px;color:#dff6ff;background:rgba(6,24,40,.62);border:1px solid rgba(127,240,255,.25);border-radius:14px;padding:7px 14px;pointer-events:none;max-width:min(680px,calc(100vw - 420px))}
#seaHud b{display:block;color:var(--cyan);letter-spacing:.08em;font-size:12px}#seaHud kbd{font:600 11px/1 ui-monospace,Menlo,monospace;background:rgba(255,255,255,.14);border-radius:5px;padding:2px 5px}
#seaInfo{position:fixed;z-index:4;left:50%;transform:translateX(-50%);top:calc(92px + env(safe-area-inset-top,0px));font-weight:600;font-size:16px;color:#fff;background:rgba(6,24,40,.66);border-radius:12px;padding:6px 14px;pointer-events:none;white-space:nowrap}
#seaDet,#seaNet{position:fixed;z-index:4;left:50%;transform:translateX(-50%);bottom:150px;width:260px;text-align:center;pointer-events:none;background:rgba(6,24,40,.7);border-radius:12px;padding:8px 12px 10px;color:#fff}#seaDet b,#seaNet b{font-size:12px;letter-spacing:.08em}#seaDet i,#seaNet i{display:block;position:relative;height:12px;border-radius:6px;background:rgba(255,255,255,.18);margin-top:6px;overflow:hidden}#seaDet u{display:block;height:100%;width:0}
#seaNet s{position:absolute;top:0;bottom:0;width:20%;background:#4ad87a}#seaNet u{position:absolute;top:0;bottom:0;width:4px;margin-left:-2px;background:#fff}
#seaDet[hidden],#seaNet[hidden],#seaHud[hidden],#seaInfo[hidden],#seaShop[hidden],#seaPanel[hidden]{display:none}
#seaCols{display:flex;gap:10px;justify-content:center;margin:8px 0}.seaCol{width:30px;height:30px;border-radius:50%;border:2px solid rgba(255,255,255,.35);cursor:pointer}.seaCol.on{border-color:#fff;box-shadow:0 0 0 3px var(--cyan)}
#spPic canvas{display:block;width:100%;max-width:560px;margin:6px auto;filter:drop-shadow(0 6px 14px rgba(0,0,0,.45))}#seaPanel .acList .btn small{display:block;font-weight:400;opacity:.75;font-size:12px}
body.boating #bl{display:none}@media (max-width:900px),(pointer:coarse){#seaHud{display:none}#seaDet,#seaNet{bottom:190px}}`;

export function init(): void {
  const { resume } = LG;
  const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
  const box = document.createElement('div'); box.id = 'seaUi'; box.innerHTML = HTML; document.body.append(...box.childNodes);
  /** a small window: title, a line of text, maybe a picture, and buttons [text, action, main?, small text] */
  const close = () => { $('seaPanel').hidden = true; resume(); };
  SEA.panel = ({ title, sub, note, canvas, buttons }) => {
    game.state = 'result'; $('touch').hidden = true; for (const k in keys) keys[k] = false; $('spTitle').textContent = title; $('spSub').textContent = sub || ''; $('spSub').hidden = !sub; $('spNote').textContent = note || ''; $('spPic').textContent = ''; if (canvas) $('spPic').append(canvas); const l = $('spBtns'); l.textContent = '';
    for (const [t, go, main, small] of buttons || []){ const b = document.createElement('button'); b.className = 'btn' + (main ? ' primary' : ''); b.textContent = t; if (small){ const s = document.createElement('small'); s.textContent = small; b.append(s); } b.onclick = () => { close(); go(); }; l.append(b); } $('seaPanel').hidden = false; setTimeout(() => (l.firstChild || $('spBack')).focus(), 30); };
  $('spBack').onclick = close;
  addEventListener('keydown', e => { if (e.code !== 'Escape') return; for (const id of ['seaPanel', 'seaShop']) if (!$(id).hidden){ $(id).hidden = true; resume(); e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  // two devices, one save: keep every boat you bought and everything you found
  wrap('mergeSaves', n => function(a, b){ const m = n.apply(this, arguments), x = (a && a.sea) || {}, y = (b && b.sea) || {}; if ((a && a.sea) || (b && b.sea)){ m.sea = Object.assign({}, m.sea || {}); for (const k of ['own', 'finds', 'wr']) m.sea[k] = Object.assign({}, x[k], y[k]); m.sea.hunt = Math.max(x.hunt || 0, y.hunt || 0); } return m; });
  initKit(); initBoats(); initTown(); initDive(); initTreasure();
  provide({ SEA });
}
declare module '../../core/legacy-api' { interface ModuleApi { SEA: any; afShoreD: (x: number, z: number) => number } }
