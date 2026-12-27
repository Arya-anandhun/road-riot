// @ts-nocheck — same style as ./index.ts
import { nozzleKit } from './nozzle';
import { brakeKit } from './braking';
import { bodyShapes, onSkin, top, bot, ENGX } from './fighter-body';
import { DECAL, FINX, decalTex, paintOf, paintShop, skinTex } from './fighter-paint';
import { L as LG, provide } from '@core';
import { loft, wing, secAt, secSpan, hinged, mirrorX, planUV } from '../../vehicles/aircraft/shapes';

/* ================= the Storm Hawk X-9: an original twin-engine stealth fighter =================
   A body with sharp side edges (./fighter-body.ts), slanted side intakes, wide wings with clipped tips and moving flaps and
   ailerons, all-moving tail planes, two leaning tail fins with rudders, a dark one-piece canopy with an ejection seat and a
   pilot (while you fly it), two petal nozzles (./nozzle.ts), and landing gear with doors that fold away. The skin and the
   paint jobs are in ./fighter-paint.ts. The shapes are made once and shared by every jet in the world. */
export function fighterKit(X){
  const { GFX_HIGH, game, HDR, chromeMat, tireMat, navRed, navGreen, strobeMat, lampMat, bakeGroup, addAfterburner, V2, nitroU, glowTex } = X;
  const HI = !!GFX_HIGH, V3 = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, XS = [ENGX, -ENGX], BODY = bodyShapes(HI);

  /* ---- shapes: wings, tail planes and fins are rows of { how far out, height, front edge, length, thickness } ---- */
  const WY = 0.04, WG = [{ x: 1.45, y: WY, z: 2.28, c: 6.02, th: 0.27 }, { x: 5.3, y: WY - 0.03, z: -1.36, c: 1.36, th: 0.07 }, { x: 5.55, y: WY - 0.03, z: -1.82, c: 0.8, th: 0.03 }];
  const HG = 0.79, wingMain = wing(WG, 0, HG), pcs = [[1.45, 1.92], [5.13, 5.55]].map(([a, b]) => wing(secSpan(WG, a, b), HG, 1));
  const hp = (secs, x, f) => { const s = secAt(secs, x); return V3(s.x, s.y, s.z - s.c * f); };
  const flapG = wing(secSpan(WG, 1.95, 3.5), HG + 0.004, 1), ailG = wing(secSpan(WG, 3.54, 5.1), HG + 0.004, 1);
  const TP = [{ x: 1.5, y: 0.02, z: -4.72, c: 3.2, th: 0.13 }, { x: 3.62, y: 0.0, z: -6.36, c: 1.22, th: 0.05 }, { x: 3.95, y: 0.0, z: -6.84, c: 0.5, th: 0.02 }], TPZ = -6.2, TPX = 1.6;
  const FN = [{ x: 0, y: 0, z: -2.75, c: 3.3, th: 0.17 }, { x: 1.95, y: 0, z: -4.5, c: 1.62, th: 0.08 }, { x: 2.2, y: 0, z: -4.86, c: 1.1, th: 0.03 }], CANT = 0.47, FX = 1.2, FY = 0.24;
  const finUV = g => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) + FINX / 16); return g; };   // the fins have their own part of the picture
  const tailG = wing(TP), finG = finUV(wing(secSpan(FN, 0, 1.85), 0, 0.72)), finTip = finUV(wing(secSpan(FN, 1.85, 2.2))), finRoot = finUV(wing(secSpan(FN, 0, 0.3), 0.72, 1)), rudG = finUV(wing(secSpan(FN, 0.32, 1.83), 0.725, 1));
  // how high the top (e = 1) or bottom (e = -1) of a wing is
  const foil = f => 5 * (0.2969 * Math.sqrt(f) - 0.126 * f - 0.3516 * f * f + 0.2843 * f ** 3 - 0.1036 * f ** 4), onWing = (secs, e) => (x, z) => { const s = secAt(secs, Math.abs(x)); return s.y + e * s.th * 0.5 * foil(Math.min(1, Math.max(0, (s.z - z) / s.c))); };
  // flat pointed booms beside the engines carry the tail planes; a small one closes the gap between the nozzles
  const boom = loft([[-2.9, 1.42, 0.12, 0.05], [-4.0, 1.44, 0.3, 0.13], [-5.4, 1.44, 0.34, 0.15], [-6.6, 1.47, 0.3, 0.12], [-7.35, 1.5, 0.2, 0.06], [-7.72, 1.54, 0.03, 0.012]].map(([z, x, w, t]) => ({ z, x, y: 0.03, w, t, b: t, n: 1.45 })), HI ? 24 : 16);
  const sting = loft([[-5.6, 0.18, 0.16], [-6.6, 0.17, 0.13], [-7.2, 0.12, 0.06], [-7.45, 0.03, 0.012]].map(([z, w, t]) => ({ z, y: 0, w, t, b: t, n: 1.6 })), 16);
  const bubble = loft(BODY.canopy, HI ? 52 : 32);
  const hoop = (z, r, k = 1) => { const h = BODY.hump(z), g = new THREE.TorusGeometry(1, r, 8, 34, PI); g.scale(h.w * k, h.t * k, 1); g.translate(0, h.y, z); return g; };
  const tyre = (() => { const p = [[0.15, -0.1], [0.24, -0.115], [0.285, -0.09], [0.3, -0.045], [0.3, 0.045], [0.285, 0.09], [0.24, 0.115], [0.15, 0.1]].map(([r, y]) => V2(r, y)); return new THREE.LatheGeometry(p, 26).rotateZ(PI / 2); })();
  const hub = (() => { const p = [[0.0, -0.075], [0.06, -0.09], [0.07, -0.06], [0.14, -0.05], [0.155, -0.1], [0.155, 0.1], [0.14, 0.05], [0.07, 0.06], [0.06, 0.09], [0, 0.075]].map(([r, y]) => V2(r, y)); return new THREE.LatheGeometry(p, 20).rotateZ(PI / 2); })();
  const cyl = (r0, r1, l, n = 12) => new THREE.CylinderGeometry(r0, r1, l, n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c);


  /* ---- materials ---- */
  const std = (color, metalness, roughness, o) => new THREE.MeshStandardMaterial(Object.assign({ color, metalness, roughness, envMap: game.envMap }, o));
  const dark = std(0x1d1f24, 0.55, 0.42), black = std(0x0b0c0e, 0.1, 0.85), alu = std(0xc4c8ce, 0.85, 0.32), wellW = std(0xe6e8ea, 0.1, 0.6), cloth = std(0x3c4632, 0, 0.95), strap = std(0x20242a, 0, 0.9), helmet = std(0xd9dce0, 0.1, 0.35), visor = std(0x14100a, 0.9, 0.08), yellow = std(0xf2c230, 0, 0.6), warm = std(0x3a2f2a, 0.8, 0.4);
  const NOZ = nozzleKit({ HI, HDR, std, nitroU });
  const BRK = brakeKit({ dark, black, alu, top, xs: XS });   // the air brake and the reverse-thrust doors
  const inside = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.85, side: THREE.DoubleSide });
  const screenM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.75, 0.42) }), hudGlass = new THREE.MeshStandardMaterial({ color: 0x7affc0, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.2, depthWrite: false });
  const glass = std(0x4a6486, 0.92, 0.04, { envMapIntensity: 1.5, transparent: true, opacity: 0.86, depthWrite: false });   // dark blue-black glass, like polished stone
  const skinPic = skinTex(HI, { WG, TP, FN, HG, sill: BODY.sill }), decalPic = decalTex(), SHOP = paintShop(); provide({ jetPaint: SHOP });

  /* ---- night lights: thin glowing strips on the skin, and a soft halo round every lamp when it is dark ---- */
  const stripM = new THREE.MeshBasicMaterial({ color: 0x9aa58a }), haloM = new THREE.PointsMaterial({ size: 1, map: glowTex, vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }), DAY = new THREE.Color(0.36, 0.4, 0.34), GLOW = new THREE.Color(0.55, 1, 0.45).multiplyScalar(0.7 + HDR * 0.35);
  const SKY = new THREE.Color(0.22, 0.25, 0.3);   // daylight from the sky and the sea reaches the shaded side too
  const glowUp = M => { const n = Math.min(1, Math.max(0, game.darkness * 1.6 - 0.35)); M.skin.emissiveIntensity = M.fin.emissiveIntensity = 1 - n * 0.45; stripM.color.copy(DAY).lerp(GLOW, n); haloM.opacity = n * 0.6; };
  const join = list => { const G = list.map(g => g.index ? g.toNonIndexed() : g), out = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) out.setAttribute(k, new THREE.Float32BufferAttribute(G.flatMap(g => Array.from(g.attributes[k].array)), k === 'uv' ? 2 : 3)); return out; };
  const finM4 = s => new THREE.Matrix4().compose(V3(s * FX, FY, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, s * (PI / 2 - CANT))), V3(1, 1, 1));   // from a fin's own space to the jet's
  const strips = join([-1, 1].flatMap(s => [onSkin(top, s * 0.6, 4.35, 0.075, 0.85, undefined, { turn: s * 0.1, lift: 0.006 }), onSkin(top, s * 1.5, 0.35, 0.075, 1.0, undefined, { lift: 0.006 }), onSkin(onWing(WG, 1), s * 5.28, -1.98, 0.06, 0.62, undefined, { lift: 0.006 }), onSkin(onWing(WG, -1), s * 5.28, -1.98, 0.06, 0.62, undefined, { lift: 0.006, down: true }),
    ...[1, -1].map(e => onSkin(onWing(FN.map(q => ({ ...q })), e), s * 1.28, -5.02, 0.075, 0.95, undefined, { lift: 0.006, down: e < 0 }).applyMatrix4(finM4(s)))]));
  const TIP = V3(2.16, 0, -5.9).applyMatrix4(finM4(1)), lamps = [[5.53, WY - 0.03, -2.1, 1, 0.08, 0.14], [-5.53, WY - 0.03, -2.1, 0.1, 1, 0.3], [0, 0, -7.5, 0.9, 0.9, 1]];
  const haloG = new THREE.BufferGeometry(); haloG.setAttribute('position', new THREE.Float32BufferAttribute(lamps.flatMap(l => l.slice(0, 3)), 3)); haloG.setAttribute('color', new THREE.Float32BufferAttribute(lamps.flatMap(l => l.slice(3)), 3));
  const flashM = new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false });

  /* ---- one missile, painted per point so it is a single draw: a dark glass nose, a yellow and a brown ring, eight fins ---- */
  const missileG = (() => {
    const list = [], c = new THREE.Color(), put = (g, col, x, y, z, rz = 0) => { g = (g.index ? g.toNonIndexed() : g).rotateZ(rz).translate(x, y, z); c.setHex(col); const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); list.push(g); }, tube = (a, b, l, n = 18) => cyl(a, b, l, n).rotateX(PI / 2);
    put(tube(0.078, 0.078, 2.2), 0xd6d9de, 0, 0, 0); put(new THREE.SphereGeometry(0.078, 16, 10).scale(1, 1, 2.2), 0x1a1d24, 0, 0, 1.1); put(tube(0.08, 0.08, 0.05), 0xe8b820, 0, 0, 0.62); put(tube(0.08, 0.08, 0.05), 0x6b3f22, 0, 0, -0.4); put(tube(0.055, 0.065, 0.1, 14), 0x101114, 0, 0, -1.14);
    for (const [z, w, l, sw] of [[0.72, 0.13, 0.26, 0.16], [-0.86, 0.2, 0.42, 0.2]]) for (let i = 0; i < 4; i++){ const g = box(w, 0.014, l), p = g.attributes.position; for (let j = 0; j < p.count; j++) if (p.getX(j) > 0) p.setZ(j, p.getZ(j) > 0 ? p.getZ(j) - sw : p.getZ(j)); put(g.translate(0.07 + w / 2, 0, 0), 0xb4b9c0, 0, 0, z, PI / 4 + i * PI / 2); }
    const out = join(list); out.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(g => Array.from(g.attributes.color.array)), 3)); return out;
  })(), missileM = std(0xffffff, 0.25, 0.42, { vertexColors: true });

  // a jet's own colours: skin, fins, accent and letters. wear() changes them all at once
  const letterM = () => new THREE.MeshStandardMaterial({ map: decalPic, transparent: true, opacity: 0.9, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: 0.6 });
  // satin metal: when the sun hits a whole flat wing at once, this keeps the flash bright but not a plain white blob
  const skinM = () => { const m = std(0xffffff, 0.6, 1, { ...skinPic, bumpScale: 0.7, emissiveMap: skinPic.map });
    m.onBeforeCompile = q => { q.fragmentShader = q.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight /= 1.0 + max(0.0, max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)) - 0.7) * 0.7;\n#include <opaque_fragment>'); }; m.customProgramCacheKey = () => 'jetSkin'; return m; };
  const jetMats = () => ({ skin: skinM(), fin: skinM(), acc: std(0xffffff, 0.45, 0.4), mark: letterM(), markF: letterM() });
  function wear(ud, p){
    const M = ud.mats; ud.paint = p.id; M.skin.color.setHex(p.main); M.fin.color.setHex(p.fin); M.acc.color.setHex(p.accent); M.mark.color.setHex(p.mark); M.markF.color.setHex(p.finMark || p.main);
    for (const m of [M.skin, M.fin]){ m.metalness = p.metal; m.roughness = HI ? p.rough : p.rough * 0.48; m.envMapIntensity = p.env; m.emissive.copy(m.color).multiply(SKY); } M.acc.roughness = Math.min(0.7, p.rough * 0.42);
  }
  const DECALS = [-1, 1].flatMap(s => { const w = onWing(WG, 1);
    return [onSkin(w, s * 3.15, -0.95, 0.95, 0.95, DECAL.hawk), onSkin(w, s * 4.2, -1.72, 0.76, 0.38, DECAL.num), onSkin(w, s * 2.5, 0.35, 0.62, 0.124, DECAL.step, { turn: s * -0.76, n: 3 }), onSkin(top, s * 1.36, 1.55, 0.26, 0.24, DECAL.tri), onSkin(top, s * 0.72, 3.65, 0.24, 0.22, DECAL.tri),
    ]; });
  // the letters on the tails: they run along the fin and read the right way round from both sides
  const FINLET = [-1, 1].flatMap(s => [1, -1].map(e => { const g = onSkin(onWing(FN, e), s * 0.82, -4.55, 0.55, 1.1, DECAL.x9, { n: 5, down: e < 0 }), u = g.attributes.uv, [a, b, c, d] = DECAL.x9; for (let i = 0; i < u.count; i++){ const p = (u.getX(i) - a) / (c - a), q = (u.getY(i) - b) / (d - b); u.setXY(i, a + (c - a) * (e * s > 0 ? q : 1 - q), b + (d - b) * (s > 0 ? 1 - p : p)); } return g.applyMatrix4(finM4(s)); }));

  let first = null;   // the first jet's joined-up shapes: the others use the same ones, so eleven jets take the memory of one
  function shareShapes(g){ const L = []; g.traverse(o => { if (o.isMesh) L.push(o); }); if (!first){ first = L.map(o => o.geometry); return; } L.forEach((o, i) => { const f = first[i]; if (f && f !== o.geometry && f.attributes.position.count === o.geometry.attributes.position.count){ o.geometry.dispose(); o.geometry = f; } }); }

  function make(paint, accent){
    const g = new THREE.Group(); g.rotation.order = 'YXZ'; const mats = jetMats(), { skin, fin: finM, acc, mark, markF } = mats;
    const add = (geo, mat, x, y, z, parent, sh) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = sh !== false; m.receiveShadow = true; (parent || g).add(m); return m; };
    for (const q of [...BODY.skins, BODY.lip, sting]) add(q, skin); add(BODY.dark, inside, 0, 0, 0, g, false); add(BODY.wall, dark, 0, 0, 0, g, false);
    for (const q of DECALS) add(q, mark, 0, 0, 0, g, false); for (const q of FINLET) add(q, markF, 0, 0, 0, g, false);
    // the air-data probe, blade antennas, small sensor windows, and the round window under the nose that looks for targets
    add(cyl(0.006, 0.014, 0.5, 6).rotateX(PI / 2), alu, 0, -0.1, 8.18, g, false); add(box(0.022, 0.15, 0.3), dark, 0, top(0, -1.3) + 0.05, -1.3, g, false); add(box(0.022, 0.14, 0.26), dark, 0, bot(0, 1.95) - 0.05, 1.95, g, false);
    add(new THREE.OctahedronGeometry(0.17, 1), visor, 0, bot(0, 5.7) + 0.02, 5.7, g, false).scale.set(1, 0.75, 1.5);
    const flaps = [], ailerons = [], tails = [], rudders = [];
    for (const s of [-1, 1]){
      const F = q => s > 0 ? q : mirrorX(q), P = v => V3(v.x * s, v.y, v.z);
      add(new THREE.SphereGeometry(0.085, 12, 8), visor, s * 0.44, 0.13, 5.85, g, false).scale.set(0.5, 0.6, 1.3);
      add(box(0.5, 0.7, 0.02), black, s * 1.35, -0.12, 1.12, g, false); add(new THREE.SphereGeometry(1, 20, 14), skin, s * 0.84, -0.14, 2.35, g, false).scale.set(0.17, 0.36, 0.95);   // a bump inside each intake keeps slow air out
      // the gun's muzzle in the left shoulder, and a vent on the right one
      if (s > 0){ add(new THREE.SphereGeometry(1, 16, 10), skin, 1.24, 0.42, 1.45, g, false).scale.set(0.15, 0.11, 0.75); add(cyl(0.055, 0.055, 0.3, 14).rotateX(PI / 2), black, 1.24, 0.46, 2.02, g, false); add(new THREE.TorusGeometry(0.056, 0.012, 6, 16), alu, 1.24, 0.46, 2.17, g, false); }
      else add(box(0.26, 0.02, 0.5), black, -1.24, top(1.24, 1.5) - 0.004, 1.5, g, false);
      add(F(wingMain), skin); for (const q of pcs) add(F(q), skin); add(F(boom), skin);
      const fl = hinged(F(flapG), skin, P(hp(WG, 1.95, HG)), P(hp(WG, 3.5, HG))), al = hinged(F(ailG), skin, P(hp(WG, 3.54, HG)), P(hp(WG, 5.1, HG))); al.userData.s = s; g.add(fl, al); flaps.push(fl); ailerons.push(al);
      // flap-track fairings under the wing
      for (const x of [2.3, 3.2, 4.4]){ const q = hp(WG, x, HG - 0.05); add(new THREE.SphereGeometry(1, 10, 8), skin, s * x, q.y - 0.08, q.z, g, false).scale.set(0.05, 0.06, 0.42); }
      const tp = new THREE.Group(); tp.position.set(s * TPX, 0.02, TPZ); tp.add(new THREE.Mesh(F(tailG).clone().translate(-s * TPX, -0.02, -TPZ), skin)); tp.children[0].castShadow = tp.children[0].receiveShadow = true; g.add(tp); tails.push(tp);
      // tail fins lean outward; a band near the tip is the jet's accent colour
      const fin = new THREE.Group(); fin.position.set(s * FX, FY, 0); fin.rotation.z = s * (PI / 2 - CANT); g.add(fin);
      add(F(finG), finM, 0, 0, 0, fin); add(F(finTip), acc, 0, 0, 0, fin); add(F(finRoot), finM, 0, 0, 0, fin);
      const rp = [hp(FN, 0.32, 0.72), hp(FN, 1.83, 0.72)].map(P), rd = hinged(F(rudG), finM, rp[0], rp[1]); rd.userData.s = s; fin.add(rd); bakeGroup(fin, []); rudders.push(rd);
      add(new THREE.SphereGeometry(0.055, 10, 8), s > 0 ? navRed : navGreen, s * 5.53, WY - 0.03, -2.1, g, false).scale.set(0.7, 0.6, 2.6);
    }
    // missiles under the wings on slim pylons. Each one is its own group, so the game can hide the ones you fired
    const missiles = [[2.75, 1], [2.75, -1], [3.85, 1], [3.85, -1]].map(([x, s]) => { const z = 0.05 - (x - 2.75) * 0.95, m = new THREE.Group(); m.position.set(s * x, -0.4, z); add(missileG, missileM, 0, 0, 0, m); g.add(m); add(box(0.055, 0.26, 0.95), skin, s * x, -0.21, z - 0.2, g, false); return m; });
    /* cockpit: a dark tub, side consoles, a hooded panel with green screens, a head-up glass, the ejection seat, the pilot */
    const ck = new THREE.Group(); ck.position.y = -0.2; g.add(ck);
    add(loft([{ z: 5.3, y: 0.5, w: 0.27, t: 0.02, b: 0.3, n: 3 }, { z: 4.4, y: 0.52, w: 0.42, t: 0.02, b: 0.6, n: 3 }, { z: 2.85, y: 0.52, w: 0.46, t: 0.02, b: 0.6, n: 3 }], 20), black, 0, 0.02, 0, ck, false);
    add(loft([{ z: 5.35, y: 0.52, w: 0.22, t: 0.06, b: 0.05, n: 2.4 }, { z: 4.95, y: 0.52, w: 0.32, t: 0.22, b: 0.05, n: 2.4 }, { z: 4.62, y: 0.52, w: 0.35, t: 0.29, b: 0.05, n: 2.4 }], 20), dark, 0, 0, 0, ck, false);
    for (const x of [-0.2, 0, 0.2]) add(new THREE.PlaneGeometry(0.16, 0.13), screenM, x, 0.66, 4.61, ck, false).rotation.y = PI;
    const hg = add(new THREE.PlaneGeometry(0.26, 0.2), hudGlass, 0, 0.86, 4.62, ck, false); hg.rotation.x = 0.5; bakeGroup(ck, []);
    { const h = BODY.hump(2.76), sh = new THREE.CircleGeometry(1, 28, 0, PI).scale(h.w * 0.97, h.t * 0.97, 1); add(sh, black, 0, h.y, 2.78, g, false); }   // the wall behind the seat
    const seat = new THREE.Group(); seat.position.y = -0.34; g.add(seat); const sadd = (q, m, x, y, z) => add(q, m, x, y, z, seat, false);
    sadd(box(0.4, 0.62, 0.12), dark, 0, 0.72, 3.24).rotation.x = 0.16; sadd(box(0.34, 0.2, 0.14), strap, 0, 0.94, 3.17).rotation.x = 0.16; sadd(box(0.4, 0.12, 0.42), cloth, 0, 0.42, 3.5); for (const x of [-0.19, 0.19]) sadd(box(0.03, 0.75, 0.1), alu, x, 0.72, 3.16).rotation.x = 0.16;
    for (const x of [-0.07, 0.07]) sadd(new THREE.TorusGeometry(0.04, 0.012, 6, 14), yellow, x, 1.03, 3.2);
    const pilot = new THREE.Group(); pilot.position.y = -0.34; pilot.visible = false; g.add(pilot); const padd = (q, m, x, y, z) => add(q, m, x, y, z, pilot, false);
    padd(new THREE.SphereGeometry(0.135, 22, 16), helmet, 0, 0.98, 3.44).scale.set(0.95, 1.03, 1.08); const vz = padd(new THREE.SphereGeometry(0.138, 20, 10, -PI * 0.05, PI * 1.1, PI * 0.3, PI * 0.3), visor, 0, 0.98, 3.45); vz.scale.set(0.96, 1.03, 1.1);
    padd(cyl(0.045, 0.06, 0.09, 12).rotateX(PI / 2), strap, 0, 0.9, 3.58); padd(new THREE.CapsuleGeometry(0.15, 0.24, 6, 14), cloth, 0, 0.66, 3.4).scale.set(1.15, 1, 0.8);
    for (const x of [-1, 1]){ const a = padd(new THREE.CapsuleGeometry(0.05, 0.28, 4, 10), cloth, x * 0.2, 0.62, 3.6); a.rotation.x = 1.0; padd(new THREE.SphereGeometry(0.05, 10, 8), strap, x * 0.17, 0.54, 3.8); padd(box(0.03, 0.26, 0.17), strap, x * 0.09, 0.72, 3.45); }
    bakeGroup(seat, []); bakeGroup(pilot, []);
    // canopy: one piece of dark glass with a thin bow inside it and a frame at the back
    const can = add(bubble, glass, 0, 0, 0, g, false); can.renderOrder = 2;
    add(hoop(4.78, 0.026, 0.985), dark, 0, 0, 0, can, false); add(hoop(2.72, 0.022, 1.0), skin, 0, 0, 0, can, false);
    // the nozzles, tunnels, blades and fuel rings are in ./nozzle.ts
    const noz = NOZ.make(g, add, XS), flame = new THREE.Group(); flame.visible = false; g.add(flame);
    // lamps: a white flash on both fin tips, a red one on the belly, the strips and the halos
    const strobe = add(join([1, -1].map(s => new THREE.SphereGeometry(0.055, 8, 6).translate(s * TIP.x, TIP.y, TIP.z))), strobeMat, 0, 0, 0, g, false), beacon = add(new THREE.SphereGeometry(0.07, 10, 6), navRed, 0, bot(0, -0.9) - 0.01, -0.9, g, false);
    for (const s of [1, -1]){ const f = new THREE.Sprite(flashM); f.position.set(s * TIP.x, TIP.y, TIP.z); f.scale.setScalar(1.3); strobe.add(f); }
    const strip = add(strips, stripM, 0, 0, 0, g, false); strip.onBeforeRender = () => glowUp(mats); const halo = new THREE.Points(haloG, haloM); g.add(halo);
    /* landing gear: oil struts, scissor links, brakes, fat tyres; wells and doors */
    const gear = new THREE.Group(), wheels = [], doors = []; g.add(gear);
    for (const [x, z] of [[0, 4.6], [1.3, -1.2], [-1.3, -1.2]]){
      const leg = new THREE.Group(), sx = Math.sign(x); leg.position.set(x, -0.45, z); gear.add(leg); leg.userData.side = sx; const L = (q, m, a, b, c) => add(q, m, a, b, c, leg);
      L(cyl(0.065, 0.075, 0.4, 14), wellW, 0, -0.14, 0); L(cyl(0.04, 0.04, 0.32, 12), chromeMat, 0, -0.4, 0);
      for (const [y, r] of [[-0.3, 0.55], [-0.43, -0.55]]){ const q = L(box(0.05, 0.19, 0.022), wellW, 0, y, 0.105); q.rotation.x = r; }   // scissor link
      const br = L(cyl(0.025, 0.025, 0.62, 8), alu, 0, -0.12, x ? 0.24 : -0.24); br.rotation.x = x ? 0.95 : -0.95;
      const ax = new THREE.Group(); ax.position.set(0, -0.55, 0); leg.add(ax); wheels.push(ax);
      const pairs = x ? [[sx * 0.15, 1]] : [[-0.1, 0.62], [0.1, 0.62]];
      for (const [a, w] of pairs){ const t = add(tyre, tireMat, a, 0, 0, ax), h = add(hub, wellW, a, 0, 0, ax); t.scale.x = h.scale.x = w; for (let i = 0; i < 6; i++) add(cyl(0.012, 0.012, 0.02, 6).rotateZ(PI / 2), dark, a + (sx || Math.sign(a)) * 0.052 * w, Math.cos(i * PI / 3) * 0.1, Math.sin(i * PI / 3) * 0.1, ax, false); }
      if (!x) for (const q of [-1, 1]) L(new THREE.SphereGeometry(0.07, 12, 8), lampMat, q * 0.12, -0.3, 0.09);   // landing lights, folded away with the leg
      bakeGroup(ax, []); L(cyl(0.03, 0.03, x ? 0.22 : 0.26, 10).rotateZ(PI / 2), alu, x ? sx * 0.06 : 0, -0.55, 0); bakeGroup(leg, []);
      // the dark well and its doors
      const zd = z - (x ? 0.1 : 0.3), yb = bot(Math.abs(x), zd), hd = x ? 0.36 : 0.22;
      add(box(x ? 0.42 : 0.32, 0.02, 1.2), black, x * 0.9, yb - (x ? 0.005 : -0.012), zd, g, false);
      for (const s of x ? [sx] : [-1, 1]){ const d = new THREE.Group(); d.position.set(x ? x * 0.9 + sx * 0.22 : s * 0.17, yb + 0.02, zd); g.add(d); add(box(0.02, hd, 1.2), skin, 0, -hd / 2, 0, d); add(box(0.012, hd - 0.02, 1.16), wellW, -s * 0.012, -hd / 2, 0, d, false); d.userData.s = s; doors.push(d); }
    }
    g.userData = { mats, noz, flame, gear, flaps, ailerons, tails, rudders, doors, wheels, strobe, beacon, strip, halo, seat, pilot, missiles, gun: { x: 1.24, y: 0.46, z: 2.2 }, canopy: can, gearT: 0, fans: [], wingTip: 5.55, wingTipY: WY - 0.03, wingTipZ: -2.5, nozzleZ: -7.7, engX: ENGX };
    bakeGroup(g, [strobe, beacon, can, strip]); shareShapes(g); wear(g.userData, paintOf(paint, accent));
    addAfterburner(g, noz); g.userData.brakes = BRK.make(g, skin, acc);
    return g;
  }
  // moving parts: pl is the jet's flight state; steer and pitch are what the pilot is asking for (-1..1)
  function pose(pl, ud, dt, time, steer, pitch){
    const K = Math.min(1, dt * 7), to = (o, v) => { o.rotation.x += ((o.userData.x0 || 0) + v - o.rotation.x) * K; };
    const slow = pl.y < 60 && pl.v < 70, fl = slow ? 0.5 : 0, brake = pl.y <= 0.05 && pl.v > 8 && pl.thr < 0.05, brk = pl.brk || 0, rev = pl.rev || 0;
    for (const f of ud.flaps) to(f, -fl);
    for (const a of ud.ailerons) to(a, -(slow ? 0.18 : 0) + steer * a.userData.s * 0.32 + Math.max(brake ? 0.5 : 0, brk * 0.3));
    for (const t of ud.tails) to(t, pitch * 0.24);
    for (const r of ud.rudders) to(r, Math.max(brake ? 0.5 : 0, brk * 0.42) - steer * r.userData.s * 0.3);
    const open = 1 - Math.min(1, Math.max(0, (ud.gearT - 0.72) / 0.25)); for (const d of ud.doors) d.rotation.z = d.userData.s * (open * 0.12 - (1 - open) * 1.5);
    if (pl.y <= 0.05) for (const w of ud.wheels) w.rotation.x += pl.v / 0.3 * dt;
    if (game.inPlane === pl){ const id = SHOP.get(); if (ud.paint !== id) wear(ud, paintOf(id)); }   // your jet wears the paint you chose
    const A = ud.ab, me = game.inPlane === pl && !pl.out; if (!me && A.heat > 0) A.heat = Math.max(0, A.heat - dt * 0.12);   // left alone, it cools down
    // in reverse the nozzle stays straight behind the shut doors while the engine works hard
    NOZ.pose(ud.noz, dt, me ? A.k : 0, A.heat, me ? Math.max(pl.thr, (pl.revP || 0) * 0.6) : 0, me, rev > 0.01 ? 0 : steer, rev > 0.01 ? 0 : pitch);
    BRK.pose(ud.brakes, brk, rev, brk * Math.min(1, Math.max(0, pl.v) / 200) * Math.sin(time * 71) * 0.012);
  }
  return { make, pose, wear };
}
