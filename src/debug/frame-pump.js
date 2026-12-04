// dev/test builds only: a manual frame pump. __pump(n, ms) runs n frames by hand, __resume() hands rAF back to the browser
{ const realRAF = window.requestAnimationFrame.bind(window); let cb = null, t = 0; window.__manual = false;
  window.requestAnimationFrame = f => { cb = f; if (!window.__manual) realRAF(n => { if (!window.__manual && cb === f){ cb = null; t = n; f(n); } }); return 1; };
  // window.__fastPump (set by the tests on machines without a GPU): only the last pumped frame of each __pump call is drawn;
  // the others still run all the game logic but skip WebGL drawing, which is very slow on a CPU renderer
  // (three r128 creates render() inside the constructor, so each new renderer's render() is wrapped here)
  if (window.THREE && THREE.WebGLRenderer){ const Base = THREE.WebGLRenderer;
    const Wrapped = function(opts){ const r = new Base(opts), draw = r.render; r.render = function(){ if (window.__skipDraw) return; return draw.apply(this, arguments); }; return r; };
    Wrapped.prototype = Base.prototype; THREE.WebGLRenderer = Wrapped; }
  window.__pump = (n, ms) => { window.__manual = true; if (!t) t = performance.now(); for (let i = 0; i < n; i++){ const f = cb; cb = null; t += ms || 16.67; window.__skipDraw = !!window.__fastPump && i < n - 1; try { if (f) f(t); } finally { window.__skipDraw = false; } } }; window.__resume = () => { window.__manual = false; const f = cb; cb = null; if (f) window.requestAnimationFrame(f); }; }
