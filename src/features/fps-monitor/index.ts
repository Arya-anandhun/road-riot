// FPS monitor: a small stats box under the minimap, switched on in Settings ("FPS monitor: On/Off", remembered).
// It shows frames per second, frame time (average and worst), a live graph of the last frames (lag spikes stand out),
// the graphics level and automatic detail, the picture size, draw calls and triangles, and JS memory where the browser tells.
// Draw calls count every render of a frame (the scene plus the glow and final picture passes): renderer.info is reset by
// hand once per frame here instead of on every render() call, which would only keep the last (full-screen) pass.
import { L, $, game, onHook, store } from '@core';

/** boots after the art and sound (730) and before the game starts (740) */
export const slot = '736-fps-monitor';

const KEY = 'roadRiot.fpsMon';
const N = 120;   // frames in the graph

export function init(): void {
  const R = L as unknown as {
    renderer: { info: { autoReset: boolean; reset(): void; render: { calls: number; triangles: number } }; getPixelRatio(): number; domElement: HTMLCanvasElement };
    dyn: { detail: number; noShadow?: boolean };
    GFX_HIGH: boolean; GFX_ULTRA: boolean;
  };
  let on = store.get(KEY) === '1';

  // ---------- the box ----------
  const box = document.createElement('div'); box.id = 'fpsMon'; box.hidden = !on;
  box.innerHTML = '<div class="fmTop"><b id="fmFps">--</b><span>FPS</span><i id="fmMs"></i></div><canvas id="fmGraph" width="340" height="80"></canvas><div id="fmInfo"></div>';
  const css = document.createElement('style');
  css.textContent = `#fpsMon{margin-top:8px;width:170px;box-sizing:border-box;padding:6px 8px 7px;border-radius:12px;background:rgba(14,8,24,.72);border:1px solid var(--line);font:600 11px/1.35 ui-monospace,Menlo,monospace;color:#e9e2f5;pointer-events:none;backdrop-filter:blur(4px)}
#fpsMon .fmTop{display:flex;align-items:baseline;gap:4px}#fmFps{font-size:22px;line-height:1}#fpsMon .fmTop span{opacity:.7}#fmMs{margin-left:auto;font-style:normal;opacity:.85}
#fmGraph{display:block;width:100%;height:40px;margin:4px 0 3px}#fmInfo div{display:flex;justify-content:space-between;gap:6px}#fmInfo b{font-weight:600;color:#fff}
@media (max-width:640px){#fpsMon{width:110px;font-size:9px;padding:5px 6px}#fmFps{font-size:17px}#fmGraph{height:30px}}`;
  document.head.append(css);
  ($('tr') || document.body).append(box);
  const fpsEl = $('fmFps'), msEl = $('fmMs'), infoEl = $('fmInfo'), cv = $('fmGraph') as HTMLCanvasElement, g = cv.getContext('2d')!;

  // ---------- the Settings switch ----------
  const sec = $('setSec');
  if (sec){
    const row = document.createElement('div'); row.className = 'row'; row.style.cssText = 'justify-content:flex-start;gap:8px';
    const btn = document.createElement('button'); btn.className = 'btn'; btn.id = 'setFps'; btn.title = 'A small box under the minimap with FPS, frame time, a lag graph and graphics details';
    const lab = () => { btn.textContent = 'FPS monitor: ' + (on ? 'On' : 'Off'); };
    btn.onclick = () => { on = !on; store.set(KEY, on ? '1' : '0'); box.hidden = !on; R.renderer.info.autoReset = !on; reset(); lab(); };
    row.append(btn); sec.append(row); lab();
  }

  // ---------- measuring ----------
  const times = new Float32Array(N); let head = 0, filled = 0, last = 0, acc = 0, accN = 0, worst = 0, nextText = 0;
  let calls = 0, tris = 0;
  const reset = () => { head = filled = 0; last = 0; acc = accN = worst = 0; nextText = 0; };
  R.renderer.info.autoReset = !on;
  const col = (fps: number) => fps >= 55 ? '#7ef29a' : fps >= 30 ? '#ffd23a' : '#ff5c8a';
  const fmtN = (n: number) => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(1) + 'k' : String(n);

  onHook('frame', () => {
    if (!on) return;
    const now = performance.now();
    // this hook runs once per physics step (up to 4 in one frame): only the first step after a picture was drawn counts
    // as a frame. Take that picture's renders, then start counting the next one.
    const info = R.renderer.info; if (!info.render.calls) return;
    calls = info.render.calls; tris = info.render.triangles; info.reset();
    if (last){
      const ms = Math.min(250, now - last);
      times[head] = ms; head = (head + 1) % N; filled = Math.min(N, filled + 1);
      acc += ms; accN++; worst = Math.max(worst, ms);
      drawGraph();
    }
    last = now;
    if (now >= nextText && accN){
      const avg = acc / accN, fps = Math.round(1000 / avg);
      fpsEl.textContent = String(fps); fpsEl.style.color = col(fps);
      msEl.textContent = avg.toFixed(1) + ' ms';
      const c = R.renderer.domElement, pr = R.renderer.getPixelRatio();
      const lvl = R.GFX_ULTRA ? 'Ultra' : R.GFX_HIGH ? 'High' : 'Low';
      const mem = (performance as unknown as { memory?: { usedJSHeapSize: number } }).memory;
      const rows: [string, string][] = [
        ['Worst', Math.round(worst) + ' ms'],
        ['Limit', (game.fpsCap === 'auto' ? 'Auto' : String(game.fpsCap || 60)) + ' · ' + (game.fpsHz || 60) + ' Hz'],
        ['Graphics', lvl + (R.dyn.detail < 0.99 ? ' ' + Math.round(R.dyn.detail * 100) + '%' : '')],
        ['Picture', c.width + '×' + c.height],
        ['Scale', '×' + pr.toFixed(2).replace(/\.?0+$/, '') + (R.dyn.noShadow ? ' no shadow' : '')],
        ['Draws', String(calls)],
        ['Triangles', fmtN(tris)],
      ];
      if (mem) rows.push(['Memory', Math.round(mem.usedJSHeapSize / 1048576) + ' MB']);
      infoEl.innerHTML = rows.map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('');
      acc = accN = worst = 0; nextText = now + 500;
    }
  });

  // the graph: one bar per frame, green / gold / pink by speed, lines at 60 fps and 30 fps
  function drawGraph(){
    const W = cv.width, H = cv.height, top = 50;   // the top of the graph is 50 ms (20 fps)
    g.clearRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, 0, W, H);
    const bw = W / N;
    for (let i = 0; i < filled; i++){
      const ms = times[(head - filled + i + N) % N], h = Math.min(H, ms / top * H);
      g.fillStyle = col(1000 / ms); g.fillRect((N - filled + i) * bw, H - h, Math.ceil(bw), h);
    }
    g.fillStyle = 'rgba(255,255,255,.35)';
    g.fillRect(0, H - 16.7 / top * H, W, 1); g.fillRect(0, H - 33.3 / top * H, W, 1);
  }

  // keep the frame counter honest when the game pauses in the background
  document.addEventListener('visibilitychange', () => { last = 0; });
}
