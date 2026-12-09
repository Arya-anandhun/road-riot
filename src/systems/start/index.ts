// @ts-nocheck — converted from src/legacy/740-start.js by tools/codemods/to-module.mjs; remove this line once it is typed
import { L } from '@core';

/** boots exactly where src/legacy/740-start.js used to run (src/modules/index.ts) */
export const slot = '740-start';

export function init(): void {
  requestAnimationFrame(L.frame);
  warmShaders();
}

/* Shader warm-up: build the shader of every material in the city now, behind the loading screen and the menu, instead
   of the first time each thing comes into view (each new shader is a 50-400 ms freeze on a Mac). three's compile()
   goes through every object in the scene, hidden ones too (rain, night lamps, the police helicopter, far districts),
   and compileAsync lets the graphics driver build them on its own threads. Then one tiny picture of the whole city
   (CULL.all: nothing is left out for being off screen) builds the shadow-map shaders and uploads the textures. The
   full-screen passes that are drawn only now and then (Ultra's sun rays) are built in a scene without lights, like
   the one they are drawn in. */
function warmShaders(){
  const { renderer, scene, camera, AOX, warmList, CULL } = L;
  try {
    if (warmList.length){ const g = new THREE.Group(); g.name = 'shaderWarm'; g.visible = false; g.add(...warmList); scene.add(g); }   // hidden: never drawn
    if (L.HUM && L.HUM.fill) L.HUM.fill(scene, camera);   // the people's two big meshes are made the first time they are drawn: make them now
    if (AOX && AOX.prepEnv) AOX.prepEnv(scene);   // Ultra: the sky light first, or each shiny material would be built twice
    const passes = (AOX && AOX.passes) || [];
    if (passes.length){
      const ps = new THREE.Scene(), quad = new THREE.PlaneGeometry(2, 2);
      for (const m of passes){ const q = new THREE.Mesh(quad, m); q.frustumCulled = false; ps.add(q); }
      renderer.compileAsync(ps, camera).catch(e => console.warn('shader warm-up', e));
    }
    renderer.compileAsync(scene, camera).then(() => {
      const rt = new THREE.WebGLRenderTarget(4, 4), sm = renderer.shadowMap.needsUpdate, was = renderer.getRenderTarget();
      renderer.shadowMap.needsUpdate = true; CULL.all = true;
      try { renderer.setRenderTarget(rt); renderer.render(scene, camera); }
      finally { CULL.all = false; renderer.setRenderTarget(was); renderer.shadowMap.needsUpdate = sm; rt.dispose(); }
    }).catch(e => console.warn('shader warm-up', e));
  } catch (e){ console.warn('shader warm-up', e); }
}
