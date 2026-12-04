// @ts-nocheck — converted from src/legacy/025-world-helpers.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L, provide, BUILD_TESTS, GROUND_BOXES, afterBoot } from '@core';

/** boots exactly where src/legacy/025-world-helpers.js used to run (src/modules/index.ts) */
export const slot = '025-world-helpers';

// names the legacy code reads as L.name
declare module '../../core/legacy-api' {
  interface ModuleApi {
    readonly hasGround: any;
    readonly nearestRoad: any;
    weld: any;
    mergeStatic: any;
    paintGeo: any;
    mergeColored: any;
    mergeGeos: any;
    makeLabel: any;
    inBuilding: any;
  }
}

export function init(): void {
  const { scene, ROADS, grid } = L;
  provide({ get hasGround(){ return hasGround; }, get nearestRoad(){ return nearestRoad; }, weld, mergeStatic,
    paintGeo, mergeColored, mergeGeos, makeLabel, inBuilding });
  // late binds (src/core/legacy-api.ts › afterBoot): names of modules that boot later, read from L once every module has
  // booted instead of through the facade on every call (this runs per car, per frame); before that, through L
  let inHillBox = (x, z) => L.inHillBox(x, z);
  afterBoot(() => { inHillBox = L.inHillBox; });
  /* ================= world helpers: ground and geometry (the city build calls them while it loads, before the files they came from) ================= */
  // (moved from 000-helpers-rng-store.js)
  const hasGround = (x, z) => { if (inHillBox(x, z)) return true; for (const b of GROUND_BOXES) if (x > b[0] && x < b[2] && z > b[1] && z < b[3]) return true; return false; };
  const nearestRoad = v => ROADS.reduce((p, r) => Math.abs(r - v) < Math.abs(p - v) ? r : p);
  // (moved from 060-cars.js)
  // weld several (already transformed) geometries into one: position, normal and uv
  function weld(list){
    const n = list.reduce((a, g) => a + g.attributes.position.count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let o = 0; for (const g of list){ const c = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); if (g.attributes.normal) nor.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2); o += c; }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return out;
  }
  // (moved from 060-cars.js)
  // static scenery (buildings, roofs, the loop track) is welded into one mesh per material per 160 m map square
  function mergeStatic(meshes){
    const buckets = new Map();
    for (const m of meshes){
      m.updateMatrix(); const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix);
      const key = m.material.uuid + '|' + Math.floor(m.position.x / 160) + ',' + Math.floor(m.position.z / 160) + '|' + m.castShadow + m.receiveShadow;
      if (!buckets.has(key)) buckets.set(key, { mat: m.material, cast: m.castShadow, recv: m.receiveShadow, list: [] });
      buckets.get(key).list.push(g); if (m.parent) m.parent.remove(m);
    }
    for (const B of buckets.values()){ const mesh = new THREE.Mesh(weld(B.list), B.mat); mesh.geometry.computeBoundingSphere(); mesh.castShadow = B.cast; mesh.receiveShadow = B.recv; scene.add(mesh); }
  }
  // (moved from 080-showroom-person.js)
  // each body part of a person is one mesh with its colours baked in (cheap to draw)
  function paintGeo(geo, hex){ const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(hex), a = new Float32Array(n * 3); for (let i = 0; i < n; i++){ a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  // (moved from 080-showroom-person.js)
  function mergeColored(list){ const out = mergeGeos(list), col = []; for (const g of list) col.push(...g.attributes.color.array); out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return out; }
  // (moved from 210-world-airports-islands-planes.js)
  function mergeGeos(list){
    let pos = [], nor = [];
    for (const g0 of list){ const g = g0.index ? g0.toNonIndexed() : g0; pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); }
    const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return out;
  }
  // (moved from 050-street-detail-beach-ramps-labels.js)
  function makeLabel(text, color, w){
    const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
    g.font = '700 70px Teko, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 12; g.strokeStyle = 'rgba(26,15,46,.9)'; g.strokeText(text, 256, 70); g.fillStyle = color; g.fillText(text, 256, 70);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }));
    s.scale.set(w || 20, (w || 20) / 4, 1); return s;
  }
  // (moved from 180-game-state.js)
  function inBuilding(x, z, y){
    for (const t of BUILD_TESTS) if (t(x, z, y)) return true;
    const i = Math.floor((x + 480) / 80), j = Math.floor((z + 480) / 80);
    if (i >= 0 && j >= 0 && i < 12 && j < 12) for (const B of grid[i][j]) if (y < B.h && x > B.x0 - 0.4 && x < B.x1 + 0.4 && z > B.z0 - 0.4 && z < B.z1 + 0.4) return true;
    return false;
  }
}
