// dev/test builds only: a manual frame pump. __pump(n, ms) runs n frames by hand, __resume() hands rAF back to the browser
{ const realRAF = window.requestAnimationFrame.bind(window); let cb = null, t = 0; window.__manual = false;
  window.requestAnimationFrame = f => { cb = f; if (!window.__manual) realRAF(n => { if (!window.__manual && cb === f){ cb = null; t = n; f(n); } }); return 1; };
  window.__pump = (n, ms) => { window.__manual = true; if (!t) t = performance.now(); for (let i = 0; i < n; i++){ const f = cb; cb = null; t += ms || 16.67; if (f) f(t); } }; window.__resume = () => { window.__manual = false; const f = cb; cb = null; if (f) window.requestAnimationFrame(f); }; }
