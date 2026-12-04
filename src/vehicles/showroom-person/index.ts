// @ts-nocheck — converted from src/legacy/080-showroom-person.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L as LG, provide, clamp, game, lerp, wrap } from '@core';

/** boots exactly where src/legacy/080-showroom-person.js used to run (src/modules/index.ts) */
export const slot = '080-showroom-person';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly showScene: any;
    readonly showCam: any;
    readonly showGlow: any;
    readonly LOOK: any;
    readonly DEFAULT_LOOK: any;
    cleanLook: any;
    readonly HUM: any;
    makePerson: any;
    animPerson: any;
    humPose: any;
  }
}

export function init(): void {
  const { GFX_HIGH, scene, blobTex } = LG;
  provide({ get showScene(){ return showScene; }, get showCam(){ return showCam; },
    get showGlow(){ return showGlow; }, get LOOK(){ return LOOK; }, get DEFAULT_LOOK(){ return DEFAULT_LOOK; },
    cleanLook, get HUM(){ return HUM; }, makePerson, animPerson, humPose });
  /* ================= showroom (garage backdrop) ================= */
  const showScene = new THREE.Scene(); showScene.background = new THREE.Color(0x120a1c); showScene.fog = new THREE.Fog(0x120a1c, 16, 45);
  const showCam = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.MeshStandardMaterial({ color: 0x1e1628, roughness: 0.28, metalness: 0.4, envMap: game.envMap, envMapIntensity: 0.5 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; showScene.add(floor);
    const tube = (x, z, h, col) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.12, h, 0.12), new THREE.MeshBasicMaterial({ color: col })); m.position.set(x, h / 2, z); showScene.add(m); };
    for (let k = -5; k <= 5; k++){ tube(k * 2.6, -9, 5 + (k % 2) * 1.5, k % 2 ? 0xff4fa3 : 0x5ef2ff); }
    const bar = new THREE.Mesh(new THREE.BoxGeometry(30, 0.12, 0.12), new THREE.MeshBasicMaterial({ color: 0xffb08a })); bar.position.set(0, 7.2, -9); showScene.add(bar);
    const ring = new THREE.Mesh(new THREE.RingGeometry(3.6, 3.75, 64), new THREE.MeshBasicMaterial({ color: 0xffb08a, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.01; showScene.add(ring);
    showScene.add(new THREE.HemisphereLight(0xffe0f0, 0x20142a, 0.55));
    const key = new THREE.SpotLight(0xffffff, 1.25, 40, 0.55, 0.6, 1); key.position.set(3, 11, 5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); showScene.add(key, key.target);
    const rimL = new THREE.PointLight(0xff4fa3, 0.7, 16, 1); rimL.position.set(-5, 2.5, -4); showScene.add(rimL);
    const rimR = new THREE.PointLight(0x5ef2ff, 0.6, 16, 1); rimR.position.set(5, 2.5, -3); showScene.add(rimR);
  }
  const showGlow = new THREE.PointLight(0x9dff3a, 0, 6, 2); showGlow.position.set(0, 0.25, 0); showScene.add(showGlow);
  game.showCar = null; game.showId = null;

  /* ================= person ================= */
  // people: smooth limbs with knees and elbows; each body part is one mesh with its colours baked in (cheap to draw)
  // (paintGeo and mergeColored are in src/world/geo-helpers: the city build uses them while it loads)
  const personMat = new THREE.MeshLambertMaterial({ vertexColors: true });
  const SKIN = [0xa8704a, 0x8a5a3a, 0xd9a07a, 0x6a4028, 0xc08860], HAIR = [0x1a1018, 0x3a2418, 0x0c0808, 0x6a4a2a], PANTS = [0x241c34, 0x2a3a5a, 0x5a4a3a, 0xe8e0d0, 0x3a2a2a];
  // character looks: what the character screen can change
  const LOOK = {
    skin: [0xf3d0b0, 0xd9a07a, 0xc08860, 0xa8704a, 0x8a5a3a, 0x6a4028, 0x4a2c1c],
    hair: [0x1a1018, 0x3a2418, 0x6a4a2a, 0xd8b060, 0xb04020, 0xe8e8f0, 0xff4fa3, 0x5ef2ff, 0x9dff3a, 0x8a6cff],
    cloth: [0xff4fa3, 0xff7a1a, 0xffd166, 0x9dff3a, 0x5ef2ff, 0x2f6bff, 0x8a6cff, 0xfff3f8, 0x26203a, 0xc8102e, 0x3a5a3a, 0x8c6a4a, 0x8fc8ff, 0x2a3a5a, 0x1a1a22],
    style: ['short', 'long', 'spiky', 'bun', 'mohawk', 'bald'], hat: ['none', 'cap', 'beanie', 'crown'], glasses: ['none', 'shades', 'round'],
  };
  const DEFAULT_LOOK = { skin: 2, hair: 0x1a1018, style: 'short', hat: 'none', hatCol: 0xff4fa3, glasses: 'none', shirt: 0x8fc8ff, pants: 0x2a3a5a, shoes: 0x1a1a22 };
  // keep only values the character screen offers (looks also arrive from other players online)
  function cleanLook(l){
    const o = Object.assign({}, DEFAULT_LOOK); if (!l || typeof l !== 'object') return o;
    const inL = (v, list) => list.includes(v);
    if (Number.isInteger(l.skin) && l.skin >= 0 && l.skin < LOOK.skin.length) o.skin = l.skin;
    if (inL(l.hair, LOOK.hair)) o.hair = l.hair;
    for (const k of ['style', 'hat', 'glasses']) if (inL(l[k], LOOK[k])) o[k] = l[k];
    for (const k of ['hatCol', 'shirt', 'pants', 'shoes']) if (inL(l[k], LOOK.cloth)) o[k] = l[k];
    return o;
  }
  /* group AQ: real-looking people, all drawn by one instanced crowd renderer.
     makePerson() no longer builds meshes: it returns a light "proxy" Group with the same bones as before (userData.legs /
     arms with a .userData.knee each, root, blob; plus spine and head), so every old pose and attachment still works.
     HUM reads those bones each frame and draws every person in the scene with two InstancedMeshes (detailed near, simple
     far: 2 draw calls + 1 for the shadow pass + 1 for the soft blobs, however many people there are). A vertex shader bends
     each body part (bone-less skinning: every vertex knows its body part; each instance carries its joint angles), shows
     only the clothes and things that person wears (a bit mask), and paints it with that person's colours.
     Clothes: shirts and trousers, T-shirts, sarees (with a pallu and jasmine in the hair), salwar kameez with a dupatta,
     white veshtis and coloured lungis, kurtas, school uniforms (shorts or a pinafore, tie, backpack), police and traffic
     police uniforms with peaked caps, joggers in shorts. Bags, backpacks, umbrellas and phones. */
  const HUM = (() => {
    const H = { list: new Set(), scenes: new Map(), n: { near: 0, far: 0, blob: 0 }, nearD: GFX_HIGH && !(matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window) ? 34 : 22, farD: 175 };
    // mask fields: hair 0-7 | hat 0-7 | glasses 0-3 | lower clothes 0-7 | 13 flags
    const HAIR_ = { bald: 0, short: 1, long: 2, spiky: 3, bun: 4, mohawk: 5, plait: 6 }, HAT_ = { none: 0, cap: 1, beanie: 2, crown: 3, peak: 4 }, GL_ = { none: 0, shades: 1, round: 2 };
    const LOW_ = { none: 0, saree: 1, wrap: 2, tunic: 3, pinafore: 4, skirt: 5 };
    const FL = { shorts: 1, long: 2, mus: 4, bindi: 8, jas: 16, tie: 32, bag: 64, pack: 128, phone: 256, umb: 512, boots: 1024, gloves: 2048, dup: 4096 };
    H.FL = FL;
    // vertex info: bone, colour slot, garment code (0 always; 1 + field*16 + value; value 15 = any but 0, 14 = hair with volume at the back; 100 + flag bit), shade
    const G_HAIR = v => 1 + v, G_HAT = v => 17 + v, G_GL = v => 33 + v, G_LOW = v => 49 + v, G_FL = f => 100 + Math.log2(f);
    const S = { skin: 0, hair: 1, top: 2, bot: 3, shoe: 4, acc: 5, acc2: 6, slvU: 7, slvL: 8, shin: 9, hand: 10, white: 11, dark: 12, lips: 13, gold: 14, red: 15, screen: 16, jas: 17 };

    function build(lo){
      const P = [], N = [], I = [], X = []; let base = 0;
      const seg = (a, b) => lo ? b : a;
      function add(geo, bone, slot, g, shade){
        const p = geo.attributes.position, n = geo.attributes.normal, idx = geo.index;
        for (let i = 0; i < p.count; i++){ P.push(p.getX(i), p.getY(i), p.getZ(i)); N.push(n.getX(i), n.getY(i), n.getZ(i)); I.push(bone, slot, g || 0, shade || 1); }
        if (idx) for (let i = 0; i < idx.count; i++) X.push(base + idx.getX(i)); else for (let i = 0; i < p.count; i++) X.push(base + i);
        base += p.count; geo.dispose();
      }
      const T = (geo, x, y, z, sx, sy, sz) => { if (sx !== undefined) geo.scale(sx, sy, sz); geo.translate(x, y, z); return geo; };
      const sph = (r, x, y, z, sx, sy, sz, w, h) => T(new THREE.SphereGeometry(r, w || seg(12, 6), h || seg(9, 4)), x, y, z, sx || 1, sy || sx || 1, sz || sx || 1);
      const cyl = (rt, rb, y0, y1, x, z, sx, sz, rs, open) => T(new THREE.CylinderGeometry(rt, rb, y1 - y0, rs || seg(10, 5), 1, !!open), x || 0, (y0 + y1) / 2, z || 0, sx || 1, 1, sz || 1);
      const box = (w, h, d, x, y, z) => T(new THREE.BoxGeometry(w, h, d), x, y, z);
      // a body shell: a cylinder squeezed to a profile [y, half-width, half-depth, forward shift]
      function shell(prof, rs, open){
        const y0 = prof[0][0], y1 = prof[prof.length - 1][0], g = new THREE.CylinderGeometry(1, 1, y1 - y0, rs, prof.length * 2, !!open); g.translate(0, (y0 + y1) / 2, 0);
        const p = g.attributes.position;
        for (let i = 0; i < p.count; i++){
          const y = p.getY(i); let k = 0; while (k < prof.length - 2 && y > prof[k + 1][0]) k++;
          const a = prof[k], b = prof[k + 1], t = clamp((y - a[0]) / (b[0] - a[0] || 1), 0, 1), w = lerp(a[1], b[1], t), d = lerp(a[2], b[2], t), f = lerp(a[3] || 0, b[3] || 0, t);
          p.setX(i, p.getX(i) * w); p.setZ(i, p.getZ(i) * d + f);
        }
        g.computeVertexNormals(); return g;
      }
      const RS = seg(16, 7);
      // ---- torso (bone 1) and hips (bone 0)
      add(shell([[0.99, 0.158, 0.112], [1.12, 0.162, 0.115], [1.3, 0.182, 0.122, 0.006], [1.44, 0.2, 0.125, 0.008], [1.52, 0.19, 0.115], [1.57, 0.1, 0.075]], RS), 1, S.top);
      add(sph(0.064, -0.195, 1.478, 0, 1, 0.85, 1), 1, S.top); add(sph(0.064, 0.195, 1.478, 0, 1, 0.85, 1), 1, S.top);
      add(shell([[0.86, 0.15, 0.1], [0.93, 0.165, 0.112], [1.03, 0.16, 0.114]], RS), 0, S.bot);
      add(cyl(0.165, 0.165, 0.985, 1.025, 0, 0, 1, 0.71, RS, true), 0, S.dark, G_LOW(0), 1);   // belt
      if (!lo){
        add(box(0.04, 0.03, 0.012, 0, 1.005, 0.118), 0, S.gold);
        add(box(0.008, 0.4, 0.006, 0, 1.3, 0.131), 1, S.top, 0, 0.75);                         // shirt seam / buttons
        add(T(new THREE.TorusGeometry(0.06, 0.017, 5, 12).rotateX(Math.PI / 2), 0, 1.565, 0.008), 1, S.top, 0, 0.92);   // collar
      }
      // ---- neck and head (bone 2)
      add(cyl(0.048, 0.056, 1.55, 1.66, 0, 0.005, 1, 1, seg(10, 5)), 2, S.skin);
      add(sph(0.118, 0, 1.765, 0.012, 1, 1.17, 1.07, seg(18, 7), seg(14, 5)), 2, S.skin);
      add(sph(0.07, 0, 1.69, 0.045, 1.05, 0.8, 1), 2, S.skin);   // jaw
      if (!lo){
        add(T(new THREE.ConeGeometry(0.022, 0.05, 6).rotateX(Math.PI / 2 - 0.25), 0, 1.752, 0.131), 2, S.skin);   // nose
        for (const sx of [-1, 1]){
          add(sph(0.021, sx * 0.045, 1.79, 0.112, 1, 0.78, 0.6, 8, 6), 2, S.white); add(sph(0.011, sx * 0.045, 1.79, 0.124, 1, 1, 1, 6, 5), 2, S.dark);
          add(box(0.05, 0.011, 0.012, sx * 0.047, 1.823, 0.121), 2, S.hair);
          add(sph(0.03, sx * 0.121, 1.765, 0.0, 0.45, 1, 0.8, 8, 6), 2, S.skin);
        }
        add(box(0.05, 0.012, 0.012, 0, 1.712, 0.126), 2, S.lips);
        add(box(0.07, 0.018, 0.016, 0, 1.731, 0.129), 2, S.hair, G_FL(FL.mus));          // moustache
        add(sph(0.007, 0, 1.808, 0.129, 1, 1, 0.5, 6, 4), 2, S.red, G_FL(FL.bindi));      // bindi
      } else add(box(0.1, 0.02, 0.02, 0, 1.79, 0.115), 2, S.dark);   // eyes as one dark band far away
      // hair styles
      {
        const g = new THREE.SphereGeometry(0.135, seg(16, 7), seg(9, 4), 0, Math.PI * 2, 0, Math.PI * 0.41); T(g, 0, 1.786, -0.006, 1.02, 1.12, 1.07); add(g, 2, S.hair, G_HAIR(15));
      }
      add(sph(0.126, 0, 1.758, -0.034, 1.02, 1.05, 0.95), 2, S.hair, G_HAIR(14)); add(sph(0.124, 0, 1.775, -0.022, 1.06, 1.06, 0.97), 2, S.hair, G_HAIR(1));               // volume at the back of the head
      add(T(new THREE.CylinderGeometry(0.13, 0.15, 0.34, seg(14, 6), 1, true, Math.PI * 0.3, Math.PI * 1.4), 0, 1.63, -0.02, 1, 1, 0.85), 2, S.hair, G_HAIR(2));   // long, loose
      add(cyl(0.045, 0.03, 1.12, 1.66, 0, -0.135, 1, 0.8, seg(8, 4)), 1, S.hair, G_HAIR(6));    // a long plait down the back
      add(sph(0.034, 0, 1.13, -0.135, 1, 1.3, 1), 1, S.hair, G_HAIR(6));
      add(sph(0.072, 0, 1.79, -0.14, 1, 0.9, 0.8), 2, S.hair, G_HAIR(4));                       // bun
      add(T(new THREE.TorusGeometry(0.07, 0.016, 4, seg(12, 6)).rotateY(Math.PI / 2), 0, 1.79, -0.15, 1, 1, 0.8), 2, S.jas, G_FL(FL.jas));   // jasmine round the bun / plait
      add(cyl(0.05, 0.05, 1.56, 1.66, 0, -0.14, 1, 0.5, seg(8, 4)), 1, S.jas, G_FL(FL.jas));
      add(box(0.045, 0.12, 0.3, 0, 1.93, -0.02), 2, S.hair, G_HAIR(5));                        // mohawk
      if (!lo) for (let k = 0; k < 7; k++){ const a = k / 7 * Math.PI * 2, c = new THREE.ConeGeometry(0.035, 0.13, 5); c.rotateX(Math.sin(a) * 0.6); c.rotateZ(-Math.cos(a) * 0.6); add(T(c, Math.cos(a) * 0.06, 1.93, Math.sin(a) * 0.06 - 0.02), 2, S.hair, G_HAIR(3)); }
      // hats: cap, beanie, crown, peaked uniform cap
      { const g = new THREE.SphereGeometry(0.145, seg(16, 7), seg(8, 3), 0, Math.PI * 2, 0, Math.PI * 0.5); add(T(g, 0, 1.81, -0.01, 1, 0.95, 1.05), 2, S.acc2, G_HAT(1)); add(box(0.2, 0.02, 0.14, 0, 1.82, 0.16), 2, S.acc2, G_HAT(1), 0.85); }
      { const g = new THREE.SphereGeometry(0.148, seg(16, 7), seg(8, 3), 0, Math.PI * 2, 0, Math.PI * 0.6); add(T(g, 0, 1.79, -0.01, 1, 1.3, 1.06), 2, S.acc2, G_HAT(2)); add(sph(0.045, 0, 2.0, -0.01), 2, S.white, G_HAT(2)); }
      add(cyl(0.105, 0.11, 1.9, 1.97, 0, -0.01, 1, 1, seg(14, 6), true), 2, S.gold, G_HAT(3)); if (!lo) for (let k = 0; k < 6; k++){ const a = k / 6 * Math.PI * 2; add(T(new THREE.ConeGeometry(0.025, 0.07, 4), Math.cos(a) * 0.1, 2.0, Math.sin(a) * 0.1 - 0.01), 2, S.gold, G_HAT(3)); }
      add(cyl(0.15, 0.13, 1.84, 1.95, 0, -0.005, 1, 1.08, seg(16, 7)), 2, S.acc2, G_HAT(4)); add(cyl(0.133, 0.133, 1.83, 1.875, 0, -0.005, 1, 1.08, seg(16, 7)), 2, S.acc, G_HAT(4));
      add(T(new THREE.CylinderGeometry(0.1, 0.1, 0.012, seg(12, 6), 1, false, -Math.PI / 2, Math.PI), 0, 1.835, 0.09, 1, 1, 0.6), 2, S.dark, G_HAT(4));
      // glasses
      add(box(0.22, 0.05, 0.02, 0, 1.79, 0.131), 2, S.dark, G_GL(1));
      if (!lo){ for (const sx of [-1, 1]) add(T(new THREE.CylinderGeometry(0.036, 0.036, 0.012, 10).rotateX(Math.PI / 2), sx * 0.047, 1.79, 0.133), 2, S.dark, G_GL(2)); add(box(0.04, 0.01, 0.01, 0, 1.795, 0.137), 2, S.dark, G_GL(2)); }
      // ---- arms (3 / 5 upper, 4 / 6 forearm and hand), pivots at the shoulders (±0.23, 1.5) and elbows (y 1.2)
      for (const [ub, fb, x] of [[3, 4, -0.23], [5, 6, 0.23]]){
        add(cyl(0.058, 0.053, 1.36, 1.51, x, 0), ub, S.top);                 // sleeve
        add(cyl(0.052, 0.046, 1.205, 1.37, x, 0), ub, S.slvU);
        add(sph(0.046, x, 1.2, 0), ub, S.slvU);
        add(cyl(0.045, 0.035, 0.94, 1.2, x, 0), fb, S.slvL);
        add(sph(0.045, x, 0.88, 0.006, 0.62, 1.15, 0.4), fb, S.hand);        // palm and fingers
        if (!lo){ add(sph(0.022, x, 0.835, 0.012, 0.95, 1.3, 0.6), fb, S.hand); add(T(new THREE.CylinderGeometry(0.009, 0.008, 0.05, 5).rotateZ(x < 0 ? -0.5 : 0.5), x + (x < 0 ? -0.024 : 0.024), 0.9, 0.022), fb, S.hand); }
        add(cyl(0.048, 0.047, 1.0, 1.06, x, 0), fb, S.acc2, G_FL(FL.gloves));   // glove cuff
      }
      // phone and umbrella in the right hand (bone 6)
      add(box(0.072, 0.135, 0.012, 0.235, 0.86, 0.04), 6, S.dark, G_FL(FL.phone)); if (!lo) add(box(0.062, 0.115, 0.002, 0.235, 0.86, 0.047), 6, S.screen, G_FL(FL.phone));
      add(cyl(0.011, 0.011, 0.02, 0.9, 0.23, 0.02, 1, 1, 5), 6, S.dark, G_FL(FL.umb));
      { const c = new THREE.ConeGeometry(0.62, 0.3, seg(12, 7), 1, true); c.rotateX(Math.PI); add(T(c, 0.23, 0.02, 0.02), 6, S.acc2, G_FL(FL.umb)); const c2 = new THREE.ConeGeometry(0.62, 0.3, seg(12, 7), 1, true); add(T(c2, 0.23, 0.0, 0.02), 6, S.acc2, G_FL(FL.umb), 0.7); }
      // ---- legs (7 / 9 thigh, 8 / 10 shin and foot), pivots at the hips (±0.09, 0.95) and knees (y 0.49)
      for (const [tb, sb, x] of [[7, 8, -0.09], [9, 10, 0.09]]){
        add(cyl(0.08, 0.062, 0.5, 0.97, x, 0), tb, S.bot);
        add(sph(0.063, x, 0.49, 0.005), tb, S.bot);
        add(cyl(0.058, 0.042, 0.09, 0.49, x, 0), sb, S.shin);
        add(cyl(0.064, 0.058, 0.08, 0.36, x, 0), sb, S.shoe, G_FL(FL.boots));
        // shoe: sole, rounded upper, toe
        add(box(0.095, 0.028, 0.26, x, 0.014, 0.045), sb, S.dark, 0, 1.6);
        add(sph(0.062, x, 0.06, 0.03, 0.85, 0.65, 1.7), sb, S.shoe);
        if (!lo) add(sph(0.044, x, 0.045, 0.13, 1, 0.6, 0.9), sb, S.shoe);
      }
      // ---- clothes over the body
      // saree: a long wrapped skirt with a border, pleats at the front, the pallu over the left shoulder and down the back
      add(shell([[0.02, 0.27, 0.25], [0.12, 0.262, 0.24], [0.5, 0.215, 0.19], [0.85, 0.172, 0.142], [1.03, 0.162, 0.12]], RS, true), 0, S.bot, G_LOW(1));
      add(cyl(0.273, 0.276, 0.02, 0.1, 0, 0, 1, 0.925, RS, true), 0, S.acc, G_LOW(1));
      if (!lo) for (let k = -2; k <= 2; k++) add(box(0.022, 0.8, 0.01, k * 0.03, 0.47, 0.205), 0, S.bot, G_LOW(1), 0.82);
      add(T(new THREE.BoxGeometry(0.15, 0.7, 0.02).rotateZ(-0.62), 0.02, 1.3, 0.125), 1, S.bot, G_LOW(1));
      add(T(new THREE.BoxGeometry(0.15, 0.1, 0.02).rotateZ(-0.62), -0.17, 1.6, 0.125), 1, S.acc, G_LOW(1));
      add(box(0.17, 0.6, 0.025, -0.16, 1.28, -0.125), 1, S.bot, G_LOW(1));
      add(box(0.17, 0.05, 0.027, -0.16, 0.99, -0.125), 1, S.acc, G_LOW(1));
      // veshti / lungi: a straight wrap to the ankles with a border
      add(shell([[0.08, 0.205, 0.17], [0.5, 0.2, 0.16], [0.9, 0.168, 0.124], [1.03, 0.163, 0.118]], RS, true), 0, S.bot, G_LOW(2));
      add(cyl(0.207, 0.208, 0.08, 0.13, 0, 0, 1, 0.83, RS, true), 0, S.acc, G_LOW(2));
      if (!lo) add(box(0.025, 0.85, 0.012, 0.06, 0.52, 0.168), 0, S.acc, G_LOW(2), 0.9);
      // kameez / kurta: a long tunic to the knees
      add(shell([[0.5, 0.235, 0.18], [0.78, 0.2, 0.15], [1.0, 0.168, 0.122], [1.07, 0.168, 0.12]], RS, true), 0, S.top, G_LOW(3));
      if (!lo) add(box(0.016, 0.24, 0.006, 0, 1.44, 0.131), 1, S.gold, G_LOW(3), 0.8);
      // dupatta: a scarf over both shoulders with long ends down the back
      add(T(new THREE.TorusGeometry(0.17, 0.03, 4, seg(14, 7), Math.PI).rotateX(-Math.PI / 2 - 0.25), 0, 1.47, 0.03, 1.05, 1, 0.75), 1, S.acc, G_FL(FL.dup));
      add(box(0.12, 0.55, 0.02, -0.12, 1.2, -0.135), 1, S.acc, G_FL(FL.dup)); add(box(0.12, 0.55, 0.02, 0.12, 1.2, -0.135), 1, S.acc, G_FL(FL.dup));
      // school pinafore: a short pleated skirt with straps
      add(shell([[0.6, 0.24, 0.2], [0.8, 0.2, 0.16], [1.02, 0.165, 0.12]], RS, true), 0, S.bot, G_LOW(4));
      add(box(0.035, 0.5, 0.01, -0.09, 1.3, 0.13), 1, S.bot, G_LOW(4)); add(box(0.035, 0.5, 0.01, 0.09, 1.3, 0.13), 1, S.bot, G_LOW(4));
      add(box(0.035, 0.5, 0.01, -0.09, 1.3, -0.128), 1, S.bot, G_LOW(4)); add(box(0.035, 0.5, 0.01, 0.09, 1.3, -0.128), 1, S.bot, G_LOW(4));
      // pavadai: a long skirt for girls and some women
      add(shell([[0.06, 0.25, 0.23], [0.5, 0.21, 0.18], [1.03, 0.163, 0.118]], RS, true), 0, S.bot, G_LOW(5));
      add(cyl(0.252, 0.254, 0.06, 0.13, 0, 0, 1, 0.92, RS, true), 0, S.acc, G_LOW(5));
      // tie
      add(T(new THREE.BoxGeometry(0.045, 0.3, 0.01), 0, 1.4, 0.13), 1, S.acc, G_FL(FL.tie));
      // shoulder bag with a strap across the chest
      add(T(new THREE.BoxGeometry(0.03, 0.62, 0.012).rotateZ(0.72), 0.0, 1.29, 0.132), 1, S.dark, G_FL(FL.bag));
      add(T(new THREE.BoxGeometry(0.03, 0.62, 0.012).rotateZ(-0.72), 0.0, 1.29, -0.13), 1, S.dark, G_FL(FL.bag));
      add(box(0.07, 0.24, 0.27, -0.24, 0.98, 0.0), 0, S.acc2, G_FL(FL.bag));
      // backpack
      add(box(0.28, 0.36, 0.13, 0, 1.3, -0.19), 1, S.acc2, G_FL(FL.pack)); add(box(0.22, 0.12, 0.05, 0, 1.2, -0.27), 1, S.acc2, G_FL(FL.pack), 0.8);
      for (const sx of [-1, 1]) add(box(0.03, 0.04, 0.24, sx * 0.1, 1.5, -0.04), 1, S.dark, G_FL(FL.pack));

      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('aInfo', new THREE.Float32BufferAttribute(I, 4)); g.setIndex(X);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.6);
      return g;
    }
    const GEO = { near: build(false), far: build(true) };
    H.verts = { near: GEO.near.attributes.position.count, far: GEO.far.attributes.position.count };

    // ---- the shader: bend the body parts, hide the clothes this person doesn't wear, paint with their colours
    const DECL = `
attribute vec4 aInfo; attribute vec4 iJ0; attribute vec4 iJ1; attribute vec4 iJ2; attribute vec4 iJ3; attribute vec4 iC0; attribute vec4 iC1;
vec3 hU(float c){ return vec3(floor(c / 65536.0), mod(floor(c / 256.0), 256.0), mod(c, 256.0)) / 255.0; }
mat3 hRX(float a){ float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }
mat3 hRY(float a){ float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }
mat3 hRZ(float a){ float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }
float hBit(float v, float n){ return mod(floor(v / exp2(n) + 0.0001), 2.0); }
bool hShow(){
  float g = aInfo.z, m = iC1.z;
  if (g < 0.5) return true;
  if (g > 99.5) return hBit(floor(m / 2048.0 + 0.0001), g - 100.0) > 0.5;
  float F = floor((g - 1.0) / 16.0 + 0.001), V = g - 1.0 - F * 16.0;
  float val = F < 0.5 ? mod(m, 8.0) : F < 1.5 ? mod(floor(m / 8.0 + 0.0001), 8.0) : F < 2.5 ? mod(floor(m / 64.0 + 0.0001), 4.0) : mod(floor(m / 256.0 + 0.0001), 8.0);
  if (V > 14.5) return val > 0.5;
  if (V > 13.5) return abs(val - 1.0) < 0.1 || abs(val - 2.0) < 0.1 || abs(val - 4.0) < 0.1 || abs(val - 6.0) < 0.1;
  return abs(val - V) < 0.1;
}
void hXf(inout vec3 p, inout vec3 n){
  if (!hShow()){ p = vec3(0.0); return; }
  float b = aInfo.x; mat3 R; vec3 o;
  #ifdef USE_INSTANCING
  if (b > 1.5 && b < 2.5 && length(instanceMatrix[0].xyz) < 0.85){ p = (p - vec3(0.0, 1.6, 0.0)) * 1.2 + vec3(0.0, 1.6, 0.0); }   // children: bigger heads
  #endif
  if (b > 6.5){
    bool L = b < 8.5; float sd = L ? -0.09 : 0.09;
    if ((b > 7.5 && b < 8.5) || b > 9.5){ o = vec3(sd, 0.49, 0.0); R = hRX(L ? iJ0.y : iJ0.w); p = R * (p - o) + o; n = R * n; }
    o = vec3(sd, 0.95, 0.0); R = hRX(L ? iJ0.x : iJ0.z) * hRZ(L ? iJ3.z : iJ3.w); p = R * (p - o) + o; n = R * n;
    return;
  }
  if (b > 2.5){
    bool L = b < 4.5; float sd = L ? -0.23 : 0.23;
    if (abs(b - 4.0) < 0.1 || abs(b - 6.0) < 0.1){ o = vec3(sd, 1.2, 0.0); R = hRX(L ? iJ1.z : iJ2.y); p = R * (p - o) + o; n = R * n; }
    o = vec3(sd, 1.5, 0.0); R = hRX(L ? iJ1.x : iJ1.w) * hRZ(L ? iJ1.y : iJ2.x); p = R * (p - o) + o; n = R * n;
  } else if (b > 1.5){ o = vec3(0.0, 1.6, 0.0); R = hRY(iJ3.x) * hRX(iJ3.y); p = R * (p - o) + o; n = R * n; }
  if (b > 0.5){ o = vec3(0.0, 1.0, 0.0); R = hRX(iJ2.z) * hRY(iJ2.w); p = R * (p - o) + o; n = R * n; }
}
vec3 hCol(){
  float s = aInfo.y, fl = floor(iC1.z / 2048.0 + 0.0001);
  vec3 c;
  if (s < 0.5) c = hU(iC0.x); else if (s < 1.5) c = hU(iC0.y); else if (s < 2.5) c = hU(iC0.z); else if (s < 3.5) c = hU(iC0.w);
  else if (s < 4.5) c = hU(iC1.x); else if (s < 5.5) c = hU(iC1.y); else if (s < 6.5) c = hU(iC1.w);
  else if (s < 8.5) c = hBit(fl, 1.0) > 0.5 ? hU(iC0.z) : hU(iC0.x);
  else if (s < 9.5) c = hBit(fl, 0.0) > 0.5 ? hU(iC0.x) : hU(iC0.w); else if (s < 10.5) c = hBit(fl, 11.0) > 0.5 ? hU(iC1.w) : hU(iC0.x);
  else if (s < 11.5) c = vec3(0.93, 0.92, 0.88); else if (s < 12.5) c = vec3(0.06, 0.05, 0.05); else if (s < 13.5) c = hU(iC0.x) * vec3(0.72, 0.5, 0.5);
  else if (s < 14.5) c = vec3(0.95, 0.74, 0.24); else if (s < 15.5) c = vec3(0.8, 0.04, 0.08); else if (s < 16.5) c = vec3(0.5, 0.75, 1.0); else c = vec3(0.98, 0.97, 0.9);
  return c * aInfo.w;
}
`;
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vHC;' + DECL)
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(normal); vec3 hP = position; hXf(hP, objectNormal); vHC = hCol();')
        .replace('#include <begin_vertex>', 'vec3 transformed = hP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHC;').replace('#include <color_fragment>', 'diffuseColor.rgb *= vHC;');
    };
    mat.customProgramCacheKey = () => 'aqHum';
    const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
    depth.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>' + DECL).replace('#include <begin_vertex>', 'vec3 transformed = position; vec3 hN = vec3(0.0, 1.0, 0.0); hXf(transformed, hN);'); };
    depth.customProgramCacheKey = () => 'aqHumD';
    H.mat = mat;

    const ATT = ['iJ0', 'iJ1', 'iJ2', 'iJ3', 'iC0', 'iC1'];
    function mkIM(geo0, cap, sc, shadow){
      const g = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'aInfo']) g.setAttribute(k, geo0.attributes[k]); g.setIndex(geo0.index); g.boundingSphere = geo0.boundingSphere;
      for (const k of ATT){ const a = new THREE.InstancedBufferAttribute(new Float32Array(cap * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); }
      const im = new THREE.InstancedMesh(g, mat, cap); im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.count = 0; im.frustumCulled = false;
      im.castShadow = shadow; im.receiveShadow = true; im.customDepthMaterial = depth; im.userData.crowd = im.userData.dynamic = im.userData.noCull = true; im.name = 'aqPeople'; sc.add(im);
      im.userData.A = ATT.map(k => g.attributes[k].array); im.userData.AA = ATT.map(k => g.attributes[k]); return im;
    }
    const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    function mkScene(sc){
      const big = sc === scene, S = { near: mkIM(GEO.near, big ? (GFX_HIGH ? 90 : 48) : 4, sc, GFX_HIGH), far: mkIM(GEO.far, big ? 260 : 4, sc, false) };
      S.blob = new THREE.InstancedMesh(blobGeo, new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.55, polygonOffset: true, polygonOffsetFactor: -2 }), big ? 200 : 4);
      S.blob.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.blob.count = 0; S.blob.frustumCulled = false; S.blob.userData.crowd = S.blob.userData.dynamic = true; S.blob.name = 'aqPeople'; sc.add(S.blob);
      H.scenes.set(sc, S); return S;
    }
    const frus = new THREE.Frustum(), PM = new THREE.Matrix4(), IV = new THREE.Matrix4(), SP = new THREE.Sphere(), V = new THREE.Vector3();
    // writes one person into an instanced mesh
    function put(im, k, e, ud){
      im.instanceMatrix.array.set(e, k * 16);
      const A = im.userData.A, L = ud.legs, R = ud.arms, o = k * 4, l0 = L[0], l1 = L[1], a0 = R[0], a1 = R[1];
      let j = A[0]; j[o] = l0.rotation.x; j[o + 1] = l0.userData.knee.rotation.x; j[o + 2] = l1.rotation.x; j[o + 3] = l1.userData.knee.rotation.x;
      j = A[1]; j[o] = a0.rotation.x; j[o + 1] = a0.rotation.z; j[o + 2] = a0.userData.knee.rotation.x; j[o + 3] = a1.rotation.x;
      j = A[2]; j[o] = a1.rotation.z; j[o + 1] = a1.userData.knee.rotation.x; j[o + 2] = ud.spine ? ud.spine.rotation.x : 0; j[o + 3] = ud.spine ? ud.spine.rotation.y : 0;
      j = A[3]; j[o] = ud.head ? ud.head.rotation.y : 0; j[o + 1] = ud.head ? ud.head.rotation.x : 0; j[o + 2] = l0.rotation.z; j[o + 3] = l1.rotation.z;
      const c = ud.hum; A[4][o] = c[0]; A[4][o + 1] = c[1]; A[4][o + 2] = c[2]; A[4][o + 3] = c[3]; A[5][o] = c[4]; A[5][o + 1] = c[5]; A[5][o + 2] = c[6]; A[5][o + 3] = c[7];
    }
    function flush(im, n){
      im.count = n; if (!n) return; im.instanceMatrix.needsUpdate = true; im.instanceMatrix.clearUpdateRanges(); im.instanceMatrix.addUpdateRange(0, n * 16);
      for (const a of im.userData.AA){ a.needsUpdate = true; a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); }
    }
    H.ms = 0;
    H.fill = (sc, cam) => {
      const t0 = performance.now();
      let Sx = H.scenes.get(sc); if (!Sx) Sx = mkScene(sc);
      if (sc !== scene || sc.matrixWorldAutoUpdate) sc.updateMatrixWorld();
      cam.updateMatrixWorld(); IV.copy(cam.matrixWorld).invert(); PM.multiplyMatrices(cam.projectionMatrix, IV); frus.setFromProjectionMatrix(PM);
      const ce = cam.matrixWorld.elements, cx = ce[12], cy = ce[13], cz = ce[14], nD2 = H.nearD * H.nearD * (sc === scene ? 1 : 100), fD2 = H.farD * H.farD;
      const capN = Sx.near.instanceMatrix.count, capF = Sx.far.instanceMatrix.count, capB = Sx.blob.instanceMatrix.count, be = Sx.blob.instanceMatrix.array;
      let nN = 0, nF = 0, nB = 0;
      for (const g of H.list){
        let o = g, ok = true; while (o.parent){ if (!o.visible){ ok = false; break; } o = o.parent; }
        if (!ok || o !== sc) continue;
        const ud = g.userData, e = ud.root.matrixWorld.elements, dx = e[12] - cx, dy = e[13] - cy, dz = e[14] - cz, d2 = dx * dx + dy * dy + dz * dz;
        if (d2 > fD2) continue;
        const s = Math.sqrt(e[0] * e[0] + e[1] * e[1] + e[2] * e[2]);
        SP.center.set(e[12] + e[4] * 0.95, e[13] + e[5] * 0.95, e[14] + e[6] * 0.95); SP.radius = 1.6 * s;
        if (!frus.intersectsSphere(SP)) continue;
        if (d2 < nD2 && nN < capN) put(Sx.near, nN++, e, ud); else if (nF < capF) put(Sx.far, nF++, e, ud); else continue;
        const b = ud.blob; if (b && b.visible && nB < capB && d2 < 3600){ const m = b.matrixWorld.elements, k = nB++ * 16, w = 1.25 * s;
          be[k] = w; be[k + 1] = 0; be[k + 2] = 0; be[k + 3] = 0; be[k + 4] = 0; be[k + 5] = 1; be[k + 6] = 0; be[k + 7] = 0; be[k + 8] = 0; be[k + 9] = 0; be[k + 10] = w; be[k + 11] = 0; be[k + 12] = m[12]; be[k + 13] = m[13] + 0.01; be[k + 14] = m[14]; be[k + 15] = 1; }
      }
      flush(Sx.near, nN); flush(Sx.far, nF); Sx.blob.count = nB; if (nB){ Sx.blob.instanceMatrix.needsUpdate = true; Sx.blob.instanceMatrix.clearUpdateRanges(); Sx.blob.instanceMatrix.addUpdateRange(0, nB * 16); }
      if (sc === scene){ H.n.near = nN; H.n.far = nF; H.n.blob = nB; H.ms = H.ms * 0.95 + (performance.now() - t0) * 0.05; }
    };

    // ---- colours and clothes
    const pk = a => a[Math.floor(Math.random() * a.length)], ch = p => Math.random() < p;
    const SAREE = [0xd81b60, 0xff8f00, 0x2e7d32, 0x1565c0, 0x8e24aa, 0xfdd835, 0xc62828, 0x00897b, 0xad1457, 0x6a1b9a, 0xef6c00, 0x0277bd];
    const BORDER = [0xffd166, 0xc62828, 0x1b5e20, 0x4a148c, 0xffe08a];
    const SHIRT_M = [0xfbf8f0, 0xdfe9f5, 0xa8c8e8, 0xf0e2c8, 0x8fb8d8, 0xc8d8c0, 0xe8d0d8, 0x7a8aa8, 0xd8c8a8, 0xffffff, 0x4a5a7a, 0x9a3a3a];
    const TEE = [0xff6fa8, 0x4fd8c8, 0xffd166, 0x2f3a5c, 0x8a6cff, 0xff8a6a, 0x9dff6a, 0xc8102e, 0x1a1a22, 0x2a6ad8, 0xf2f2f2];
    const TROU = [0x241c34, 0x2a3a5a, 0x5a4a3a, 0x3a3a40, 0x1e2a44, 0x6a5a48, 0x2a2a2e];
    const KAM = [0xfff3e0, 0x80cbc4, 0xffab91, 0xce93d8, 0xfff59d, 0x90caf9, 0xf48fb1, 0xa5d6a7, 0xffcc80, 0xe57373, 0x4db6ac];
    const BAGS = [0x6a3a2a, 0x2a2a30, 0xc8102e, 0x2a5a9a, 0xd89a3a, 0x3a6a3a, 0x8a5a9a];
    const LUNGI = [0x2a5aa8, 0x3a7a5a, 0x8a2a3a, 0x5a3a8a, 0x2a6a8a, 0xb85a2a];
    const SANDAL = [0x5a3a22, 0x3a2a1a, 0x1a1a22, 0x8a6a4a];
    H.SKIN_ALL = [0xa8704a, 0x8a5a3a, 0xd9a07a, 0x6a4028, 0xc08860, 0x7a4a30, 0xb8805a];
    H.dress = (kind, shirt) => {
      const D = { skin: pk(H.SKIN_ALL), hairC: pk([0x1a1018, 0x0c0808, 0x1a1018, 0x2a1a14]), top: 0xfbf8f0, bot: 0x2a3a5a, shoe: pk(SANDAL), acc: pk(BORDER), acc2: pk(BAGS), hair: 1, hat: 0, gl: 0, low: 0, f: 0, skirt: false, kid: false, carry: null };
      const woman = kind === 'woman' || kind === 'schoolgirl' || kind === 'officew' || kind === 'joggerw' || kind === 'girl';
      if (kind === 'man' || kind === 'office' || kind === 'vendor' || kind === 'boy'){
        const r = Math.random(), off = kind === 'office';
        if (kind === 'boy'){ D.top = shirt || pk(TEE); D.bot = pk([0x2a3a5a, 0x3a3a40, 0x5a4a3a]); D.f |= ch(0.6) ? FL.shorts : 0; D.hair = pk([1, 1, 3]); D.kid = true; D.shoe = pk([0xf2f2f2, 0x1a1a22, 0x2a6ad8]); }
        else if (off || r < 0.42){ D.top = shirt || pk(SHIRT_M); D.bot = pk(TROU); D.f |= ch(off ? 0.8 : 0.45) ? FL.long : 0; D.shoe = off ? pk([0x1a1210, 0x3a2418]) : D.shoe; if (off && ch(0.55)) D.f |= FL.bag; }
        else if (r < 0.6){ D.top = shirt || pk(TEE); D.bot = pk([0x2a3a5a, 0x1e2a44, 0x3a4a6a, 0x5a4a3a]); D.shoe = pk([0xf2f2f2, 0x1a1a22, 0x8a8a90]); }
        else if (r < 0.76 || kind === 'vendor' && r < 0.85){ D.top = pk([0xfbf8f0, 0xf4ecd8, 0xe8f0f8, 0x9ad0e8]); D.bot = 0xf6f3ea; D.acc = pk([0xc8a040, 0x8a2a2a, 0x2a5a2a]); D.low = LOW_.wrap; D.skirt = true; D.f |= ch(0.4) ? FL.long : 0; }
        else if (r < 0.9){ D.top = pk([0xfbf8f0, 0xe8e0d0, 0x9a9a9a, 0xd0c8b8]); D.bot = pk(LUNGI); D.acc = 0x1a1a22; D.low = LOW_.wrap; D.skirt = true; }
        else { D.top = pk(KAM); D.bot = 0xf2eee4; D.low = LOW_.tunic; D.f |= FL.long; }
        if (!D.kid){ if (ch(0.6)) D.f |= FL.mus; D.hair = ch(0.1) ? 0 : pk([1, 1, 1, 3]); if (ch(0.12)) D.gl = 2; if (ch(0.07)) { D.hat = 1; D.acc2 = pk(TEE); } if (!off && ch(0.12)) D.f |= FL.bag; }
      } else if (woman){
        const r = Math.random();
        if (kind === 'girl'){ D.kid = true; D.top = shirt || pk(KAM); D.bot = pk(SAREE); D.low = LOW_.skirt; D.skirt = true; D.hair = 6; D.shoe = pk(SANDAL); }
        else if (r < 0.4 || kind === 'officew' && r < 0.5){ D.top = pk(SAREE); D.bot = pk(SAREE.filter(c => c !== D.top)); D.low = LOW_.saree; D.skirt = true; D.hair = ch(0.6) ? 6 : 4; if (ch(0.45)) D.f |= FL.jas; if (ch(0.7)) D.f |= FL.bindi; }
        else if (r < 0.75){ D.top = pk(KAM); D.bot = pk([0xf2eee4, 0xfff3e0, 0x2a2a30, 0xe0d0f0, D.top]); D.low = LOW_.tunic; D.f |= FL.long | FL.dup; D.acc = pk(SAREE); D.hair = pk([2, 6, 4]); if (ch(0.4)) D.f |= FL.bindi; }
        else if (r < 0.88){ D.top = shirt || pk(TEE); D.bot = pk([0x2a3a5a, 0x1e2a44, 0x3a4a6a]); D.hair = pk([2, 4]); D.shoe = pk([0xf2f2f2, 0x1a1a22]); }
        else { D.top = pk(KAM); D.bot = pk([0x1a1a22, 0x2a2a30, 0xf2eee4]); D.low = LOW_.tunic; D.hair = pk([2, 6]); }
        D.hairC = pk([0x1a1018, 0x0c0808, 0x1a1018, 0x3a2418]);
        if (ch(kind === 'officew' ? 0.7 : 0.3)) D.f |= FL.bag;
      }
      if (kind === 'schoolboy' || kind === 'schoolgirl'){
        const sch = pk([[0x1e2a5a, 0x8a1a2a], [0x3a4a3a, 0x1e2a5a], [0x5a2a1a, 0xc8a040], [0x2a3a6a, 0x2a2a30]]);
        D.kid = true; D.top = 0xf6f6f2; D.bot = sch[0]; D.acc = sch[1]; D.acc2 = pk([0x2a5a9a, 0xc8102e, 0xff8a00, 0x8a6cff, 0x3a8a5a, 0xff6fa8]); D.f = FL.tie | FL.pack; D.shoe = 0x141418; D.gl = 0;
        if (kind === 'schoolboy'){ D.hair = 1; D.low = 0; D.skirt = false; if (ch(0.7)) D.f |= FL.shorts; }
        else { D.hair = 6; D.low = LOW_.pinafore; D.skirt = false; D.f |= FL.jas * (ch(0.3) ? 1 : 0); }
      }
      if (kind === 'police' || kind === 'traffic'){
        D.top = kind === 'police' ? 0xb89a5e : 0xf4f2ea; D.bot = 0xb89a5e; D.acc = kind === 'police' ? 0xc8102e : 0x1a1a22; D.acc2 = kind === 'police' ? 0xb89a5e : 0xfbfbf8; D.hat = 4; D.hair = 1; D.f = FL.mus * (ch(0.7) ? 1 : 0); D.shoe = 0x141418; D.low = 0; D.skirt = false;
        D.skin = pk([0x8a5a3a, 0x6a4028, 0xa8704a]);
      }
      if (kind === 'jogger' || kind === 'joggerw'){
        D.top = pk(TEE); D.shoe = pk([0xf2f2f2, 0xff6fa8, 0x5ef2ff, 0x1a1a22]); D.low = 0; D.skirt = false; D.f &= ~(FL.bag | FL.jas | FL.long | FL.dup | FL.bindi);
        if (kind === 'jogger'){ D.bot = pk([0x1a1a22, 0x2a3a5a]); D.f |= FL.shorts; D.hair = pk([1, 1, 3, 0]); } else { D.bot = pk([0x1a1a22, 0x2a2a3a]); D.hair = 4; }
      }
      return D;
    };
    H.fromLook = look => {
      const D = { skin: LOOK.skin[look.skin] || 0xc08860, hairC: look.hair, top: look.shirt, bot: look.pants, shoe: look.shoes, acc: 0x2a2018, acc2: look.gloves || look.hatCol || 0xff4fa3,
        hair: HAIR_[look.style] !== undefined ? HAIR_[look.style] : 1, hat: HAT_[look.hat] || 0, gl: GL_[look.glasses] || 0, low: 0, f: 0, skirt: false, kid: false, carry: null };
      if (look.boots) D.f |= FL.boots; if (look.gloves) D.f |= FL.gloves | FL.long;
      // traffic police and other uniforms keep their caps peaked
      if (look.uniform === 'traffic' || look.uniform === 'police' || (look.shirt === 0xcbb07a && look.pants === 0xcbb07a)){ D.hat = 4; D.acc = look.uniform === 'police' ? 0xc8102e : 0x1a1a22; D.acc2 = look.hat === 'cap' ? look.hatCol : 0xb89a5e; D.f |= FL.mus; }
      return D;
    };
    H.colors = (ud, D) => {
      const mask = D.hair + D.hat * 8 + D.gl * 64 + D.low * 256 + D.f * 2048;
      const c = ud.hum || (ud.hum = new Float32Array(8));
      c[0] = D.skin; c[1] = D.hairC; c[2] = D.top; c[3] = D.bot; c[4] = D.shoe; c[5] = D.acc; c[6] = mask; c[7] = D.acc2; ud.dress = D;
    };
    // switch a thing on or off later (an umbrella when it rains, a phone)
    H.setFlag = (m, f, on) => { const ud = m.userData, D = ud.dress; if (!D) return; const had = (D.f & f) !== 0; if (had === !!on) return; D.f = on ? D.f | f : D.f & ~f; H.colors(ud, D); };

    // ---- the proxy: the same bones the old mesh people had, with no meshes
    H.make = (shirt, look, opt) => {
      opt = opt || {};
      const D = look ? H.fromLook(look) : H.dress(opt.kind || (ch(0.5) ? 'man' : 'woman'), shirt || 0);
      if (opt.dress) Object.assign(D, opt.dress);
      const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.name = 'aqPerson';
      const root = new THREE.Group(); g.add(root);
      const spine = new THREE.Group(); spine.position.y = 1.0; root.add(spine);
      const head = new THREE.Group(); head.position.y = 0.6; spine.add(head);
      const limb = (x, y, k) => { const hip = new THREE.Group(); hip.position.set(x, y, 0); root.add(hip); const knee = new THREE.Group(); knee.position.y = k; hip.add(knee); hip.userData.knee = knee; return hip; };
      const legs = [limb(-0.09, 0.95, -0.46), limb(0.09, 0.95, -0.46)], arms = [limb(-0.23, 1.5, -0.3), limb(0.23, 1.5, -0.3)];
      arms[0].rotation.z = -0.08; arms[1].rotation.z = 0.08;
      const blob = new THREE.Object3D(); blob.position.y = 0.04; g.add(blob);
      g.userData = { legs, arms, blob, root, spine, head, skirt: D.skirt, seed: Math.random() * 100, kid: D.kid };
      H.colors(g.userData, D);
      if (D.kid) g.scale.setScalar(opt.scale || 0.66);
      H.list.add(g); scene.add(g); return g;
    };
    return H;
  })();
  function makePerson(shirt, look, opt){ return HUM.make(shirt, look, opt); }
  // forget people that are thrown away
  wrap('freeObj', fo => function(...roots){ for (const r of roots) if (r && r.traverse) r.traverse(o => { if (o.name === 'aqPerson') HUM.list.delete(o); }); return fo.apply(this, roots); });
  // a walk with swinging arms and bending elbows and knees, a little bob, sway and twist through the hips and shoulders;
  // amt 0..1 walks (0.75 is a normal stroll), above 1 runs; near 0 stands still and breathes and looks around
  function animPerson(m, phase, amt, wave){
    const ud = m.userData; if (!ud.legs) return;
    const k = ud.skirt ? 0.45 : 1, run = clamp(amt - 1, 0, 1), a = Math.min(amt, 1.6), s = Math.sin(phase), c = Math.cos(phase);
    const L = ud.legs, A = ud.arms, sp = ud.spine, hd = ud.head;
    const st = (0.6 + run * 0.35) * a * k;
    L[0].rotation.x = s * st; L[1].rotation.x = -s * st; L[0].rotation.z = 0; L[1].rotation.z = 0;
    for (let i = 0; i < 2; i++){ const kn = Math.max(0, Math.sin(phase + (i ? Math.PI : 0) - 1.35)); L[i].userData.knee.rotation.x = (0.08 + (1.05 + run * 0.6) * kn) * Math.min(1, a) * (ud.skirt ? 0.6 : 1) + run * 0.15; }
    ud.root.position.y = (Math.abs(c) * (0.045 + run * 0.05) - 0.01) * Math.min(1, a);
    ud.root.rotation.z = s * 0.025 * Math.min(1, a);
    const idle = amt < 0.12, t = game.time + (ud.seed || 0);
    if (sp){ sp.rotation.y = s * (0.1 + run * 0.06) * Math.min(1, a); sp.rotation.x = 0.03 * a + run * 0.2 + (idle ? Math.sin(t * 1.7) * 0.015 : 0); }
    if (hd){ hd.rotation.y = idle ? Math.sin(t * 0.37) * 0.45 * Math.max(0, Math.sin(t * 0.13)) : -(sp ? sp.rotation.y : 0) * 0.9; hd.rotation.x = -(sp ? sp.rotation.x : 0) * 0.7; }
    if (wave){ A[0].rotation.x = 0; A[0].rotation.z = -0.1; A[0].userData.knee.rotation.x = -0.2; A[1].rotation.z = 2.6 + Math.sin(phase * 2) * 0.4; A[1].rotation.x = 0; A[1].userData.knee.rotation.x = -0.4; }
    else {
      const sw = (0.5 + run * 0.5) * a;
      for (let i = 0; i < 2; i++){ const ax = (i ? s : -s) * sw; A[i].rotation.x = ax; A[i].rotation.z = (i ? 1 : -1) * (0.08 + 0.04 * a + (idle ? 0.02 : 0)); A[i].userData.knee.rotation.x = -(0.2 + 0.3 * a) - Math.max(0, -ax) * 0.8 - run * 1.0; }
    }
    // things in the hand: an umbrella held up, a phone being read
    const cy = ud.carry || (ud.dress && ud.dress.f & 512 ? 'umb' : ud.dress && ud.dress.f & 256 ? 'phone' : null);
    if (cy === 'umb' && !wave){ A[1].rotation.x = -0.45; A[1].rotation.z = 0.22; A[1].userData.knee.rotation.x = -2.35; }
    else if (cy === 'phone' && !wave){ A[1].rotation.x = -0.3; A[1].rotation.z = 0.12; A[1].userData.knee.rotation.x = -1.55; if (hd) hd.rotation.x = 0.38; }
  }
  // still poses: sit (on a bench or a step), squat (a vendor on the pavement), film (phone held up), phone (reading),
  // talk (waving a hand while chatting), drink (a glass of tea), cheer, hands on hips (a shopkeeper) and sleep (lying down)
  function humPose(m, pose, t){
    const ud = m.userData, L = ud.legs, A = ud.arms, sp = ud.spine, hd = ud.head; if (!L) return;
    t = t || 0; const sd = ud.seed || 0;
    animPerson(m, 0, 0.02, false);
    if (pose === 'sit' || pose === 'squat' || pose === 'sitfloor'){
      const sq = pose === 'squat', fl = pose === 'sitfloor';
      L.forEach((l, i) => { l.rotation.x = sq ? -2.0 : fl ? -1.5 : -1.5; l.rotation.z = (i ? 1 : -1) * (sq ? 0.25 : fl ? 0.35 : 0.08); l.userData.knee.rotation.x = sq ? 2.5 : fl ? 2.6 : 1.5; });
      A.forEach((a, i) => { a.rotation.x = sq ? -0.9 : -0.5; a.rotation.z = (i ? 1 : -1) * 0.12; a.userData.knee.rotation.x = sq ? -0.6 : -0.7; });
      ud.root.position.y = sq ? -0.47 : fl ? -0.8 : 0; if (sp) sp.rotation.x = sq ? 0.35 : 0.08;
    }
    if (pose === 'film'){ A.forEach((a, i) => { a.rotation.x = -1.45; a.rotation.z = i ? -0.32 : 0.32; a.userData.knee.rotation.x = -0.45; }); if (hd) hd.rotation.set(0.05, 0, 0); }
    if (pose === 'phone'){ A[1].rotation.x = -0.3; A[1].rotation.z = 0.12; A[1].userData.knee.rotation.x = -1.55; A[0].rotation.x = -0.25; A[0].userData.knee.rotation.x = -1.3; if (hd) hd.rotation.x = 0.4; }
    if (pose === 'talk'){ const s = Math.sin(t * 3.1 + sd); A[1].rotation.x = -0.5 + s * 0.25; A[1].rotation.z = 0.25; A[1].userData.knee.rotation.x = -1.2 + s * 0.4; if (hd) hd.rotation.y = Math.sin(t * 0.7 + sd) * 0.3; }
    if (pose === 'drink'){ const up = Math.max(0, Math.sin(t * 0.8 + sd)) ** 4; A[1].rotation.x = -0.35 - up * 0.6; A[1].rotation.z = 0.15; A[1].userData.knee.rotation.x = -1.6 - up * 0.8; if (hd) hd.rotation.x = -up * 0.25; }
    if (pose === 'cheer'){ const s = Math.sin(t * 6 + sd); A.forEach((a, i) => { a.rotation.x = -0.3; a.rotation.z = (i ? 1 : -1) * (2.5 + s * 0.3); a.userData.knee.rotation.x = -0.3; }); ud.root.position.y = Math.max(0, s) * 0.08; }
    if (pose === 'hips'){ A.forEach((a, i) => { a.rotation.x = 0.1; a.rotation.z = (i ? 1 : -1) * 0.55; a.userData.knee.rotation.x = -1.6; }); }
    if (pose === 'pull'){ const s = Math.sin(t * 2); A.forEach((a, i) => { a.rotation.x = -2.6 - s * 0.35; a.rotation.z = (i ? 1 : -1) * 0.2; a.userData.knee.rotation.x = -0.3; }); }
    if (pose === 'sleep'){ m.rotation.z = Math.PI / 2; L.forEach(l => { l.rotation.x = -0.4; l.userData.knee.rotation.x = 0.8; }); A.forEach(a => { a.rotation.x = -0.6; a.userData.knee.rotation.x = -1.2; }); }
  }
}
