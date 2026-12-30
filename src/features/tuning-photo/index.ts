// @ts-nocheck — converted from src/legacy/310-E-tuning-paint-photo.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, ST, api, clamp, define, fmtR, game, gameEvent, onHook, wrap } from '@core';

/** boots exactly where src/legacy/310-E-tuning-paint-photo.js used to run (src/modules/index.ts) */
export const slot = '310-E-tuning-paint-photo';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly specOf: any;
    readonly carPI: any;
    readonly clsBadge: any;
    tuneStats: any;
    readonly FINISH: any;
    readonly paintOf: any;
    readonly paintFor: any;
    applyFinish: any;
    dressCar: any;
    readonly carColor: any;
    readonly eGar: any;
    decorateGarage: any;
    readonly statRow: any;
    readonly PHO: any;
  }
}

export function init(): void {
  const { renderer, scene, camera, post, inHillBox, hillH, cached, CARS, COLORS, persist, statsFor, focus, cine,
    isTouch, initAudio, blip, banner, addCash, setPrompt, openMenu, resume, playerLevel } = L;
  define({ tuneStats: tuneStatsBase, dressCar: dressCarBase, renderETab: renderETabBase });   // wrappable: wrap('tuneStats', next => …)
  provide({ get specOf(){ return specOf; }, get carPI(){ return carPI; }, get clsBadge(){ return clsBadge; },
    tuneStats, get FINISH(){ return FINISH; }, get paintOf(){ return paintOf; }, get paintFor(){ return paintFor; },
    applyFinish, dressCar, get carColor(){ return carColor; }, get eGar(){ return eGar; }, decorateGarage,
    get statRow(){ return statRow; }, get PHO(){ return PHO; } });
  // ---
  /*@@JS_E@@*/
  /* ================= group E: car classes, tuning, paint & stickers, photo mode, wheelspins ================= */
  const specOf = id => CARS.find(c => c.id === id) || CARS[0];
  const carPI = (id, owned) => L.perfIndex(statsFor({ spec: specOf(id), owned: owned === undefined ? game.save.owned.includes(id) : owned }));
  const clsBadge = (pi, big) => { const c = L.classOf(pi); return `<span class="eCls${big ? ' big' : ''}" style="--c:${c[2]}" title="Class ${c[0]} · performance ${pi}"><b>${c[0]}</b>${pi}</span>`; };

  // ---------- tuning: saved per car in save.tune[carId], each knob -1..1 (0 = factory) ----------
  const TUNES = [
    { k: 'gear', name: 'Gears', lo: 'Quick start', hi: 'Top speed' },
    { k: 'tyre', name: 'Tyre air', lo: 'Soft: more grip', hi: 'Hard: faster, drifty' },
    { k: 'susp', name: 'Springs', lo: 'Soft: leans, good off-road', hi: 'Stiff: flat, grips roads' },
    { k: 'brake', name: 'Brakes', lo: 'Front: steady', hi: 'Rear: swings round' },
    { k: 'aero', name: 'Wing', lo: 'Low: faster', hi: 'High: grips corners', wing: true },
  ];
  const hasWing = s => !!(s.spoiler || s.gtWing || s.duck);
  // statsFor() passes every owned car's numbers through here, so tuning changes what the physics really uses
  function tuneStats(...a){ return api.tuneStats.apply(this, a); }   // wrappable: wrap('tuneStats', next => …)
  function tuneStatsBase(o, s){
    o.dfK = 1; o.rollK = 1; o.susp = 0; o.bias = 0; o.handK = 0;
    const T = game.save.tune && game.save.tune[s.id]; if (!T) return o;
    const v = k => clamp(+T[k] || 0, -1, 1), g = v('gear'), p = v('tyre'), su = v('susp'), a = hasWing(s) ? v('aero') : 0;
    o.max *= (1 + g * 0.06) * (1 + p * 0.03) * (1 - a * 0.035);
    o.accel *= 1 - g * 0.14;
    o.grip -= p * 0.7;
    o.rollK = 1 - p * 0.35; o.susp = su; o.bias = v('brake'); o.dfK = 1 + a * 0.9;
    o.handK = su * 0.25 + a * 0.45;
    return o;
  }

  // ---------- paint & stickers: saved per car in save.paint[carId] = { col, fin, st: [stickers] } ----------
  const STK = {
    num: { name: 'Number' }, stripes: { name: 'Stripes', long: 1 }, flames: { name: 'Flames', long: 1, dir: 1 }, stars: { name: 'Stars' },
    bolt: { name: 'Lightning', long: 1, dir: 1 }, checks: { name: 'Checkers', long: 1 }, shield: { name: 'Riot shield' },
    crown: { name: 'Crown', prize: 1 }, storm: { name: 'Storm cloud', prize: 1 }, rocket: { name: 'Rocket', prize: 1 }, wings: { name: 'Heart wings', prize: 1 }, paw: { name: 'Tiger paw', prize: 1 },
  };
  const SPOTS = [['hood', 'Bonnet'], ['left', 'Left side'], ['right', 'Right side'], ['sides', 'Both sides'], ['roof', 'Roof']];
  const FINISH = {
    shiny: { name: 'Shiny' }, matte: { name: 'Matte', m: 0, r: 0.85, cc: 0 },
    chrome: { name: 'Mirror Chrome', col: 0xdfe6ee, m: 1, r: 0.05, cc: 1, prize: 1 }, pearl: { name: 'Ice Pearl', col: 0xeef6ff, m: 0.25, r: 0.16, cc: 1, em: 0.06, prize: 1 },
    candy: { name: 'Candy Red', col: 0xd0102a, m: 0.9, r: 0.12, cc: 1, prize: 1 }, glow: { name: 'Neon Glow', col: 0x9dff3a, m: 0.2, r: 0.3, cc: 1, em: 0.45, prize: 1 },
    galaxy: { name: 'Galaxy Purple', col: 0x4a1a8a, m: 0.85, r: 0.22, cc: 1, em: 0.07, prize: 1 }, gold: { name: 'Gold Rush', col: 0xd4a640, m: 1, r: 0.2, cc: 0.6, prize: 1 },
  };
  const won = () => game.save.won || (game.save.won = { fin: [], stk: [] });
  const stkOpen = t => !STK[t].prize || won().stk.includes(t);
  const finOpen = f => !FINISH[f].prize || won().fin.includes(f);
  const paintOf = id => game.save.paint && game.save.paint[id];
  const paintFor = id => { if (!game.save.paint) game.save.paint = {}; return game.save.paint[id] || (game.save.paint[id] = { col: null, fin: null, st: [] }); };
  const hexS = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
  const lumOf = n => (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
  function applyFinish(M, fin){
    if (!M) return; const b = M.userData.eBase || (M.userData.eBase = { m: M.metalness, r: M.roughness, cc: M.clearcoat, em: M.emissive ? M.emissive.getHex() : 0 });
    const F = FINISH[fin] || FINISH.shiny;
    M.metalness = F.m !== undefined ? F.m : b.m; M.roughness = F.r !== undefined ? F.r : b.r;
    if (b.cc !== undefined) M.clearcoat = F.cc !== undefined ? F.cc : b.cc;
    if (M.emissive) M.emissive.copy(F.em ? M.color : new THREE.Color(b.em)).multiplyScalar(F.em || 1);
  }
  // sticker pictures, drawn here on canvases (all invented)
  const stkCvs = {};
  function stkCanvas(t, col, n){
    const key = t + '|' + col + '|' + (t === 'num' ? n : ''); if (stkCvs[key]) return stkCvs[key];
    const long = STK[t].long, c = document.createElement('canvas'); c.width = long ? 512 : 256; c.height = long ? 160 : 256;
    const g = c.getContext('2d'), W = c.width, H = c.height, hx = hexS(col), lt = lumOf(col) > 0.62, edge = lt ? 'rgba(26,16,36,.9)' : 'rgba(255,255,255,.95)';
    const poly = (pts, fill, stroke, lw) => { g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); if (stroke){ g.lineWidth = lw || 6; g.strokeStyle = stroke; g.stroke(); } };
    const star = (x, y, r, fill, stroke) => { const p = []; for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); } poly(p, fill, stroke, r * 0.09); };
    const text = (s, x, y, size, fill, stroke) => { g.font = `700 ${size}px "Teko","Chakra Petch",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (stroke){ g.lineWidth = size * 0.1; g.strokeStyle = stroke; g.strokeText(s, x, y); } g.fillStyle = fill; g.fillText(s, x, y); };
    g.lineJoin = 'round'; g.lineCap = 'round';
    if (t === 'num'){ g.beginPath(); g.arc(128, 128, 110, 0, 7); g.fillStyle = lt ? '#1a1024' : '#fff3f8'; g.fill(); g.lineWidth = 16; g.strokeStyle = hx; g.stroke(); text(String(n), 128, 140, 170, hx); }
    else if (t === 'stripes'){ g.fillStyle = hx; g.fillRect(0, 22, W, 44); g.fillRect(0, 94, W, 44); g.fillStyle = edge; g.fillRect(0, 74, W, 5); g.fillRect(0, 81, W, 5); }
    else if (t === 'flames'){
      for (const [k0, sc, fill] of [[0, 1, hx], [1, 0.7, lt ? '#ff7a1a' : '#ffd166']]) for (let k = 0; k < 5; k++){
        const y = 30 + k * 25, len = (470 - Math.abs(k - 2) * 70 + (k % 2) * 30) * sc, th = (13 - Math.abs(k - 2) * 2.5) * sc, wv = 12 + k * 3;
        g.beginPath(); g.moveTo(0, y - th); g.bezierCurveTo(len * 0.3, y - th - wv, len * 0.6, y - th + wv, len, y - wv * 0.7);
        g.bezierCurveTo(len * 0.62, y + th * 0.2 + wv * 0.6, len * 0.3, y + th - wv * 0.4, 0, y + th); g.closePath(); g.fillStyle = fill; g.fill();
        if (!k0){ g.lineWidth = 3; g.strokeStyle = 'rgba(20,10,20,.6)'; g.stroke(); }
      }
    }
    else if (t === 'stars'){ star(118, 130, 100, hx, edge); star(212, 52, 34, hx, edge); star(214, 206, 26, hx, edge); star(36, 40, 22, hx, edge); }
    else if (t === 'bolt') poly([[6, 84], [170, 26], [160, 70], [320, 20], [300, 72], [506, 40], [296, 128], [318, 92], [150, 140], [168, 98]], hx, edge, 7);
    else if (t === 'checks'){ const s = 32; for (let r = 0; r < 3; r++) for (let x = 0; x < W / s; x++){ g.fillStyle = (x + r) % 2 ? hx : (lt ? '#1a1024' : '#ffffff'); g.fillRect(x * s, 32 + r * s, s, s); } }
    else if (t === 'shield'){ poly([[128, 14], [228, 50], [218, 150], [128, 242], [38, 150], [28, 50]], hx, edge, 10); text('RR', 128, 132, 130, lt ? '#1a1024' : '#ffffff'); }
    else if (t === 'crown'){ poly([[30, 170], [42, 62], [92, 116], [128, 40], [164, 116], [214, 62], [226, 170]], hx, edge, 8); for (const x of [42, 128, 214]){ g.beginPath(); g.arc(x, x === 128 ? 36 : 58, 12, 0, 7); g.fillStyle = edge; g.fill(); } text('KINGS', 128, 214, 72, hx, edge); }
    else if (t === 'storm'){ g.fillStyle = hx; for (const [x, y, r] of [[80, 110, 50], [130, 84, 62], [184, 112, 46], [128, 128, 50]]){ g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } g.fillRect(40, 110, 186, 50); poly([[136, 150], [96, 214], [126, 210], [108, 250], [168, 182], [136, 186], [158, 150]], '#ffd166', '#1a1024', 5); }
    else if (t === 'rocket'){ poly([[128, 14], [168, 70], [168, 170], [88, 170], [88, 70]], hx, edge, 7); poly([[88, 120], [50, 190], [88, 170]], edge); poly([[168, 120], [206, 190], [168, 170]], edge); g.beginPath(); g.arc(128, 92, 20, 0, 7); g.fillStyle = '#5ef2ff'; g.fill(); poly([[100, 176], [156, 176], [128, 246]], '#ff7a1a'); poly([[114, 176], [142, 176], [128, 216]], '#ffd166'); }
    else if (t === 'wings'){ for (const s of [-1, 1]) for (let k = 0; k < 3; k++){ g.beginPath(); g.ellipse(128 + s * (78 + k * 18), 98 + k * 22, 52 - k * 10, 14, s * (0.35 + k * 0.15), 0, 7); g.fillStyle = edge; g.fill(); }
      g.beginPath(); g.moveTo(128, 196); g.bezierCurveTo(40, 140, 70, 52, 128, 96); g.bezierCurveTo(186, 52, 216, 140, 128, 196); g.fillStyle = hx; g.fill(); g.lineWidth = 7; g.strokeStyle = edge; g.stroke(); }
    else if (t === 'paw'){ g.fillStyle = hx; g.strokeStyle = edge; g.lineWidth = 7; g.beginPath(); g.ellipse(128, 162, 62, 52, 0, 0, 7); g.fill(); g.stroke(); for (const [x, y, a] of [[56, 92, -0.4], [102, 56, -0.1], [154, 56, 0.1], [200, 92, 0.4]]){ g.beginPath(); g.ellipse(x, y, 24, 32, a, 0, 7); g.fill(); g.stroke(); } }
    return (stkCvs[key] = c);
  }
  const stkThumbs = {};
  const stkThumb = (t, col, n) => { const k = t + col + n; if (stkThumbs[k]) return stkThumbs[k]; const s = stkCanvas(t, col, n), c = document.createElement('canvas'); c.width = 96; c.height = 64; const g = c.getContext('2d'), k2 = Math.min(92 / s.width, 60 / s.height); g.drawImage(s, 48 - s.width * k2 / 2, 32 - s.height * k2 / 2, s.width * k2, s.height * k2); return (stkThumbs[k] = c.toDataURL()); };
  const stkMat = (t, col, n) => cached('eStk|' + t + '|' + col + '|' + (t === 'num' ? n : ''), () => { const tx = new THREE.CanvasTexture(stkCanvas(t, col, n)); tx.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: tx, transparent: true, roughness: 0.32, metalness: 0.15, envMap: game.envMap, envMapIntensity: 0.6, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); });
  // lays every sticker onto the painted body: a grid whose points are dropped onto the real surface (so it bends with the car)
  function dressCar(...a){ return api.dressCar.apply(this, a); }   // wrappable: wrap('dressCar', next => …)
  function dressCarBase(g, id){
    if (!g || !g.userData) return;
    const ud = g.userData, P = paintOf(id), M = ud.bodyMat;
    if (M){ if (P && P.col != null) M.color.setHex(P.col); applyFinish(M, P && P.fin); }
    if (ud.eStk) for (const m of ud.eStk){ if (m.parent) m.parent.remove(m); m.geometry.dispose(); }
    ud.eStk = [];
    if (!P || !P.st || !P.st.length || !M) return;
    const bg = ud.bodyG || g, targets = []; bg.traverse(o => { if (o.isMesh && o.material === M) targets.push(o); }); if (!targets.length) return;
    g.updateMatrixWorld(true);
    const Mw = bg.matrixWorld, inv = Mw.clone().invert(), box = new THREE.Box3(), tb = new THREE.Box3(), rel = new THREE.Matrix4();
    for (const t of targets){ if (!t.geometry.boundingBox) t.geometry.computeBoundingBox(); tb.copy(t.geometry.boundingBox).applyMatrix4(rel.multiplyMatrices(inv, t.matrixWorld)); box.union(tb); }
    const d = ud.dims, len = box.max.z - box.min.z, wid = box.max.x - box.min.x, rc = new THREE.Raycaster(), o = new THREE.Vector3(), dv = new THREE.Vector3(), q = new THREE.Vector3();
    const sideY = d ? (box.min.y + d.t) / 2 + 0.04 : box.min.y + (box.max.y - box.min.y) * 0.4;
    const hoodZ = d ? (d.zf + 0.62 + box.max.z - 0.15) / 2 : box.max.z - len * 0.22, roofZ = d ? d.cz : box.min.z + len * 0.45;
    const hoodL = d ? Math.max(0.5, box.max.z - 0.15 - d.zf - 0.62) : len * 0.3;
    const one = (s, spot) => {
      const S = STK[s.t]; if (!S) return;
      const top = spot === 'hood' || spot === 'roof', sz = clamp(+s.s || 1, 0.3, 1.8), mv = clamp(+s.o || 0, -1, 1);
      let ax, U, V, c, w, h;
      if (top){
        ax = new THREE.Vector3(0, -1, 0); const base = spot === 'hood' ? Math.min(wid * 0.55, hoodL * 0.85) : Math.min(wid * 0.45, d ? d.cl * 0.55 : 0.8);
        if (S.long){ U = new THREE.Vector3(0, 0, -1); V = new THREE.Vector3(-1, 0, 0); w = (spot === 'hood' ? hoodL * 1.05 : base * 2) * sz; h = w * 160 / 512; }
        else { U = new THREE.Vector3(-1, 0, 0); V = new THREE.Vector3(0, 0, 1); w = h = base * sz; }
        c = new THREE.Vector3(0, box.max.y + 1, (spot === 'hood' ? hoodZ : roofZ) + mv * (spot === 'hood' ? hoodL * 0.3 : 0.4));
      } else {
        const sx = spot === 'left' ? 1 : -1; ax = new THREE.Vector3(-sx, 0, 0); V = new THREE.Vector3(0, 1, 0);
        U = new THREE.Vector3(0, 0, sx > 0 || S.dir ? -1 : 1);
        if (S.long){ w = len * 0.62 * sz; h = w * 160 / 512; } else { w = h = Math.min(0.75, (d ? d.t - box.min.y : 0.6) * 1.1) * sz; }
        c = new THREE.Vector3(sx * (box.max.x + 1), sideY, (box.min.z + box.max.z) / 2 - 0.1 + mv * len * 0.3);
      }
      const NX = S.long ? 16 : 10, NY = S.long ? 5 : 10, pg = new THREE.PlaneGeometry(1, 1, NX, NY), pp = pg.attributes.position, ok = [], dep = [];
      for (let i = 0; i < pp.count; i++){
        const u = pp.getX(i), v = pp.getY(i);
        q.copy(c).addScaledVector(U, u * w).addScaledVector(V, v * h);
        rc.set(o.copy(q).applyMatrix4(Mw), dv.copy(ax).transformDirection(Mw)); rc.far = 4;
        const hit = rc.intersectObjects(targets, false)[0];
        if (hit){ const lp = hit.point.clone().applyMatrix4(inv).addScaledVector(ax, -0.008); pp.setXYZ(i, lp.x, lp.y, lp.z); ok.push(true); dep.push(hit.distance); }
        else { ok.push(false); dep.push(0); }
      }
      // drop the bits that fall off the edge of the panel (or onto something far behind it)
      const ds = dep.filter((x, i) => ok[i]).sort((a, b) => a - b); if (ds.length < 4) { pg.dispose(); return; }
      const med = ds[ds.length >> 1]; for (let i = 0; i < ok.length; i++) if (ok[i] && Math.abs(dep[i] - med) > 0.35) ok[i] = false;
      const idx = pg.index.array, keepI = [];
      for (let i = 0; i < idx.length; i += 3) if (ok[idx[i]] && ok[idx[i + 1]] && ok[idx[i + 2]]) keepI.push(idx[i], idx[i + 1], idx[i + 2]);
      if (!keepI.length){ pg.dispose(); return; }
      pg.setIndex(keepI); pg.computeVertexNormals(); pg.computeBoundingSphere();
      const m = new THREE.Mesh(pg, stkMat(s.t, s.c >>> 0, s.n | 0)); m.userData.eStk = true; m.renderOrder = 2; bg.add(m); ud.eStk.push(m);
    };
    for (const s of P.st.slice(0, 8)){ if (s.at === 'sides'){ one(s, 'left'); one(s, 'right'); } else one(s, s.at || 'hood'); }
  }
  const carColor = id => { const P = paintOf(id); return P && P.col != null ? P.col : COLORS[game.save.color]; };
  // the showroom car and your own car get their paint and stickers whenever they are built
  {
    wrap('equipCurrent', _eq => function(...a){ _eq(...a); if (game.player && game.player.owned) dressCar(game.player.mesh, game.player.spec.id); });
    wrap('rebuildShowCar', _rs => function(){ _rs(); const id = game.showId || game.save.current; if (game.save.owned.includes(id)) dressCar(game.showCar, id);
      const n = $('gShowName'); n.insertAdjacentHTML('beforeend', ' ' + clsBadge(carPI(id), true)); renderETab(); });
  }
  function redress(id){ if (game.showCar && (game.showId || game.save.current) === id) dressCar(game.showCar, id); if (game.mode && game.player && game.player.owned && !game.onFoot && game.player.spec.id === id) dressCar(game.player.mesh, id); }

  // ---------- garage: class badges, Tune and Paint & stickers tabs ----------
  const eGar = document.createElement('div'); eGar.id = 'eGar';
  eGar.innerHTML = '<div class="eTabs"><button class="btn" data-etab="tune">Tune</button><button class="btn" data-etab="paint">Paint &amp; stickers</button></div><div id="eTabBox" hidden></div>';
  document.querySelector('#garage .stage').after(eGar);
  game.eTab = null;
  function decorateGarage(){
    document.querySelectorAll('#gCars .carCard').forEach(card => { if (!card.querySelector('.eCls')) card.querySelector('b').insertAdjacentHTML('beforebegin', clsBadge(carPI(card.dataset.id))); });
    eGar.querySelectorAll('[data-etab]').forEach(b => b.classList.toggle('primary', b.dataset.etab === game.eTab));
  }
  wrap('renderGarage', _rg => function(){ _rg(); decorateGarage(); });
  const statRow = (name, v, base, max, unit) => { const a = unit(v), d = Math.round((a - unit(base)) * 10) / 10;
    return `<div class="stat">${name}<span class="track"><i style="width:${clamp(v / max * 100, 0, 100)}%"></i><u style="left:${clamp(base / max * 100, 0, 100)}%"></u></span><em>${a}${d ? `<small class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '+' : ''}${d}</small>` : ''}</em></div>`; };
  function tunePreview(id){
    const spec = specOf(id), now = statsFor({ spec, owned: true }), T = game.save.tune && game.save.tune[id]; if (game.save.tune) delete game.save.tune[id];
    const base = statsFor({ spec, owned: true }); if (T) game.save.tune[id] = T;
    const hand = st => ((st.grip + (st.handK || 0)) / 11 + st.turn / 2.7) / 2 * 10;
    return `<div class="ePrev"><div>${clsBadge(L.perfIndex(now), true)}<small>was ${L.perfIndex(base)}</small></div><div class="eBars">
    ${statRow('Top speed', now.max, base.max, 110, v => Math.round(v * 3.6))}${statRow('Acceleration', now.accel, base.accel, 46, v => Math.round(v / 4.6 * 10) / 10)}${statRow('Handling', hand(now), hand(base), 12, v => Math.round(v * 10) / 10)}</div></div>`;
  }
  function renderETab(...a){ return api.renderETab.apply(this, a); }   // wrappable: wrap('renderETab', next => …)
  function renderETabBase(){
    const box = $('eTabBox'); if (!box) return; box.hidden = !game.eTab; decorateGarage(); if (!game.eTab) return;
    const id = game.showId || game.save.current, spec = specOf(id), owned = game.save.owned.includes(id);
    if (!owned){ box.innerHTML = `<p class="eNote">Buy the ${spec.name} to ${game.eTab === 'tune' ? 'tune' : 'paint'} it.</p>`; return; }
    if (game.eTab === 'tune'){
      const T = (game.save.tune && game.save.tune[id]) || {};
      box.innerHTML = `<div class="eHead">Tune the ${spec.name}<button class="btn" data-ereset>Reset</button></div><div id="eTunePrev">${tunePreview(id)}</div>` +
        TUNES.filter(t => !t.wing || hasWing(spec)).map(t => `<label class="eSl"><b>${t.name}</b><span>${t.lo}</span><input type="range" min="-5" max="5" step="1" value="${Math.round((T[t.k] || 0) * 5)}" data-etune="${t.k}"><span>${t.hi}</span></label>`).join('') +
        '<p class="eNote">Changes work straight away, in Free Roam and races.</p>';
    } else {
      const P = paintFor(id), col = P.col != null ? P.col : COLORS[game.save.color];
      const fins = Object.keys(FINISH).map(f => finOpen(f) ? `<button class="eChip${(P.fin || 'shiny') === f ? ' on' : ''}" data-efin="${f}">${FINISH[f].name}</button>` : '').join('');
      const locked = Object.keys(FINISH).filter(f => !finOpen(f)).length;
      const add = Object.keys(STK).map(t => `<button class="eStkB${stkOpen(t) ? '' : ' lock'}" data-eadd="${t}" title="${stkOpen(t) ? 'Add ' + STK[t].name : 'Win it on the Wheelspin'}" ${stkOpen(t) ? '' : 'disabled'}><img src="${stkThumb(t, t === 'num' ? 0xff4fa3 : 0xfff3f8, 7)}" alt=""><span>${stkOpen(t) ? STK[t].name : '🔒 ' + STK[t].name}</span></button>`).join('');
      const list = P.st.map((s, i) => `<div class="eStkRow"><img src="${stkThumb(s.t, s.c, s.n | 0)}" alt="">
      <select data-eat="${i}">${SPOTS.map(([k, n]) => `<option value="${k}"${s.at === k ? ' selected' : ''}>${n}</option>`).join('')}</select>
      <input type="color" value="${hexS(s.c)}" data-ecol="${i}" aria-label="Sticker colour">
      ${s.t === 'num' ? `<input type="number" min="0" max="99" value="${s.n | 0}" data-enum="${i}" aria-label="Number">` : ''}
      <label>Size<input type="range" min="0.4" max="1.6" step="0.05" value="${s.s}" data-esz="${i}"></label>
      <label>Move<input type="range" min="-1" max="1" step="0.05" value="${s.o}" data-emv="${i}"></label>
      <button class="btn" data-edel="${i}" aria-label="Remove sticker">✕</button></div>`).join('');
      box.innerHTML = `<div class="eHead">Paint the ${spec.name}</div>
      <div class="eRow"><span class="eLab">Any colour</span><input type="color" id="eCol" value="${hexS(col)}"><span class="eLab">Finish</span>${fins}${locked ? `<small class="eNote">${locked} more on the Wheelspin</small>` : ''}</div>
      <div class="eLab">Stickers ${P.st.length} / 6 · tap one to add it</div><div class="eStkGrid">${add}</div><div class="eStkList">${list}</div>`;
    }
  }
  eGar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    const id = game.showId || game.save.current;
    if (b.dataset.etab){ game.eTab = game.eTab === b.dataset.etab ? null : b.dataset.etab; renderETab(); return; }
    if (b.dataset.ereset !== undefined){ if (game.save.tune) delete game.save.tune[id]; persist(); renderETab(); blip(500, .1, 'triangle'); return; }
    if (b.dataset.efin){ const P = paintFor(id), F = FINISH[b.dataset.efin]; P.fin = b.dataset.efin === 'shiny' ? null : b.dataset.efin; if (F.col !== undefined) P.col = F.col; persist(); redress(id); renderETab(); return; }
    if (b.dataset.eadd){ const P = paintFor(id), t = b.dataset.eadd; if (P.st.length >= 6){ banner('', 'Six stickers is the most'); return; }
      const cur = carColor(id), c = t === 'num' ? (lumOf(cur) > 0.6 ? 0x26203a : 0xfff3f8) : (lumOf(cur) > 0.55 ? 0x26203a : 0xfff3f8);
      P.st.push({ t, c, s: 1, o: 0, n: 7, at: STK[t].long ? 'sides' : P.st.some(s => s.at === 'hood') ? 'roof' : 'hood' }); persist(); redress(id); renderETab(); blip(900, .08, 'triangle'); return; }
    if (b.dataset.edel){ const P = paintFor(id); P.st.splice(+b.dataset.edel, 1); persist(); redress(id); renderETab(); }
  });
  eGar.addEventListener('input', e => {
    const el = e.target, id = game.showId || game.save.current;
    if (el.dataset.etune){ if (!game.save.tune) game.save.tune = {}; const T = game.save.tune[id] || (game.save.tune[id] = {}); T[el.dataset.etune] = +el.value / 5; if (TUNES.every(t => !T[t.k])) delete game.save.tune[id]; $('eTunePrev').innerHTML = tunePreview(id); decorateGarage(); }
    if (el.id === 'eCol'){ const c = parseInt(el.value.slice(1), 16); if (game.showCar && game.showCar.userData.bodyMat) game.showCar.userData.bodyMat.color.setHex(c); }
  });
  eGar.addEventListener('change', e => {
    const el = e.target, id = game.showId || game.save.current, P = paintFor(id);
    if (el.dataset.etune){ persist(); document.querySelectorAll('#gCars .eCls').forEach(x => x.remove()); decorateGarage(); const n = $('gShowName').querySelector('.eCls'); if (n) n.outerHTML = clsBadge(carPI(id), true); return; }
    if (el.id === 'eCol'){ P.col = parseInt(el.value.slice(1), 16); persist(); redress(id); return; }
    const i = +(el.dataset.eat || el.dataset.ecol || el.dataset.enum || el.dataset.esz || el.dataset.emv), s = P.st[i]; if (!s) return;
    if (el.dataset.eat) s.at = el.value; else if (el.dataset.ecol) s.c = parseInt(el.value.slice(1), 16); else if (el.dataset.enum) s.n = clamp(Math.round(+el.value || 0), 0, 99);
    else if (el.dataset.esz) s.s = +el.value; else if (el.dataset.emv) s.o = +el.value;
    persist(); redress(id); if (el.dataset.ecol || el.dataset.enum) renderETab();
  });
  // the ready-made paint swatches clear this car's own colour, so the swatch shows
  $('swatches').addEventListener('click', e => { if (!e.target.closest('.sw')) return; const id = game.showId || game.save.current, P = paintOf(id); if (P && P.col != null){ P.col = null; persist(); }
    if (game.player && game.player.owned && game.player.spec.id !== id) game.player.mesh.userData.bodyMat.color.setHex(carColor(game.player.spec.id)); if (game.eTab === 'paint') renderETab(); });

  // ---------- race picker and races show your class ----------
  wrap('openRacePick', _orp => function(){ _orp(); let el = $('eRpCls'); if (!el){ el = document.createElement('div'); el.id = 'eRpCls'; $('rpDiff').before(el); }
    const spec = specOf(game.save.current); el.innerHTML = `Your car: <b>${spec.name}</b> ${clsBadge(carPI(game.save.current), true)}`; });
  onHook('start', m => { if (m === 'race' && game.player && game.player.owned){ const c = L.classOf(carPI(game.player.spec.id)); $('modeLabel').textContent += ' · Class ' + c[0]; } });

  // ---------- wheelspins: one for every level up ----------
  const SPIN_PRIZES = [
    { k: 'cash', v: 5000, w: 22, col: '#5ef2ff' }, { k: 'paint', w: 14, col: '#ff4fa3' }, { k: 'cash', v: 10000, w: 20, col: '#9dff3a' }, { k: 'xp', w: 10, col: '#8a6cff' },
    { k: 'cash', v: 25000, w: 12, col: '#ffd166' }, { k: 'sticker', w: 14, col: '#ff7a1a' }, { k: 'cash', v: 50000, w: 5, col: '#5ef2ff' }, { k: 'car', w: 3, col: '#ff4fa3' },
  ];
  const prizeLabel = p => p.k === 'cash' ? fmtR(p.v) : p.k === 'paint' ? 'Paint' : p.k === 'sticker' ? 'Sticker' : p.k === 'xp' ? 'Double XP' : 'A CAR!';
  const xpBoostOn = () => (game.save.xpBoost || 0) > Date.now();
  wrap('addXP', _ax => function(n, why){ return _ax(xpBoostOn() ? n * 2 : n, why); });
  // one spin per level, even when a big XP win jumps several levels at once
  onHook('event', (t, d) => { if (t !== 'levelup') return; const lv = d.level || playerLevel(), n = Math.max(1, lv - (game.save.spinLv || lv - 1)); game.save.spinLv = lv; game.save.spins = (game.save.spins || 0) + n; persist(); updateSpinBtn(); setTimeout(() => banner('WHEELSPIN!', 'You won a spin. Open the menu to spin it', 'var(--gold)'), 2600); });
  function updateSpinBtn(){ const b = $('eSpinBtn'), n = game.save.spins || 0; if (!b) return; const t = 'Wheelspin (' + n + ')'; if (b.textContent !== t) b.textContent = t; b.classList.toggle('primary', n > 0); }
  const spin = { a: 0, busy: false };
  function drawWheel(){
    const c = $('eWheel'), g = c.getContext('2d'), R = c.width / 2, n = SPIN_PRIZES.length; g.clearRect(0, 0, c.width, c.width);
    g.save(); g.translate(R, R); g.rotate(spin.a);
    for (let i = 0; i < n; i++){
      const a0 = i / n * Math.PI * 2 - Math.PI / 2 - Math.PI / n, a1 = a0 + Math.PI * 2 / n, p = SPIN_PRIZES[i];
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R - 8, a0, a1); g.closePath(); g.fillStyle = i % 2 ? '#2a1840' : '#3a2052'; g.fill(); g.lineWidth = 3; g.strokeStyle = p.col; g.stroke();
      g.save(); g.rotate((a0 + a1) / 2); g.fillStyle = p.col; g.font = '700 34px "Teko","Chakra Petch",sans-serif'; g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(prizeLabel(p), R - 26, 2); g.restore();
    }
    g.beginPath(); g.arc(0, 0, R - 6, 0, 7); g.lineWidth = 8; g.strokeStyle = '#ffd166'; g.stroke();
    for (let i = 0; i < n; i++){ const a = i / n * Math.PI * 2 - Math.PI / 2 - Math.PI / n; g.beginPath(); g.arc(Math.cos(a) * (R - 6), Math.sin(a) * (R - 6), 6, 0, 7); g.fillStyle = '#fff3f8'; g.fill(); }
    g.restore(); g.beginPath(); g.arc(R, R, 34, 0, 7); g.fillStyle = '#ff4fa3'; g.fill(); g.fillStyle = '#fff'; g.font = '700 26px "Teko",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('RIOT', R, R + 2);
  }
  function openSpin(){ $('menu').hidden = true; $('eSpin').hidden = false; $('eSpinMsg').textContent = (game.save.spins || 0) ? 'Tap Spin! to win a prize.' : 'Level up to win more spins. Earn XP by racing, doing missions and tricks.'; $('eSpinGo').disabled = !(game.save.spins > 0); drawWheel(); }
  function closeSpin(){ if (spin.busy) return; $('eSpin').hidden = true; openMenu(); updateSpinBtn(); }
  function givePrize(p){
    if (p.k === 'cash'){ addCash(p.v); return `You won ${fmtR(p.v)}!`; }
    if (p.k === 'xp'){ game.save.xpBoost = Math.max(Date.now(), game.save.xpBoost || 0) + 10 * 60000; return 'Double XP for 10 minutes!'; }
    if (p.k === 'car'){ const opts = CARS.filter(c => !c.secret && c.price > 0 && !game.save.owned.includes(c.id)); if (!opts.length){ addCash(100000); return `You have every car, so here is ${fmtR(100000)}!`; }
      const c = opts[Math.floor(Math.random() * opts.length)]; game.save.owned.push(c.id); return `You won a car: the ${c.name}! It is in your garage.`; }
    if (p.k === 'paint'){ const opts = Object.keys(FINISH).filter(f => !finOpen(f)); if (!opts.length){ addCash(15000); return `You have every paint, so here is ${fmtR(15000)}!`; }
      const f = opts[Math.floor(Math.random() * opts.length)]; won().fin.push(f); return `New paint: ${FINISH[f].name}! Use it in Garage, Paint & stickers.`; }
    const opts = Object.keys(STK).filter(t => !stkOpen(t)); if (!opts.length){ addCash(15000); return `You have every sticker, so here is ${fmtR(15000)}!`; }
    const t = opts[Math.floor(Math.random() * opts.length)]; won().stk.push(t); return `New sticker: ${STK[t].name}! Use it in Garage, Paint & stickers.`;
  }
  function doSpin(){
    if (spin.busy || !(game.save.spins > 0)) return; spin.busy = true; game.save.spins--; persist(); $('eSpinGo').disabled = true; $('eSpinMsg').textContent = 'Spinning…';
    let r = Math.random() * SPIN_PRIZES.reduce((s, p) => s + p.w, 0), k = 0; while ((r -= SPIN_PRIZES[k].w) > 0) k++;
    const n = SPIN_PRIZES.length, from = spin.a, to = from - (from % (Math.PI * 2)) + Math.PI * 2 * 5 - k / n * Math.PI * 2 + (Math.random() - 0.5) * Math.PI / n * 0.8, T0 = performance.now(), D = 4200;
    let tick = Math.floor(from / (Math.PI * 2 / n));
    initAudio();
    const step = now => {
      const u = Math.min(1, (now - T0) / D), e = 1 - Math.pow(1 - u, 4); spin.a = from + (to - from) * e; drawWheel();
      const tk = Math.floor(spin.a / (Math.PI * 2 / n)); if (tk !== tick){ tick = tk; blip(700 + Math.random() * 200, .03, 'square'); }
      if (u < 1) return requestAnimationFrame(step);
      spin.a = to % (Math.PI * 2); spin.busy = false; const msg = givePrize(SPIN_PRIZES[k]); persist();
      $('eSpinMsg').textContent = msg; blip(1320, .25, 'triangle'); setTimeout(() => blip(1760, .3, 'triangle'), 140);
      $('eSpinGo').disabled = !(game.save.spins > 0); $('eSpinGo').textContent = game.save.spins > 0 ? `Spin again (${game.save.spins})` : 'Spin!'; updateSpinBtn();
    };
    requestAnimationFrame(step);
  }
  $('eSpinBtn').onclick = openSpin; $('eSpinGo').onclick = doSpin; $('eSpinClose').onclick = closeSpin;
  if (game.save.spinLv === undefined) game.save.spinLv = playerLevel();
  updateSpinBtn();

  // ---------- photo mode: pause, free camera, depth of field, filters, frames, gallery ----------
  const PHO = { on: false, yaw: 0, pitch: 0.25, dist: 7, zoom: 0, blur: 0.5, focus: 0, expo: 0, filter: 0, frame: 'none', snap: false, rt: null, dRT: null, keys: {}, drag: null, saved: null };
  const PH_FILTERS = ['Normal', 'Warm', 'Black & white', 'Vivid', 'Retro'];
  const PH_FRAMES = [['none', 'None'], ['white', 'White'], ['neon', 'Neon'], ['film', 'Film'], ['gold', 'Gold']];
  const dofMat = new THREE.ShaderMaterial({
    uniforms: { tCol: { value: null }, tDep: { value: null }, uTexel: { value: new THREE.Vector2() }, uNear: { value: 0.2 }, uFar: { value: 4000 }, uFocus: { value: 7 }, uBlur: { value: 0.5 }, uMaxR: { value: 14 }, uExpo: { value: 1 }, uFilter: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
    uniform sampler2D tCol, tDep; uniform vec2 uTexel; uniform float uNear, uFar, uFocus, uBlur, uMaxR, uExpo, uFilter; varying vec2 vUv;
    float dist(vec2 uv){ float d = texture2D(tDep, uv).x; return uNear * uFar / (uFar - d * (uFar - uNear)); }
    // a sharp band around the focus distance (wider when focusing far away), then the blur grows with distance from it
    float coc(vec2 uv){ return clamp((abs(dist(uv) - uFocus) - uFocus * 0.25 - 0.8) / (uFocus * 1.2), 0.0, 1.0) * uBlur * uMaxR; }
    void main(){
      float R = coc(vUv); vec3 acc = texture2D(tCol, vUv).rgb; float ws = 1.0;
      if (R > 0.6){
        for (int i = 1; i < 48; i++){
          float fi = float(i), r = sqrt(fi / 48.0) * R, a = fi * 2.39996; vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uTexel;
          float w = clamp(coc(uv) - r + 1.0, 0.0, 1.0); acc += texture2D(tCol, uv).rgb * w; ws += w;
        }
      }
      vec3 c = acc / ws * uExpo; float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      if (uFilter > 0.5 && uFilter < 1.5) c = c * vec3(1.1, 1.0, 0.82) + vec3(0.03, 0.012, -0.01);
      else if (uFilter < 2.5 && uFilter > 1.5) c = vec3(smoothstep(0.03, 0.97, l));
      else if (uFilter < 3.5 && uFilter > 2.5) c = (mix(vec3(l), c, 1.6) - 0.5) * 1.12 + 0.5;
      else if (uFilter > 3.5){ vec3 s = vec3(l * 1.07 + 0.06, l * 0.92 + 0.04, l * 0.72 + 0.02); c = mix(c, s, 0.75) * 0.94 + 0.04; }
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }`, depthTest: false, depthWrite: false });
  const phQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), dofMat); phQuad.frustumCulled = false;
  const phScene = new THREE.Scene(); phScene.add(phQuad); const phCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  function phTargets(){
    const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), W = Math.max(1, sz.x), H = Math.max(1, sz.y);
    if (!PHO.rt){ PHO.rt = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
      PHO.dRT = new THREE.WebGLRenderTarget(W >> 1, H >> 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); PHO.dRT.depthTexture = new THREE.DepthTexture(W >> 1, H >> 1); PHO.dRT.depthTexture.type = THREE.UnsignedIntType; }
    if (PHO.rt.width !== W || PHO.rt.height !== H){ PHO.rt.setSize(W, H); PHO.dRT.setSize(W >> 1, H >> 1); }
    return [W, H];
  }
  // while photo mode is on, the normal picture is drawn into a texture, then blurred by depth and coloured on the way to the screen
  {
    const _render = post.render;
    post.render = function(sc, cam, thr){
      if (!PHO.on || sc !== scene) return _render.call(this, sc, cam, thr);
      const [W, H] = phTargets(), srt = renderer.setRenderTarget;
      renderer.setRenderTarget = function(t, a, b){ return srt.call(this, t === null ? PHO.rt : t, a, b); };
      try { _render.call(this, sc, cam, thr); } finally { renderer.setRenderTarget = srt; }
      // the depth only changes when the camera moves (the world is paused), so it is redrawn only then
      // (a plain second render: three r128 can't draw instanced meshes with an override material)
      const key = cam.matrixWorld.elements.join() + cam.fov + W;
      if (key !== PHO.dKey){ PHO.dKey = key; renderer.setRenderTarget(PHO.dRT); renderer.render(sc, cam); }
      const U = dofMat.uniforms; U.tCol.value = PHO.rt.texture; U.tDep.value = PHO.dRT.depthTexture; U.uTexel.value.set(1 / W, 1 / H); U.uNear.value = cam.near; U.uFar.value = cam.far;
      U.uFocus.value = PHO.dist * Math.pow(2, PHO.focus * 2.5); U.uBlur.value = PHO.blur; U.uMaxR.value = H / 70; U.uExpo.value = Math.pow(2, PHO.expo); U.uFilter.value = PHO.filter;
      renderer.setRenderTarget(null); renderer.render(phScene, phCam);
      if (PHO.snap){ PHO.snap = false; snapPhoto(); }
    };
  }
  function drawFrame(g, W, H, kind){
    const m = Math.min(W, H);
    if (kind === 'white'){ const b = m * 0.035; g.fillStyle = '#fbf6ee'; g.fillRect(0, 0, W, b); g.fillRect(0, 0, b, H); g.fillRect(W - b, 0, b, H); g.fillRect(0, H - b * 3, W, b * 3);
      g.fillStyle = '#5a4a6a'; g.font = `600 ${Math.round(b * 1.3)}px "Chakra Petch",sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ROAD RIOT · CHENNAI', W / 2, H - b * 1.5); }
    else if (kind === 'neon'){ for (const [c, i] of [['#ff4fa3', 0.025], ['#5ef2ff', 0.045]]){ g.save(); g.shadowColor = c; g.shadowBlur = m * 0.03; g.strokeStyle = c; g.lineWidth = m * 0.008; g.strokeRect(m * i, m * i, W - m * i * 2, H - m * i * 2); g.restore(); } }
    else if (kind === 'film'){ const b = m * 0.085; g.fillStyle = '#0c0a10'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); g.fillStyle = '#e8e0d0'; const s = b * 0.36;
      for (let x = s * 0.6; x < W; x += s * 2){ g.fillRect(x, b * 0.32, s, s); g.fillRect(x, H - b * 0.32 - s, s, s); } }
    else if (kind === 'gold'){ g.strokeStyle = '#ffd166'; g.lineWidth = m * 0.012; g.strokeRect(m * 0.03, m * 0.03, W - m * 0.06, H - m * 0.06); g.lineWidth = m * 0.004; g.strokeRect(m * 0.05, m * 0.05, W - m * 0.1, H - m * 0.1);
      g.fillStyle = '#ffd166'; for (const [x, y] of [[0.03, 0.03], [1, 0.03], [0.03, 1], [1, 1]]){ const px = x === 1 ? W - m * 0.03 : m * 0.03, py = y === 1 ? H - m * 0.03 : m * 0.03; g.beginPath(); g.arc(px, py, m * 0.022, 0, 7); g.fill(); } }
  }
  function drawFrameOverlay(){ const c = $('ePhFrame'); c.width = innerWidth; c.height = innerHeight; const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); drawFrame(g, c.width, c.height, PHO.frame); }
  function snapPhoto(){
    const src = renderer.domElement, W = 480, H = Math.round(W * src.height / src.width), c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.drawImage(src, 0, 0, W, H); drawFrame(g, W, H, PHO.frame);
    const dataURL = c.toDataURL('image/jpeg', 0.72);
    if (!game.save.photos) game.save.photos = []; game.save.photos.unshift({ d: dataURL, t: Date.now() }); game.save.photos.length = Math.min(game.save.photos.length, 8); persist();
    ST.photos = (ST.photos || 0) + 1;
    $('flash').classList.add('on'); setTimeout(() => $('flash').classList.remove('on'), 160); blip(2400, .04, 'square'); setTimeout(() => blip(1200, .06, 'square'), 70);
    $('ePhMsg').textContent = 'Saved to your gallery (' + game.save.photos.length + ' / 8)';
    gameEvent('photo', { dataURL });
  }
  const canPhoto = () => game.state === 'play' && game.mode === 'free' && !game.inSpace && !game.inSurface && !cine.active && game.player;
  function enterPhoto(){
    if (!canPhoto()) return;
    const f = focus(), tx = f.x, ty = (f.y || 0) + 1, tz = f.z, dx = camera.position.x - tx, dy = camera.position.y - ty, dz = camera.position.z - tz, d = Math.hypot(dx, dy, dz) || 7;
    Object.assign(PHO, { on: true, dKey: null, yaw: Math.atan2(dx, dz), pitch: clamp(Math.asin(clamp(dy / d, -1, 1)), 0.02, 1.3), dist: clamp(d, 2.5, 30), tx, ty, tz, keys: {}, saved: { fov: camera.fov, near: camera.near } });
    L.showOutside(); if (game.camMode === 3 && (game.inPlane || game.inRocket)) Object.assign(PHO, { yaw: (game.inPlane ? game.inPlane.h : 0) + Math.PI + 0.5, pitch: 0.22, dist: game.inPlane ? 17 : 30 });   // from the pilot's seat: start outside, behind it
    else if (game.camMode === 3 && !game.onFoot && game.player.mesh.userData.dims) Object.assign(PHO, { yaw: game.player.h + 0.6, pitch: 0.2, dist: 6.5 });   // from the driver's seat: start in front of the car
    else if (game.camMode === 3 && !game.onFoot && game.player.mesh.userData.aeLorry) Object.assign(PHO, { yaw: game.player.h + 0.75, pitch: 0.18, dist: 13 });   // a lorry is bigger: stand further away
    game.state = 'photo'; game.timeScale = 0.001; document.body.classList.add('ePhoto'); $('ePhoto').hidden = false; $('touch').hidden = true; setPrompt('');
    $('ePhMsg').textContent = ''; phSync(); drawFrameOverlay();
  }
  function exitPhoto(stay){
    if (!PHO.on) return; PHO.on = false; $('ePhoto').hidden = true; $('eGal').hidden = true; document.body.classList.remove('ePhoto');
    camera.fov = PHO.saved.fov; camera.near = PHO.saved.near; camera.updateProjectionMatrix(); if (!stay) resume();
  }
  function phSync(){ for (const el of $('ePhoto').querySelectorAll('[data-ph]')) el.value = PHO[el.dataset.ph];
    $('ePhoto').querySelectorAll('[data-phf]').forEach(b => b.classList.toggle('on', +b.dataset.phf === PHO.filter)); $('ePhoto').querySelectorAll('[data-phb]').forEach(b => b.classList.toggle('on', b.dataset.phb === PHO.frame)); }
  {
    const box = $('ePhoto');
    box.querySelector('#ePhFilters').innerHTML = PH_FILTERS.map((n, i) => `<button class="eChip" data-phf="${i}">${n}</button>`).join('');
    box.querySelector('#ePhFrames').innerHTML = PH_FRAMES.map(([k, n]) => `<button class="eChip" data-phb="${k}">${n}</button>`).join('');
    box.addEventListener('input', e => { const k = e.target.dataset.ph; if (k) PHO[k] = +e.target.value; });
    box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.phf) PHO.filter = +b.dataset.phf; if (b.dataset.phb){ PHO.frame = b.dataset.phb; drawFrameOverlay(); }
      if (b.id === 'ePhSnap') PHO.snap = true; if (b.id === 'ePhExit') exitPhoto(); if (b.id === 'ePhGalB') openGallery(); if (b.id === 'ePhReset'){ Object.assign(PHO, { blur: 0.5, focus: 0, expo: 0, filter: 0, frame: 'none' }); drawFrameOverlay(); }
      phSync(); });
    // drag anywhere on the picture to swing the camera round; the wheel zooms
    const view = $('ePhView');
    view.addEventListener('pointerdown', e => { PHO.drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; view.setPointerCapture(e.pointerId); });
    view.addEventListener('pointermove', e => { const D = PHO.drag; if (!D || D.id !== e.pointerId) return; PHO.yaw -= (e.clientX - D.x) * 0.006; PHO.pitch = clamp(PHO.pitch + (e.clientY - D.y) * 0.005, -0.15, 1.45); D.x = e.clientX; D.y = e.clientY; });
    view.addEventListener('pointerup', () => { PHO.drag = null; }); view.addEventListener('pointercancel', () => { PHO.drag = null; });
    view.addEventListener('wheel', e => { e.preventDefault(); PHO.dist = clamp(PHO.dist * Math.exp(e.deltaY * 0.0012), 2, 30); $('ePhoto').querySelector('[data-ph="dist"]').value = PHO.dist; }, { passive: false });
  }
  function openGallery(){
    const list = game.save.photos || [], g = $('eGalGrid');
    g.innerHTML = list.length ? list.map((p, i) => `<figure><img src="${p.d}" alt="Photo ${i + 1}" data-gi="${i}"><button class="btn" data-gdel="${i}">Delete</button></figure>`).join('') : '<p class="eNote">No photos yet. In Free Roam press O (or PHOTO) and take one!</p>';
    $('eGalBig').hidden = true; $('eGal').hidden = false; if (!PHO.on) $('menu').hidden = true;
  }
  function closeGallery(){ $('eGal').hidden = true; if (!PHO.on) openMenu(); }
  $('eGal').addEventListener('click', e => {
    const del = e.target.closest('[data-gdel]'), img = e.target.closest('[data-gi]');
    if (del){ game.save.photos.splice(+del.dataset.gdel, 1); persist(); openGallery(); return; }
    if (img){ $('eGalBig').src = game.save.photos[+img.dataset.gi].d; $('eGalBig').hidden = false; return; }
    if (e.target.id === 'eGalBig'){ $('eGalBig').hidden = true; return; }
    if (e.target.id === 'eGalClose') closeGallery();
  });
  $('ePhotosBtn').onclick = openGallery;
  // the PHOTO button on touch screens sits in the top bar
  const phBtn = document.createElement('button'); phBtn.id = 'ePhotoBtn'; phBtn.textContent = 'PHOTO'; phBtn.hidden = true; $('tbar').appendChild(phBtn);
  phBtn.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); enterPhoto(); });
  const typing = e => e.target && (e.target.tagName === 'INPUT' && !/range|checkbox|color/.test(e.target.type) || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable);
  addEventListener('keydown', e => {
    if (typing(e)) return;
    if (!$('eSpin').hidden && e.code === 'Escape'){ e.stopImmediatePropagation(); closeSpin(); return; }
    if (!$('eGal').hidden && e.code === 'Escape'){ e.stopImmediatePropagation(); if (!$('eGalBig').hidden) $('eGalBig').hidden = true; else closeGallery(); return; }
    if (PHO.on){
      if (e.code === 'Escape' || (e.code === 'KeyO' && !e.repeat)){ e.stopImmediatePropagation(); exitPhoto(); return; }
      if (/^Arrow|^Equal$|^Minus$|^NumpadAdd$|^NumpadSubtract$/.test(e.code)){ PHO.keys[e.code] = true; e.preventDefault(); }
      if (e.code === 'Space' || e.code === 'Enter'){ e.preventDefault(); if (!e.repeat) PHO.snap = true; }
      e.stopImmediatePropagation(); return;
    }
    if (e.code === 'KeyO' && !e.repeat && canPhoto()){ e.preventDefault(); enterPhoto(); }
  }, true);
  addEventListener('keyup', e => { PHO.keys[e.code] = false; });
  onHook('frame', realDt => {
    if (isTouch) phBtn.hidden = !(game.state === 'play' && game.mode === 'free' && !game.inSpace);
    if (game.state === 'menu') updateSpinBtn();
    if (!PHO.on) return;
    if (game.state !== 'photo'){ exitPhoto(true); return; }
    const K = PHO.keys, r = realDt;
    if (K.ArrowLeft) PHO.yaw += r * 1.6; if (K.ArrowRight) PHO.yaw -= r * 1.6; if (K.ArrowUp) PHO.pitch = Math.min(1.45, PHO.pitch + r * 1.1); if (K.ArrowDown) PHO.pitch = Math.max(-0.15, PHO.pitch - r * 1.1);
    if (K.Equal || K.NumpadAdd) PHO.dist = Math.max(2, PHO.dist * Math.exp(-r * 1.5)); if (K.Minus || K.NumpadSubtract) PHO.dist = Math.min(30, PHO.dist * Math.exp(r * 1.5));
    const cp = Math.cos(PHO.pitch), x = PHO.tx + Math.sin(PHO.yaw) * cp * PHO.dist, z = PHO.tz + Math.cos(PHO.yaw) * cp * PHO.dist;
    let y = PHO.ty + Math.sin(PHO.pitch) * PHO.dist; const gy = inHillBox(x, z) ? hillH(x, z) + 0.3 : 0.3; if (y < gy) y = gy;
    camera.position.set(x, y, z); camera.up.set(0, 1, 0); camera.lookAt(PHO.tx, PHO.ty, PHO.tz); camera.fov = 50; camera.near = 0.2; camera.updateProjectionMatrix();
  });
  addEventListener('resize', () => { if (PHO.on) drawFrameOverlay(); });
}
