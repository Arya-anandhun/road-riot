// @ts-nocheck — converted from src/legacy/480-W-body-kits-wheels.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, $, SET, ST, api, clamp, define, fmtR, game, gameEvent, wrap } from '@core';

/** boots exactly where src/legacy/480-W-body-kits-wheels.js used to run (src/modules/index.ts) */
export const slot = '480-W-body-kits-wheels';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly WK_SLOTS: any;
    readonly wkSt: any;
    readonly wkOf: any;
    wkRimMat: any;
    wkWheelGeo: any;
    readonly wkSharedGeo: any;
    readonly wkReq: any;
    readonly wkHex: any;
    wkRate: any;
  }
}

export function init(): void {
  const { cached, trimMat, chromeMat, lampMat, wingGeo, endPlateGeo, RIMS, rimMat, WR, V2, tireMat, tireGeo, rimGeo,
    rimFaceGeo, lipGeo, spokeGeo, capGeo, discGeo, discMat2, weld, ZB_ARCH, SURF, persist, statsFor, equipCurrent,
    blip, banner, addCash, rebuildShowCar, perfIndex, specOf, clsBadge, eGar, decorateGarage, statRow } = LG;
  define({ wkWheels: wkWheelsBase, wkRate: wkRateBase });   // wrappable: wrap('wkWheels', next => …)
  provide({ get WK_SLOTS(){ return WK_SLOTS; }, get wkSt(){ return wkSt; }, get wkOf(){ return wkOf; }, wkRimMat,
    wkWheelGeo, get wkSharedGeo(){ return wkSharedGeo; }, get wkReq(){ return wkReq; }, get wkHex(){ return wkHex; }, wkRate });   // wkRate: read by src/features/stunt-park-meet
  // ---
  /*@@JS_W@@*/
  /* ================= group W: body kits and wheels =================
     Parts you buy in the garage (Body kit and Wheels tabs), saved per car: save.kit[carId] = { f: { slot: style }, o: ['slot.style', ...] }.
     Every part is sized from the car's own body (its size, cabin, wheel arches and a few rays onto the real surface), so the
     same kit fits a kei car, a pickup or a hypercar. Parts are welded into the car's existing paint / trim / chrome / lamp /
     tail-light meshes plus one carbon mesh, so a full kit costs one extra draw call; new wheels cost no more than the old ones. */
  const WK_SLOTS = {
    spoiler: { tab: 'kit', name: 'Spoiler', st: [['stock', 'Stock', 0], ['lip', 'Lip', 4000], ['duck', 'Ducktail', 7500], ['gt', 'GT wing', 18000], ['swan', 'Swan-neck', 26000]] },
    front: { tab: 'kit', name: 'Front', st: [['stock', 'Stock', 0], ['lip', 'Front lip', 3500], ['split', 'Splitter', 9000], ['race', 'Race bumper', 15000]] },
    skirt: { tab: 'kit', name: 'Side skirts', st: [['stock', 'Stock', 0], ['slim', 'Slim', 4000], ['race', 'Race', 8000]] },
    arch: { tab: 'kit', name: 'Arches', st: [['stock', 'Stock', 0], ['flare', 'Bolt-on flares', 9000], ['wide', 'Wide body', 22000]] },
    diff: { tab: 'kit', name: 'Diffuser', st: [['stock', 'Stock', 0], ['fins', 'Fins', 6000], ['race', 'Race + light', 12000]] },
    hood: { tab: 'kit', name: 'Bonnet', st: [['stock', 'Stock', 0], ['scoop', 'Scoop', 6000], ['vents', 'Vents', 7000], ['carbon', 'Carbon', 12000]] },
    roof: { tab: 'kit', name: 'Roof', st: [['stock', 'Stock', 0], ['scoop', 'Roof scoop', 5000], ['rack', 'Roof rack', 4500], ['rally', 'Rally lights', 9500]] },
    rim: { tab: 'wheels', name: 'Rims', st: [['stock', 'Stock', 0], ['five', 'Star 5', 6000], ['split', 'Twin 10', 7000], ['mesh', 'Cross mesh', 12000], ['dish', 'Flat dish', 8000], ['deep', 'Deep dish', 15000],
      ['turbine', 'Turbine', 11000], ['steel', 'Steelies', 3000], ['rally', 'Rally 6', 7500], ['y', 'Y-spoke', 9000], ['multi', 'Multi 20', 10000], ['aero', 'Aero disc', 9500], ['blade', 'Triple blade', 13000]] },
    rc: { tab: 'wheels', name: 'Rim colour', free: 1, st: [['auto', 'Match', 0, null], ['silver', 'Silver', 0, 0xd0d4dc], ['gun', 'Gunmetal', 0, 0x4a4d55], ['black', 'Black', 0, 0x1c1c22], ['white', 'White', 0, 0xf2f2f2, 1], ['gold', 'Gold', 0, 0xc9a14a],
      ['bronze', 'Bronze', 0, 0x8a5a2a], ['red', 'Red', 0, 0xd8202a, 1], ['pink', 'Pink', 0, 0xff4fa3, 1], ['cyan', 'Cyan', 0, 0x5ef2ff, 1], ['lime', 'Lime', 0, 0x9dff3a, 1], ['chrome', 'Chrome', 0, 0xf4f6fa, 2]] },
    // tyres: bead (rim) radius, half width and overall size, the outer radius is the car's normal wheel
    tyre: { tab: 'wheels', name: 'Tyres', st: [['stock', 'Stock', 0, { Ri: 0.25, hw: 0.15, K: 1 }], ['low', 'Low profile', 5000, { Ri: 0.288, hw: 0.155, K: 1 }], ['wide', 'Wide grip', 9000, { Ri: 0.27, hw: 0.19, K: 1 }], ['chunky', 'Chunky', 7000, { Ri: 0.232, hw: 0.17, K: 1.07 }]] },
    ride: { tab: 'wheels', name: 'Ride height', st: [['slam', 'Slammed', 8000, -0.06], ['low', 'Low', 4000, -0.03], ['stock', 'Stock', 0, 0], ['up', 'Raised', 3000, 0.04], ['rally', 'Rally high', 5000, 0.08]] },
    smoke: { tab: 'wheels', name: 'Tyre smoke', st: [['stock', 'White', 0, 0xeeeeee], ['pink', 'Pink', 3000, 0xff4fa3], ['cyan', 'Cyan', 3000, 0x5ef2ff], ['lime', 'Lime', 3000, 0x9dff3a], ['gold', 'Gold', 3000, 0xffd166],
      ['orange', 'Orange', 3000, 0xff7a1a], ['purple', 'Purple', 3000, 0x9a6cff], ['red', 'Red', 3000, 0xff2a3a], ['blue', 'Blue', 3000, 0x2f6bff], ['rainbow', 'Rainbow', 9000, 'rb']] },
  };
  const WK_DEF = k => k === 'rc' ? 'auto' : 'stock';
  const wkSt = (k, v) => WK_SLOTS[k].st.find(s => s[0] === v) || WK_SLOTS[k].st.find(s => s[0] === WK_DEF(k));
  // small, balanced stat changes: max/acc are fractions, grip is added, df adds downforce at speed, hand only moves the class number
  const WK_FX = {
    'spoiler.lip': { df: 0.1, hand: 0.03 }, 'spoiler.duck': { df: 0.18, hand: 0.05, max: -0.002 }, 'spoiler.gt': { df: 0.55, hand: 0.14, max: -0.01 }, 'spoiler.swan': { df: 0.5, hand: 0.16, max: -0.007 },
    'front.lip': { df: 0.08, hand: 0.02 }, 'front.split': { df: 0.2, hand: 0.06 }, 'front.race': { df: 0.24, hand: 0.07, max: -0.003 },
    'skirt.slim': { df: 0.03, hand: 0.01 }, 'skirt.race': { df: 0.06, hand: 0.02 }, 'arch.flare': { hand: 0.03 }, 'arch.wide': { hand: 0.08, max: -0.004 },
    'diff.fins': { df: 0.12, hand: 0.03 }, 'diff.race': { df: 0.2, hand: 0.05 }, 'hood.scoop': { acc: 0.01 }, 'hood.vents': { acc: 0.01 }, 'hood.carbon': { acc: 0.015 },
    'roof.scoop': { acc: 0.006 }, 'roof.rack': { max: -0.01 }, 'roof.rally': { max: -0.012 },
    'rim.five': { acc: 0.015 }, 'rim.mesh': { acc: 0.015 }, 'rim.multi': { acc: 0.012 }, 'rim.turbine': { acc: 0.01, max: 0.003 }, 'rim.blade': { acc: 0.015 }, 'rim.split': { acc: 0.01 }, 'rim.y': { acc: 0.01 },
    'rim.deep': { acc: -0.006 }, 'rim.steel': { acc: -0.012 }, 'rim.aero': { max: 0.006 }, 'rim.rally': { acc: 0.005 },
    'tyre.low': { grip: 0.15, hand: 0.04 }, 'tyre.wide': { grip: 0.3, max: -0.008 }, 'tyre.chunky': { max: -0.005 },
    'ride.slam': { hand: 0.1, grip: 0.05 }, 'ride.low': { hand: 0.05 }, 'ride.up': { hand: -0.04 }, 'ride.rally': { hand: -0.06 },
  };
  const wkOf = id => game.save.kit && game.save.kit[id];
  const wkSave = id => { if (!game.save.kit) game.save.kit = {}; return game.save.kit[id] || (game.save.kit[id] = { f: {}, o: [] }); };
  const wkFits = s => !!(s && s.size && s.cabin && !s.bike && !s.auto && !s.monster && !s.amphib && !s.tank);
  const wkOwns = (id, k, v) => v === WK_DEF(k) || !!WK_SLOTS[k].free || !!(wkOf(id) && wkOf(id).o.includes(k + '.' + v));
  let wkPrev = null; game.wkNext = null; let wkOff = false;   // a part you are trying on, the kit for the next car built, stats without the kit
  // what is fitted to a car (plus the part being tried on in the garage)
  function wkFit(id){
    const K = wkOf(id), f = Object.assign({}, K && K.f);
    if (wkPrev && wkPrev.id === id){ if (wkPrev.v === WK_DEF(wkPrev.k)) delete f[wkPrev.k]; else f[wkPrev.k] = wkPrev.v; }
    return f;
  }
  // stats: every owned car's numbers pass through tuneStats (group E); the kit adds its small changes after the tuning
  function wkStats(o, s){
    if (wkOff || !s) return o;
    const K = wkOf(s.id), pv = wkPrev && wkPrev.id === s.id ? wkPrev : null; if (!K && !pv) return o;
    let mx = 0, ac = 0, gr = 0, df = 0, hd = 0;
    const one = (k, v) => { const e = WK_FX[k + '.' + v]; if (e){ mx += e.max || 0; ac += e.acc || 0; gr += e.grip || 0; df += e.df || 0; hd += e.hand || 0; } };
    if (K) for (const k in K.f) if (!pv || pv.k !== k) one(k, K.f[k]);
    if (pv) one(pv.k, pv.v);
    o.max *= 1 + mx; o.accel *= 1 + ac; o.grip += gr; o.dfK = (o.dfK || 1) + df; o.handK = (o.handK || 0) + hd;
    return o;
  }
  wrap('tuneStats', _wkTS => function(o, s){ return wkStats(_wkTS(o, s), s); });

  // ---------- materials and little shapes ----------
  const wkCarbon = cached('wCarbon', () => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d');
    for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++){ const k = (((x >> 2) + (y >> 2)) & 1), sh = k ? (x & 3) : (y & 3); g.fillStyle = `rgb(${24 + sh * 6 + k * 10},${25 + sh * 6 + k * 10},${30 + sh * 7 + k * 12})`; g.fillRect(x, y, 1, 1); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(4, 4); t.anisotropy = 4;
    return new THREE.MeshStandardMaterial({ map: t, metalness: 0.4, roughness: 0.3, envMap: game.envMap, envMapIntensity: 0.9 }); });
  function wkRimMat(rc, auto){
    const S = rc && WK_SLOTS.rc.st.find(s => s[0] === rc);
    if (!S || S[3] == null) return rimMat(auto != null ? auto : RIMS.gold);
    if (S[4] === 2) return cached('wRimC', () => new THREE.MeshStandardMaterial({ color: S[3], metalness: 1, roughness: 0.05, envMap: game.envMap, envMapIntensity: 1.6 }));
    if (S[4] === 1) return cached('wRimP' + S[3], () => new THREE.MeshStandardMaterial({ color: S[3], metalness: 0.25, roughness: 0.3, envMap: game.envMap, envMapIntensity: 1 }));
    return rimMat(S[3]);
  }
  const wkM4 = new THREE.Matrix4(), wkQ = new THREE.Quaternion(), wkE = new THREE.Euler(), wkSv = new THREE.Vector3(), wkPv = new THREE.Vector3();
  // a fresh, non-indexed copy of a shape moved into place, turned (x, y, z) and scaled
  function wkPart(geo, x, y, z, rx, ry, rz, sx, sy, sz){
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    wkM4.compose(wkPv.set(x || 0, y || 0, z || 0), wkQ.setFromEuler(wkE.set(rx || 0, ry || 0, rz || 0)), wkSv.set(sx || 1, sy || 1, sz || 1));
    return g.applyMatrix4(wkM4);
  }
  const wkBox = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  // a side profile [[z, y], ...] pushed out across the car, centred
  function wkProf(pts, width){
    const s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    const g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false, curveSegments: 6 }); g.rotateY(-Math.PI / 2); g.translate(width / 2, 0, 0); return g;
  }
  const wkRivet = new THREE.IcosahedronGeometry(0.014, 0);
  // the same measurements makeCar works from
  function wkDims(spec){
    const [w, h, l] = spec.size, bb = (spec.lift || 0.42) - 0.22, t = Math.max(bb + Math.max(h, 0.5) * 0.9 + 0.22, bb + 0.7), L = l / 2;
    const [cw, ch0, cl, cz] = spec.cabin, sport = h <= 0.55, WK = (sport ? 1.1 : 1) * (spec.wheelK || 1);
    return { w, h, bb, t, H: t - bb, L, cw, ch: ch0 * 0.9, cl, cz, zr: cz - cl / 2, zf: cz + cl / 2, wz: L - 0.85, sport, WK, WRk: WR * WK, AR: ZB_ARCH(WR * WK), Tb: t + 0.09 };
  }
  // the factory parts a kit part replaces are left off when the car is built
  function wkStrip(spec, f){
    const o = {};
    if (f.spoiler && (spec.spoiler || spec.gtWing || spec.duck)) Object.assign(o, { spoiler: false, gtWing: false, duck: false, vents: spec.vents || spec.spoiler });
    if (f.diff && spec.diffuser) o.diffuser = false;
    if (f.hood && spec.scoop && spec.scoop !== 'roof') o.scoop = false;
    if (f.roof && (spec.scoop === 'roof' || spec.rack || spec.lightBar)){ if (spec.scoop === 'roof') o.scoop = false; o.rack = false; o.lightBar = false; }
    return Object.keys(o).length ? Object.assign({}, spec, o) : spec;
  }

  // ---------- the body kit: built onto a car that makeCar just made ----------
  function wkBody(g, spec, f, D, ray, top, add){
    const { w, bb, t, L, cw, cl, cz, zr, zf, wz, AR, WRk } = D, ud = g.userData;
    // spoilers: on the boot lid, or on the back of the roof when there is hardly any boot (hatchbacks, SUVs, vans)
    if (f.spoiler){
      const sp = f.spoiler, deck = zr - 0.45 + L, roofMount = deck < 0.38 && !spec.bed;
      if (roofMount){
        const yr = top(0, zr + 0.3), yb = top(0, zr + 0.05);
        if (yr != null){
          const y0 = Math.min(yr, yb != null ? yb : yr);
          if (sp === 'lip') add('paint', wkProf([[zr + 0.4, yr - 0.03], [zr - 0.08, y0 - 0.04], [zr - 0.12, y0 + 0.02], [zr + 0.12, yr + 0.02]], cw * 0.9));
          else if (sp === 'duck') add('paint', wkProf([[zr + 0.38, yr - 0.03], [zr - 0.1, y0 - 0.045], [zr - 0.15, y0 + 0.045], [zr + 0.1, yr + 0.028]], cw * 0.92));
          else {
            const swan = sp === 'swan', yw = yr + (swan ? 0.13 : 0.15), ww = Math.min(w * 0.92, cw * 1.08);
            for (const sx of [-1, 1]){
              if (swan){ add('dark', wkBox(0.03, 0.2, 0.05), sx * ww * 0.3, yr + 0.08, zr + 0.26, -0.2); add('dark', wkBox(0.03, 0.03, 0.16), sx * ww * 0.3, yr + 0.18, zr + 0.18); }
              else add('dark', wkBox(0.03, 0.16, 0.12), sx * ww * 0.3, yr + 0.06, zr + 0.18, -0.2);
              add('carbon', endPlateGeo, sx * ww * 0.5, yw, zr + 0.06, 0, 0, 0, 1, swan ? 1.1 : 0.9, 0.85);
            }
            add('carbon', wingGeo(ww), 0, yw, zr + 0.06, -0.06);
          }
        }
      } else {
        const zE = -L + 0.16, yE = spec.bed ? D.Tb + 0.22 : top(0, zE), y3 = spec.bed ? D.Tb + 0.22 : top(0, -L + 0.42);
        if (yE != null && y3 != null){
          if (sp === 'lip') add('paint', wkProf(spec.bed ? [[-L + 0.22, yE - 0.01], [-L + 0.06, yE - 0.01], [-L + 0.06, yE + 0.05]] : [[-L + 0.4, y3 - 0.025], [-L + 0.08, yE - 0.03], [-L + 0.06, yE + 0.06], [-L + 0.2, (yE + y3) / 2 + 0.025]], w * 0.76));
          else if (sp === 'duck') add('paint', wkProf(spec.bed ? [[-L + 0.24, yE - 0.01], [-L + 0.04, yE - 0.01], [-L + 0.02, yE + 0.11], [-L + 0.14, yE + 0.04]] : [[-L + 0.5, y3 - 0.03], [-L + 0.08, yE - 0.04], [-L + 0.06, yE + 0.075], [-L + 0.28, (yE + y3) / 2 + 0.03]], w * 0.8));
          else {
            const swan = sp === 'swan', zs = spec.bed ? -L + 0.18 : -L + 0.4, ys = spec.bed ? yE : top(0, zs + 0.06) || yE, hS = spec.bed ? 0.22 : 0.3, ww = w * (swan ? 0.95 : 0.9), zw = zs - 0.08;
            for (const sx of [-1, 1]){
              if (swan){
                // swan-neck: the stands rise behind the wing and hang it from its top surface
                add('dark', wkBox(0.03, hS + 0.16, 0.06), sx * ww * 0.27, ys + (hS + 0.16) / 2 - 0.02, zs + 0.06, -0.25);
                add('dark', wkBox(0.03, 0.035, 0.2), sx * ww * 0.27, ys + hS + 0.13, zs - 0.03);
                add('dark', wkBox(0.03, 0.08, 0.03), sx * ww * 0.27, ys + hS + 0.09, zs - 0.12);
              } else add('dark', wkBox(0.035, hS, 0.14), sx * ww * 0.27, ys + hS / 2 - 0.02, zs, -0.18);
              add('carbon', endPlateGeo, sx * ww * 0.5, ys + hS, zw, 0, 0, 0, 1, swan ? 1.3 : 1.1, swan ? 1.15 : 1);
            }
            add('carbon', wingGeo(ww), 0, ys + hS, zw, -0.09);
            add('dark', wkBox(ww * 0.98, 0.035, 0.012), 0, ys + hS + 0.085, zw - 0.205, -0.3);
          }
        }
      }
    }
    // front: a carbon lip, a big splitter with canards, or a deeper body-coloured race bumper
    if (f.front){
      const pN = ray(0, bb + 0.06, L + 3, 0, 0, -1), zN = pN ? pN.z : L - 0.12, fr = f.front;
      const corner = sx => { const p = ray(sx * (w / 2 - 0.16), bb + 0.22, L + 3, 0, 0, -1); return p ? p.z : zN - 0.1; };
      const canards = () => { for (const sx of [-1, 1]){ const zc = corner(sx); for (const [y, a] of [[0.15, 0.22], [0.25, 0.32]]) add('carbon', wkBox(0.2, 0.012, 0.1), sx * (w / 2 - 0.12), bb + y, zc + 0.01, 0, sx * 0.35, sx * a); } };
      if (fr === 'lip'){
        add('carbon', wkBox(w * 0.76, 0.022, 0.2), 0, bb - 0.005, zN - 0.07);
        for (const sx of [-1, 1]) add('carbon', wkBox(0.2, 0.022, 0.07), sx * w * 0.4, bb - 0.005, zN - 0.15, 0, -sx * 0.55, 0);
      } else if (fr === 'split'){
        add('carbon', wkBox(w * 0.9, 0.024, 0.44), 0, bb - 0.018, zN - 0.12);
        for (const sx of [-1, 1]) add('carbon', wkBox(0.02, 0.08, 0.34), sx * w * 0.45, bb + 0.02, zN - 0.14);
        canards();
      } else {
        add('paint', wkProf([[zN - 0.5, bb - 0.035], [zN + 0.07, bb - 0.035], [zN + 0.06, bb + 0.05], [zN - 0.16, bb + 0.13], [zN - 0.5, bb + 0.13]], w * 0.8));
        add('dark', wkBox(w * 0.46, 0.06, 0.012), 0, bb + 0.012, zN + 0.072);
        for (const sx of [-1, 1]) add('dark', wkBox(0.16, 0.05, 0.012), sx * w * 0.31, bb + 0.012, zN + 0.06);
        add('carbon', wkBox(w * 0.84, 0.02, 0.22), 0, bb - 0.045, zN - 0.02);
        canards();
      }
    }
    // side skirts follow the sill between the wheels (a few straight pieces along the curve of the body)
    if (f.skirt){
      const z0 = -wz + AR + 0.07, z1 = wz - AR - 0.07, race = f.skirt === 'race';
      if (z1 - z0 > 0.4) for (const sx of [-1, 1]){
        const P = []; for (let i = 0; i <= 4; i++){ const z = z0 + (z1 - z0) * i / 4, p = ray(sx * (w / 2 + 2), bb + 0.07, z, -sx, 0, 0); P.push([p ? Math.abs(p.x) : w / 2, z]); }
        for (let i = 0; i < 4; i++){
          const [xa, za] = P[i], [xb, zb] = P[i + 1], len = Math.hypot(xb - xa, zb - za) + 0.012, ang = Math.atan2(sx * (xb - xa), zb - za), xm = (xa + xb) / 2, zm = (za + zb) / 2;
          add('paint', wkBox(0.06, 0.12, len), sx * (xm + 0.03), bb + 0.045, zm, 0, ang, 0);
          if (race) add('carbon', wkBox(0.1, 0.018, len), sx * (xm + 0.06), bb - 0.02, zm, 0, ang, 0);
        }
      }
    }
    // arches: a half ring over every wheel; black bolt-on flares with rivets, or smooth body-coloured wide arches
    if (f.arch){
      const wide = f.arch === 'wide', R = AR + 0.035, a0 = Math.asin(clamp((bb - 0.02 - WRk) / R, -0.9, 0.9)), tube = wide ? 0.07 : 0.045;
      const tg = new THREE.TorusGeometry(R, tube, 6, 20, Math.PI - 2 * a0); tg.rotateZ(a0); tg.rotateY(-Math.PI / 2);
      for (const wh of ud.wheels){
        const p = wh.pivot.position, sx = Math.sign(p.x) || 1, fx = Math.abs(p.x) + 0.15 * wh.pivot.scale.y;
        add(wide ? 'paint' : 'dark', tg, sx * (fx - 0.02), WRk, p.z, 0, 0, 0, wide ? 1.6 : 1.5, 1, 1);
        if (!wide) for (let k = 0; k < 7; k++){ const a = a0 + (Math.PI - 2 * a0) * (k + 0.5) / 7; add('chrome', wkRivet, sx * (fx - 0.02 + tube * 1.2), WRk + R * Math.sin(a), p.z + R * Math.cos(a)); }
      }
    }
    // diffuser: a carbon floor rising at the back with fins hanging under the bumper (the race one has a light that glows when you brake)
    if (f.diff){
      const race = f.diff === 'race', dw = Math.min(w * (race ? 0.6 : 0.48), 1.25), z0 = -L - 0.07, z1 = -L + 0.45, hF = race ? 0.1 : 0.075, n = race ? 6 : 5;
      add('carbon', wkBox(dw, 0.018, z1 - z0), 0, bb - 0.012, (z0 + z1) / 2, 0.06);
      const fin = wkProf([[z1, bb - 0.03], [z0, bb - 0.0], [z0, bb - hF], [z0 + 0.22, bb - hF * 0.55]], 0.016);
      for (let k = 0; k < n; k++) add('carbon', fin, (k / (n - 1) - 0.5) * dw * 0.92, 0, 0);
      if (race) add('tail', wkBox(0.13, 0.045, 0.02), 0, bb - 0.045, z0 + 0.005);
    }
    // bonnet: a scoop, two louvred vents, or a carbon bonnet laid onto the real panel
    if (f.hood){
      const bz0 = zf + 0.62, bz1 = L - 0.35, bl = bz1 - bz0;
      if (bl > 0.35){
        if (f.hood === 'scoop'){
          const zF = bz0 + bl * 0.66, zR = Math.max(bz0 + 0.04, zF - Math.min(0.75, bl * 0.6)), yF = top(0, zF), yR = top(0, zR);
          if (yF != null && yR != null){ add('paint', wkProf([[zR - 0.02, yR - 0.03], [zF, yF - 0.03], [zF, yF + 0.11], [zR + 0.12, yR + 0.03]], 0.5)); add('dark', wkBox(0.42, 0.075, 0.012), 0, yF + 0.04, zF + 0.004); }
        } else if (f.hood === 'vents'){
          for (const sx of [-1, 1]){
            const xc = sx * w * 0.22, zc = bz0 + bl * 0.42, yc = top(xc, zc), y2 = top(xc, zc + 0.15); if (yc == null || y2 == null) continue;
            const s = (y2 - yc) / 0.15, rx = -Math.atan(s);
            add('dark', wkBox(0.34, 0.012, 0.32), xc, yc + 0.004, zc, rx);
            for (let i = 0; i < 5; i++){ const dz = -0.12 + i * 0.06; add('dark', wkBox(0.32, 0.012, 0.04), xc, yc + 0.018 + dz * s, zc + dz, rx - 0.5); }
          }
        } else {
          const hw2 = w * 0.36, pg = new THREE.PlaneGeometry(1, 1, 10, 8), pp = pg.attributes.position; let ok = true;
          for (let i = 0; i < pp.count && ok; i++){ const x = pp.getX(i) * 2 * hw2, z = (bz0 + bz1) / 2 - pp.getY(i) * (bl + 0.1), p = ray(x, t + 4, z, 0, -1, 0, [ud.body]); if (!p){ ok = false; break; } pp.setXYZ(i, p.x, p.y + 0.008, p.z); }
          if (ok){ pg.computeVertexNormals(); add('carbon', pg); }
        }
      }
    }
    // roof: a scoop, a rack, or a rally light pod
    if (f.roof){
      const yR = top(0, cz);
      if (yR != null){
        if (f.roof === 'scoop'){
          const zF = cz + cl * 0.2, zB = zF - 0.5, yF = top(0, zF) || yR, yB = top(0, zB) || yR;
          add('paint', wkProf([[zB, yB - 0.025], [zF, yF - 0.025], [zF, yF + 0.1], [zB + 0.12, yB + 0.025]], 0.36)); add('dark', wkBox(0.3, 0.065, 0.01), 0, yF + 0.045, zF + 0.004);
        } else {
          const ry = yR + 0.09, rl = cl * 0.72, rz = cz - 0.1;
          for (const sx of [-1, 1]){ add('dark', wkBox(0.04, 0.04, rl), sx * cw * 0.36, ry, rz); for (const sz of [-1, 1]) add('dark', wkBox(0.04, 0.12, 0.04), sx * cw * 0.36, ry - 0.07, rz + sz * rl * 0.42); }
          for (let k = -1; k <= 1; k++) add('dark', wkBox(cw * 0.76, 0.03, 0.04), 0, ry + 0.01, rz + k * rl * 0.33);
          if (f.roof === 'rally'){
            const bw = cw * 0.78, lz = rz + rl * 0.42, ly = ry + 0.1, lens = new THREE.CylinderGeometry(0.068, 0.068, 0.02, 16), cup = new THREE.CylinderGeometry(0.085, 0.07, 0.09, 16);
            add('dark', wkBox(bw, 0.035, 0.05), 0, ry + 0.035, lz);
            for (let k = 0; k < 4; k++){ const x = (k - 1.5) * bw / 4; add('dark', cup, x, ly, lz, Math.PI / 2); add('lamp', lens, x, ly, lz + 0.05, Math.PI / 2); }
          }
        }
      }
    }
  }

  // ---------- wheels: 12 rim designs drawn in 3D, four tyre sizes; each wheel stays a handful of meshes ----------
  const wkTyreCache = {}, wkRimCache = {};
  function wkTyreGeo(Ri, hw){
    const key = Ri + '|' + hw; if (wkTyreCache[key]) return wkTyreCache[key];
    const Ro = WR, sh = Math.min(0.045, (Ro - Ri) * 0.42), pts = [V2(Ri, -hw * 0.9), V2(Ri + 0.012, -hw)];
    for (let k = 0; k <= 5; k++){ const a = k / 5 * Math.PI / 2; pts.push(V2(Ro - sh + sh * Math.sin(a), -hw + sh - sh * Math.cos(a))); }
    for (let k = 0; k <= 5; k++){ const a = k / 5 * Math.PI / 2; pts.push(V2(Ro - sh * (1 - Math.cos(a)), hw - sh + sh * Math.sin(a))); }
    pts.push(V2(Ri + 0.012, hw), V2(Ri, hw * 0.9));
    const g = new THREE.LatheGeometry(pts, 36); g.rotateZ(Math.PI / 2); return (wkTyreCache[key] = g);
  }
  // a spoke: a tapered bar from radius r0 to r1 (off slides the outer end sideways, dish pushes it outwards), front face at xf
  function wkSpoke(r0, r1, w0, w1, d, xf, ang, off, dish){
    const s = new THREE.Shape(); off = off || 0;
    s.moveTo(-w0 / 2, r0); s.lineTo(-w1 / 2 + off, r1); s.lineTo(w1 / 2 + off, r1); s.lineTo(w0 / 2, r0);
    const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(xf - d, 0, 0);
    if (dish){ const p = g.attributes.position; for (let i = 0; i < p.count; i++){ const r = Math.hypot(p.getY(i), p.getZ(i)); p.setX(i, p.getX(i) + dish * clamp((r - r0) / (r1 - r0), 0, 1)); } g.computeVertexNormals(); }
    return g.rotateX(ang);
  }
  const wkRing = (r0, r1, x) => new THREE.RingGeometry(r0, r1, 36, 1).rotateY(Math.PI / 2).translate(x, 0, 0);
  const wkDisc = (r, d, x, seg) => new THREE.CylinderGeometry(r, r, d, seg || 28).rotateZ(Math.PI / 2).translate(x, 0, 0);
  // a lathe around the wheel axis, faces both ways so it shows from inside and out: pts are [radius, x]
  function wkLathe(pts, seg){ const a = pts.map(([r, x]) => V2(r, -x)), g1 = new THREE.LatheGeometry(a, seg || 36), g2 = new THREE.LatheGeometry(a.slice().reverse(), seg || 36); g1.rotateZ(Math.PI / 2); g2.rotateZ(Math.PI / 2); return [g1, g2]; }
  function wkWheelGeo(style, Ri, hw){
    const key = style + '|' + Ri + '|' + hw; if (wkRimCache[key]) return wkRimCache[key];
    const rim = [], dark = [], chrome = [], Rr = Ri + 0.006, rO = Rr - 0.008, xf = hw * 0.72, xl = hw * 0.9, k = Rr / 0.256, around = (n, f) => { for (let i = 0; i < n; i++) f(i / n * Math.PI * 2, i); };
    const lugs = (n, r, x) => around(n, a => chrome.push(wkDisc(0.012, 0.022, x, 8).translate(0, r, 0).rotateX(a + 0.3)));
    rim.push(...wkLathe([[Rr, -hw * 0.82], [Rr, xl]]));          // the barrel
    dark.push(wkDisc(Rr - 0.004, 0.01, -0.01));                     // dark backing, so you see shadow between the spokes
    const lip = col => col.push(new THREE.TorusGeometry(Rr - 0.004, 0.011, 6, 40).rotateY(Math.PI / 2).translate(xl, 0, 0));
    const hub = (r, cap) => { rim.push(wkDisc(r, 0.04, xf - 0.012)); (cap || chrome).push(wkDisc(0.045 * k, 0.02, xf + 0.01)); };
    if (style === 'stock'){ around(7, a => { rim.push(wkSpoke(0.05, 0.15 * k, 0.036, 0.03, 0.034, xf - 0.01, a)); for (const o of [-0.042, 0.042]) rim.push(wkSpoke(0.135 * k, rO, 0.02, 0.024, 0.03, xf - 0.012, a, o * k, 0.014)); }); hub(0.068); lugs(5, 0.05, xf); lip(chrome); }
    else if (style === 'five'){ around(5, a => rim.push(wkSpoke(0.06, rO, 0.075, 0.13 * k, 0.04, xf - 0.025, a, 0, 0.028))); hub(0.075, rim); lugs(5, 0.05, xf); lip(rim); }
    else if (style === 'split'){ around(5, a => { for (const o of [-0.12, 0.12]) rim.push(wkSpoke(0.06, rO, 0.03, 0.046 * k, 0.035, xf - 0.015, a + o, 0, 0.02)); }); hub(0.075); lip(rim); }
    else if (style === 'mesh'){
      around(16, a => { rim.push(wkSpoke(0.07, rO - 0.01, 0.014, 0.014, 0.022, xf - 0.004, a, 0.06)); rim.push(wkSpoke(0.07, rO - 0.01, 0.014, 0.014, 0.022, xf - 0.016, a, -0.06)); });
      rim.push(wkRing(rO - 0.024, rO + 0.004, xf + 0.002)); hub(0.08); lugs(5, 0.052, xf); lip(chrome);
    }
    else if (style === 'dish'){
      rim.push(wkDisc(rO, 0.02, xf - 0.01, 36)); around(8, a => dark.push(wkDisc(0.034 * k, 0.024, xf - 0.009, 12).translate(0, 0.165 * k, 0).rotateX(a)));
      chrome.push(wkDisc(0.05 * k, 0.02, xf + 0.008)); lugs(5, 0.075 * k, xf); lip(chrome);
    }
    else if (style === 'deep'){
      const rd = Rr * 0.74, xd = hw * 0.22;
      chrome.push(wkRing(rd, Rr, xl), ...wkLathe([[rd, xd], [rd, xl]]));
      around(6, a => rim.push(wkSpoke(0.07, rd + 0.004, 0.034, 0.05, 0.03, xd + 0.03, a))); rim.push(wkDisc(0.075, 0.04, xd + 0.01)); chrome.push(wkDisc(0.045, 0.02, xd + 0.035)); lip(chrome);
    }
    else if (style === 'turbine'){
      const bl = rO - 0.11; around(14, a => rim.push(new THREE.BoxGeometry(0.045, bl, 0.014).rotateY(0.65).translate(xf - 0.022, 0.1 + bl / 2, 0).rotateX(a)));
      rim.push(wkRing(rO - 0.02, rO + 0.004, xf), wkDisc(0.105, 0.03, xf - 0.012, 24)); chrome.push(wkDisc(0.045, 0.02, xf + 0.006)); lip(rim);
    }
    else if (style === 'steel'){
      rim.push(...wkLathe([[0.05, xf + 0.004], [0.11, xf + 0.004], [0.13 * k, xf - 0.024], [rO - 0.01, xf - 0.03], [Rr - 0.002, xl - 0.015]]));
      around(6, a => dark.push(new THREE.BoxGeometry(0.01, 0.05 * k, 0.032).translate(xf - 0.025, 0.17 * k, 0).rotateX(a)));
      lugs(5, 0.078, xf + 0.004); chrome.push(wkDisc(0.042, 0.03, xf + 0.012));
    }
    else if (style === 'rally'){ around(6, a => rim.push(wkSpoke(0.085, rO - 0.03, 0.062, 0.072 * k, 0.045, xf, a, 0, 0.015))); rim.push(wkRing(rO - 0.048, rO + 0.004, xf + 0.012), wkDisc(0.095, 0.05, xf - 0.01)); lugs(6, 0.065, xf + 0.012); dark.push(wkDisc(0.04, 0.02, xf + 0.02)); }
    else if (style === 'y'){ around(5, a => { rim.push(wkSpoke(0.06, 0.15 * k, 0.046, 0.04, 0.035, xf, a)); for (const o of [-0.055, 0.055]) rim.push(wkSpoke(0.135 * k, rO, 0.03, 0.034, 0.032, xf - 0.003, a, o * k)); }); hub(0.075); lip(rim); }
    else if (style === 'multi'){ around(20, a => rim.push(wkSpoke(0.06, rO, 0.016, 0.024, 0.03, xf - 0.022, a, 0, 0.024))); hub(0.07); lugs(5, 0.05, xf - 0.004); lip(chrome); }
    else if (style === 'aero'){
      rim.push(...wkLathe([[0.001, xf + 0.014], [0.1, xf + 0.01], [0.18 * k, xf + 0.0], [rO + 0.004, xf - 0.012]]));
      around(5, a => dark.push(new THREE.BoxGeometry(0.008, 0.1 * k, 0.02).rotateX(0.5).translate(xf + 0.002, 0.18 * k, 0).rotateX(a))); chrome.push(wkDisc(0.042, 0.02, xf + 0.018)); lip(rim);
    }
    else if (style === 'blade'){ around(3, a => rim.push(wkSpoke(0.07, rO, 0.09, 0.075, 0.04, xf, a, 0.11 * k, 0.02))); rim.push(wkRing(rO - 0.022, rO + 0.004, xf + 0.012)); hub(0.085); lip(rim); }
    const W2 = list => list.length ? weld(list.map(g => g.index ? g.toNonIndexed() : g)) : null;
    return (wkRimCache[key] = { tire: wkTyreGeo(Ri, hw), rim: W2(rim), dark: W2(dark), chrome: W2(chrome), deep: style === 'deep' });
  }
  const wkSharedGeo = new Set([tireGeo, rimGeo, rimFaceGeo, lipGeo, capGeo, discGeo, spokeGeo]);
  function wkWheels(...a){ return api.wkWheels.apply(this, a); }   // wrappable: wrap('wkWheels', next => …)
  function wkWheelsBase(g, D, f, rimCol){
    const ud = g.userData, T = wkSt('tyre', f.tyre)[3], G = wkWheelGeo(f.rim || 'stock', T.Ri, T.hw), rm = wkRimMat(f.rc, rimCol), track = f.arch === 'wide' ? 0.06 : f.arch === 'flare' ? 0.03 : 0;
    for (const wh of ud.wheels){
      const p = wh.pivot, sx = Math.sign(p.position.x) || 1, k0 = p.scale.y, fx = Math.abs(p.position.x) + 0.15 * k0, spin = wh.spin;
      for (const m of spin.children.slice()){ spin.remove(m); if (m.geometry && !wkSharedGeo.has(m.geometry)) m.geometry.dispose(); }
      const mk = (geo, mat, x) => { const m = new THREE.Mesh(geo, mat); m.scale.x = sx; m.position.x = (x || 0) * sx; m.castShadow = mat === tireMat; spin.add(m); return m; };
      mk(G.tire, ud.hotTire || tireMat); if (G.rim) mk(G.rim, rm); if (G.dark) mk(G.dark, trimMat); if (G.chrome) mk(G.chrome, chromeMat); mk(discGeo, discMat2, 0.035);
      for (const c of p.children) if (c !== spin){ c.position.x = sx * (G.deep ? 0.035 : 0.075); c.position.y = 0.12 * T.Ri / 0.25; }
      const K = k0 * T.K; p.scale.setScalar(K); wh.baseY = D.WRk * T.K; p.position.y = wh.baseY; p.position.x = sx * (fx + track - T.hw * K);
    }
    if (T.K !== 1 || ud.wheelR) ud.wheelR = D.WRk * T.K;
    return (T.K - 1) * D.WRk;
  }
  // build the kit onto a car makeCar has just made (it is still at the origin, so its own space is the world's)
  function wkDress(g, spec, f, opts){
    const ud = g.userData, bodyG = ud.bodyG; if (!bodyG || !ud.body || !ud.wheels) return;
    const D = wkDims(spec); g.updateMatrixWorld(true);
    const Mw = g.matrixWorld, inv = Mw.clone().invert(), rc = new THREE.Raycaster(), O = new THREE.Vector3(), Dv = new THREE.Vector3(), probes = [ud.body, ud.roof, ud.cabin].filter(Boolean);
    const ray = (ox, oy, oz, dx, dy, dz, objs) => { rc.set(O.set(ox, oy, oz).applyMatrix4(Mw), Dv.set(dx, dy, dz).transformDirection(Mw)); rc.far = 12; const h = rc.intersectObjects(objs || probes, false)[0]; return h ? h.point.clone().applyMatrix4(inv) : null; };
    const top = (x, z, objs) => { const p = ray(x, D.t + 4, z, 0, -1, 0, objs); return p ? p.y : null; };
    const L = { paint: [], carbon: [], dark: [], chrome: [], lamp: [], tail: [] }, add = (k, geo, ...a) => L[k].push(wkPart(geo, ...a));
    wkBody(g, spec, f, D, ray, top, add);
    // weld each kind into the car's own mesh of that material (or one new mesh), so the kit costs almost no draw calls
    const keep = [ud.body, ud.roof, ud.cabin];
    const into = (list, mat) => { if (!list.length || !mat) return;
      const ex = bodyG.children.find(m => m.isMesh && m.material === mat && !keep.includes(m) && !m.userData.eStk);
      if (ex){ const old = ex.geometry; ex.geometry = weld([old, ...list]); if (!wkSharedGeo.has(old)) old.dispose(); }
      else { const m = new THREE.Mesh(weld(list), mat); m.castShadow = true; m.receiveShadow = true; m.userData.wkKit = true; bodyG.add(m); } };
    into(L.paint, ud.bodyMat); into(L.carbon, wkCarbon); into(L.dark, trimMat); into(L.chrome, chromeMat); into(L.lamp, lampMat); into(L.tail, ud.tail);
    let lift = 0;
    if (f.rim || f.tyre || f.rc || f.arch) lift = wkWheels(g, D, f, opts && opts.rim);
    ud.ride = (f.ride ? wkSt('ride', f.ride)[3] : 0) + lift; bodyG.position.y = ud.ride;
    ud.wkSmoke = f.smoke && f.smoke !== 'stock' ? f.smoke : null; ud.wkFit = f;
  }
  // makeCar builds your car with its kit whenever wkNext names it (set just around equipCurrent and the showroom)

    wrap('makeCar', _wkMake => function(spec, color, kind, target, opts){
      const K = game.wkNext;
      if (!K || !spec || spec.id !== K.id || (kind !== 'player' && kind !== 'show') || !wkFits(spec)) return _wkMake(spec, color, kind, target, opts);
      game.wkNext = null;
      const g = _wkMake(wkStrip(spec, K.f), color, kind, target, opts);
      try { wkDress(g, spec, K.f, opts); } catch (e){ console.warn('kit', e); }
      return g;
    });
  const wkReq = id => { const f = wkFit(id); return Object.keys(f).length ? { id, f } : null; };
  wrap('equipCurrent', _wkEq => function(...a){ game.wkNext = wkReq(game.save.current); try { return _wkEq(...a); } finally { game.wkNext = null; } });
  wrap('rebuildShowCar', _wkRs => function(){ const id = game.showId || game.save.current; if (wkPrev && wkPrev.id !== id) wkPrev = null;
      game.wkNext = game.save.owned.includes(id) ? wkReq(id) : null; try { return _wkRs(); } finally { game.wkNext = null; } });
  wrap('closeGarage', _wkCg => function(){ wkPrev = null; return _wkCg(); });

  // ---------- coloured tyre smoke (your own car's tyres only; wet roads, dirt and sand keep their own spray and dust) ----------
  const wkSmokeC = new THREE.Color(), wkWhite = new THREE.Color(1, 1, 1);

    wrap('tyrePuff', _wkPuff => function(x, z, k, hard){
      const ud = game.player && game.player.mesh && game.player.mesh.userData, sm = hard && game.player.owned && ud && ud.wkSmoke;
      const s = sm && (game.player.surf || SURF.road);
      if (!sm || s !== SURF.road || game.player.onWater || LG.wetAmt() > 0.3) return _wkPuff(x, z, k, hard);
      const S = WK_SLOTS.smoke.st.find(q => q[0] === sm); if (!S) return _wkPuff(x, z, k, hard);
      if (S[3] === 'rb') wkSmokeC.setHSL((game.time * 0.9 + Math.random() * 0.12) % 1, 0.95, 0.6);
      else wkSmokeC.setHex(SET.cb && S[0] === 'red' ? 0xffa000 : S[3]);
      wkSmokeC.lerp(wkWhite, 0.28);   // a little milky, like real coloured smoke, so the road behind stays easy to read
      const j = () => Math.random() - 0.5, gy = game.player.gy || 0;
      LG.PX.emit(x, gy + 0.4, z, j() * 1.6 - game.player.vx * 0.05, 0.4, j() * 1.6 - game.player.vz * 0.05, 1.7 + Math.random() * 0.5, 0.8, 5.5, wkSmokeC.r, wkSmokeC.g, wkSmokeC.b, 0.48 * k, 1.2, 1);
    });

  // ---------- saves: parts you own on either device are kept when two saves meet ----------
  wrap('mergeSaves', _wkMs => function(a, b){ const m = _wkMs(a, b), A = a.kit || {}, B = b.kit || {}, newer = (b.t || 0) > (a.t || 0) ? B : A;
      if (!a.kit && !b.kit) return m; m.kit = {};
      for (const id of new Set([...Object.keys(A), ...Object.keys(B)])){ const x = A[id] || { f: {}, o: [] }, y = B[id] || { f: {}, o: [] };
        m.kit[id] = { f: Object.assign({}, (newer[id] || x).f), o: [...new Set([...(x.o || []), ...(y.o || [])])] }; }
      return m; });
  // the car meet notices a kit (group S)
  function wkRate(...a){ return api.wkRate.apply(this, a); }   // wrappable: wrap('wkRate', next => …)
  function wkRateBase(id){
    const K = wkOf(id); if (!K) return null; const n = Object.keys(K.f).filter(k => k !== 'rc' && k !== 'ride').length;
    return n >= 5 ? [0.8, 'That body kit is WILD 🔥'] : n >= 3 ? [0.5, 'Love the kit and the wheels!'] : n >= 1 ? [0.25, K.f.rim ? 'Those rims though 👌' : 'Nice parts on it!'] : null;
  }

  // ---------- garage: Body kit and Wheels tabs (try a part on before you buy it) ----------
  eGar.querySelector('.eTabs').insertAdjacentHTML('beforeend', '<button class="btn" data-etab="kit">Body kit</button><button class="btn" data-etab="wheels">Wheels</button>');
  const wkHex = n => '#' + (n >>> 0).toString(16).padStart(6, '0');
  function wkStatsHTML(id){
    const spec = specOf(id), now = statsFor({ spec, owned: true }), pv = wkPrev;
    if (pv) wkPrev = null; else wkOff = true;
    const base = statsFor({ spec, owned: true }); wkPrev = pv; wkOff = false;
    const hand = st => ((st.grip + (st.handK || 0)) / 11 + st.turn / 2.7) / 2 * 10;
    return `<div class="ePrev"><div>${clsBadge(perfIndex(now), true)}<small>${pv ? 'now' : 'no parts'} ${perfIndex(base)}</small></div><div class="eBars">
    ${statRow('Top speed', now.max, base.max, 110, v => Math.round(v * 3.6))}${statRow('Acceleration', now.accel, base.accel, 46, v => Math.round(v / 4.6 * 10) / 10)}${statRow('Handling', hand(now), hand(base), 12, v => Math.round(v * 10) / 10)}</div></div>`;
  }
  function wkPanel(){
    const id = game.showId || game.save.current, spec = specOf(id), tab = game.eTab;
    if (!game.save.owned.includes(id)) return `<p class="eNote">Buy the ${spec.name} to fit parts.</p>`;
    if (!wkFits(spec)) return `<p class="eNote">Body kits and wheels fit cars only. Pick a car in the list.</p>`;
    const saved = (wkOf(id) || { f: {} }).f;
    let h = `<div class="eHead">${tab === 'kit' ? 'Body kit' : 'Wheels'} · ${spec.name}</div>${wkStatsHTML(id)}`;
    if (wkPrev && wkPrev.id === id && WK_SLOTS[wkPrev.k].tab === tab && !wkOwns(id, wkPrev.k, wkPrev.v)){
      const S = wkSt(wkPrev.k, wkPrev.v), can = game.cash >= S[2];
      h += `<div class="wkBuy"><b>${WK_SLOTS[wkPrev.k].name}: ${S[1]}</b><button class="btn${can ? ' primary' : ''}" data-wkbuy ${can ? '' : 'disabled'}>${can ? 'Buy ' + fmtR(S[2]) : 'Need ' + fmtR(S[2])}</button><button class="btn" data-wkback>Take off</button></div>`;
    } else h += `<p class="eNote">Tap a part to try it on. You only pay when you buy it.</p>`;
    for (const k in WK_SLOTS){
      const SL = WK_SLOTS[k]; if (SL.tab !== tab) continue;
      const cur = saved[k] || WK_DEF(k);
      h += `<div class="wkRow"><span class="eLab">${SL.name}</span><div class="eRow">` + SL.st.map(([v, name, price, x]) => {
        const fitted = cur === v, trying = wkPrev && wkPrev.id === id && wkPrev.k === k && wkPrev.v === v, own = wkOwns(id, k, v);
        const dot = (k === 'rc' || k === 'smoke') ? `<i class="wkDot${x === 'rb' ? ' rb' : ''}" style="${x === 'rb' || x == null ? '' : 'background:' + wkHex(SET.cb && v === 'red' && k === 'smoke' ? 0xffa000 : x)}"></i>` : '';
        return `<button class="eChip${fitted ? ' on' : ''}${trying ? ' wkTry' : ''}" data-wk="${k}" data-wv="${v}" aria-pressed="${fitted}">${dot}${name}${!own && price ? `<small>${fmtR(price)}</small>` : own && !fitted && v !== WK_DEF(k) && !SL.free ? '<small>✓</small>' : ''}</button>`;
      }).join('') + '</div></div>';
    }
    return h;
  }

    wrap('renderETab', _wkRT => function(){
      if (game.eTab !== 'kit' && game.eTab !== 'wheels'){ if (wkPrev){ wkPrev = null; rebuildShowCar(); return; } return _wkRT(); }
      const box = $('eTabBox'); if (!box) return; box.hidden = false; decorateGarage(); box.innerHTML = wkPanel();
    });
  // a fitted part goes on the showroom car and on the car you are driving
  function wkApply(id){ rebuildShowCar(); if (game.mode && game.player && game.player.owned && !game.onFoot && game.player.spec.id === id) equipCurrent(); }
  function wkPick(id, k, v){
    if (!wkFits(specOf(id)) || !game.save.owned.includes(id)) return;
    if (wkOwns(id, k, v)){
      const K = wkSave(id); if (v === WK_DEF(k)) delete K.f[k]; else K.f[k] = v;
      wkPrev = null; persist(); wkApply(id); blip(880, .06, 'triangle');
    } else { wkPrev = { id, k, v }; rebuildShowCar(); blip(660, .05, 'triangle'); }
  }
  function wkBuy(id){
    const p = wkPrev; if (!p || p.id !== id) return; const S = wkSt(p.k, p.v);
    if (game.cash < S[2]){ banner('', 'Not enough cash yet'); return; }
    addCash(-S[2]); const K = wkSave(id); if (!K.o.includes(p.k + '.' + p.v)) K.o.push(p.k + '.' + p.v); K.f[p.k] = p.v;
    ST.kitParts = (ST.kitParts || 0) + 1; wkPrev = null; persist(); wkApply(id); blip(990, .2, 'triangle');
    gameEvent('kit', { car: id, slot: p.k, style: p.v });
  }
  eGar.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return; const id = game.showId || game.save.current;
    if (b.dataset.wk){ wkPick(id, b.dataset.wk, b.dataset.wv); return; }
    if (b.dataset.wkbuy !== undefined){ wkBuy(id); return; }
    if (b.dataset.wkback !== undefined){ wkPrev = null; rebuildShowCar(); blip(500, .05, 'triangle'); }
  });
}
