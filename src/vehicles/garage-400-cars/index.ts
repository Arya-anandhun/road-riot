// @ts-nocheck — converted from src/legacy/330-H-garage-400-cars.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, $, clamp, game, wrap } from '@core';

/** boots exactly where src/legacy/330-H-garage-400-cars.js used to run (src/modules/index.ts) */
export const slot = '330-H-garage-400-cars';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    garageCars: any;
  }
}

export function init(): void {
  const { CARS, persist, ENGINE_VOICE, ENGINE_PROFILES, ENGINE_OF, renderGarage, carPI, paintFor } = L;
  provide({ garageCars });
  // ---
  /*@@JS_H@@*/
  /* ================= group H: 400 cars in the garage ================= */
  window.randomCarSpec = L.randomCarSpec;
  // engine sounds for the new cars: each one uses the engine its body type would have
  for (const c of CARS) if (c.gen){ ENGINE_OF[c.id] = c.engine; const E = ENGINE_PROFILES[c.engine]; ENGINE_VOICE[c.id] = [E.cyl, c.turbo, E.style]; }
  // saves: unknown car ids (from an older or newer game) are kept but ignored; the car you drive must exist
  function hgFixSave(){
    if (!Array.isArray(game.save.owned)) game.save.owned = ['hatch'];
    if (!CARS.some(c => c.id === game.save.current)){ game.save.current = game.save.owned.find(id => CARS.some(c => c.id === id)) || 'hatch'; if (!game.save.owned.includes(game.save.current)) game.save.owned.push(game.save.current); }
  }
  hgFixSave();
  // each new car comes in its own colour: the first time you own it, that colour becomes its paint
  function hgPaint(id){ const c = CARS.find(x => x.id === id); if (c && c.col != null && game.save.owned.includes(id) && !(game.save.paint && game.save.paint[id])){ paintFor(id).col = c.col; persist(); } }
  {
    wrap('rebuildShowCar', _rs => function(){ const id = game.showId || game.save.current; hgPaint(id); _rs();
      const spec = CARS.find(c => c.id === id); if (spec && spec.col != null && !game.save.owned.includes(id) && game.showCar && game.showCar.userData.bodyMat) game.showCar.userData.bodyMat.color.setHex(spec.col);
      // the showroom camera steps back for tall or long cars (vans, limos, monster trucks) so the whole car fits
      if (game.showCar){ const ud = game.showCar.userData, bx = new THREE.Box3(), tmp = new THREE.Box3(); game.showCar.updateMatrixWorld(true);
        game.showCar.traverse(o => { if (!o.isMesh || o === ud.blob || o === ud.under || (o.material && o.material.blending === THREE.AdditiveBlending)) return; for (let q = o; q; q = q.parent) if (!q.visible) return;
          if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); });
        const sz = bx.getSize(new THREE.Vector3()); ud.showK = Math.min(1.7, 1 + (Math.max(1, bx.max.y / 1.6, Math.max(sz.x, sz.z) / 5.0) - 1) * 0.7); } });
    wrap('equipCurrent', _eq => function(...a){ hgFixSave(); hgPaint(game.save.current); _eq(...a); });
  }

  // ---------- garage for 400 cars: search, filters, sort and pages (only one page of cards is built at a time) ----------
  var HG;   // var: renderGarage can be asked for before this line runs
  const HG_PRICE = { cheap: [0, 50000], mid: [50000, 500000], rich: [500000, 1e7], crore: [1e7, Infinity] };
  function garageCars(){
    const all = CARS.filter(c => !c.secret || game.save.owned.includes(c.id));
    if (!HG) return all.slice(0, 24);
    const q = HG.q.trim().toLowerCase(), pis = {}, pi = c => pis[c.id] || (pis[c.id] = carPI(c.id));
    const list = all.filter(c => {
      const own = game.save.owned.includes(c.id);
      if (q && !(c.name.toLowerCase().includes(q) || L.carTypeLabel(c).toLowerCase().includes(q) || c.id.includes(q))) return false;
      if (HG.cls && L.classOf(pi(c))[0] !== HG.cls) return false;
      if (HG.type && L.carType(c) !== HG.type) return false;
      if (HG.own === 'mine' && !own) return false;
      if (HG.own === 'new' && own) return false;
      if (HG.own === 'afford' && (own || c.price > game.cash)) return false;
      if (HG.price){ const [a, b] = HG_PRICE[HG.price]; if (c.price < a || c.price >= b) return false; }
      return true;
    });
    const S = { price: (a, b) => a.price - b.price, priceD: (a, b) => b.price - a.price, speed: (a, b) => b.max - a.max, cls: (a, b) => pi(b) - pi(a), name: (a, b) => a.name.localeCompare(b.name) }[HG.sort] || (() => 0);
    list.sort((a, b) => S(a, b) || a.price - b.price || a.name.localeCompare(b.name));
    const pages = Math.max(1, Math.ceil(list.length / HG.per));
    if (HG.jump){ HG.jump = false; const i = list.findIndex(c => c.id === (game.showId || game.save.current)); if (i >= 0) HG.page = Math.floor(i / HG.per); }
    HG.page = clamp(HG.page, 0, pages - 1); HG.total = list.length; HG.pages = pages;
    return list.slice(HG.page * HG.per, (HG.page + 1) * HG.per);
  }
  HG = { q: '', cls: '', type: '', own: '', price: '', sort: 'price', page: 0, per: 24, total: 0, pages: 1, jump: true };
  {
    const T = L.carGenData().TYPES, opt = (v, t) => `<option value="${v}">${t}</option>`;
    const bar = document.createElement('div'); bar.id = 'hgBar';
    bar.innerHTML = `<input id="hgQ" type="search" placeholder="Search ${CARS.length} cars" aria-label="Search cars" autocomplete="off">
    <div class="hgCls" role="group" aria-label="Class">${['', 'D', 'C', 'B', 'A', 'S'].map(c => `<button class="pill" data-hcls="${c}">${c || 'All'}</button>`).join('')}</div>
    <select id="hgType" aria-label="Body type">${opt('', 'Every type')}${Object.keys(T).map(k => opt(k, T[k].label)).join('')}</select>
    <select id="hgOwn" aria-label="Owned">${opt('', 'All cars')}${opt('mine', 'My cars')}${opt('new', 'Not mine yet')}${opt('afford', 'I can afford')}</select>
    <select id="hgPrice" aria-label="Price">${opt('', 'Any price')}${opt('cheap', 'Under ₹50,000')}${opt('mid', '₹50,000 to 5 lakh')}${opt('rich', '5 lakh to 1 crore')}${opt('crore', 'Over 1 crore')}</select>
    <select id="hgSort" aria-label="Sort">${opt('price', 'Cheapest first')}${opt('priceD', 'Priciest first')}${opt('speed', 'Fastest first')}${opt('cls', 'Best class first')}${opt('name', 'A to Z')}</select>
    <span id="hgCount"></span>`;
    const pager = document.createElement('div'); pager.id = 'hgPager';
    pager.innerHTML = '<button class="btn" data-hpg="-1">‹ Back</button><span id="hgPage"></span><button class="btn" data-hpg="1">Next ›</button>';
    $('gCars').before(bar); $('gCars').after(pager);
    const go = () => { HG.page = 0; renderGarage(); };
    const q = $('hgQ'); q.addEventListener('input', () => { HG.q = q.value; go(); });
    for (const ev of ['keydown', 'keyup']) q.addEventListener(ev, e => { if (e.key !== 'Escape') e.stopPropagation(); });
    for (const [id, k] of [['hgType', 'type'], ['hgOwn', 'own'], ['hgPrice', 'price'], ['hgSort', 'sort']]) $(id).addEventListener('change', e => { HG[k] = e.target.value; go(); });
    bar.addEventListener('click', e => { const b = e.target.closest('[data-hcls]'); if (!b) return; e.stopPropagation(); HG.cls = b.dataset.hcls; go(); });
    pager.addEventListener('click', e => { const b = e.target.closest('[data-hpg]'); if (!b || b.disabled) return; e.stopPropagation(); HG.page += +b.dataset.hpg; renderGarage(); bar.scrollIntoView({ block: 'start', behavior: 'smooth' }); });
    wrap('renderGarage', _rg => function(){ _rg();
      bar.querySelectorAll('[data-hcls]').forEach(b => b.setAttribute('aria-pressed', b.dataset.hcls === HG.cls));
      const a = HG.page * HG.per;
      $('hgCount').textContent = HG.total === 1 ? '1 car' : HG.total ? `${a + 1}–${Math.min(HG.total, a + HG.per)} of ${HG.total} cars` : 'No cars match. Try fewer filters.';
      $('hgPage').textContent = `Page ${HG.page + 1} of ${HG.pages}`;
      pager.querySelector('[data-hpg="-1"]').disabled = HG.page <= 0; pager.querySelector('[data-hpg="1"]').disabled = HG.page >= HG.pages - 1;
      pager.hidden = HG.pages <= 1;
    });
    // opening the garage shows the page with the car you drive
    wrap('openGarage', _og => function(...a){ hgFixSave(); HG.jump = true; _og(...a); });
  }
}
