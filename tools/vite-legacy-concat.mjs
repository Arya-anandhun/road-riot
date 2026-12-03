// Vite plugin: turns the shell index.html into the full game page (see tools/rr-assemble.mjs for the directives).
// It runs as a "post" HTML transform, so Vite never rewrites the game's CSS, HTML or scripts: the artifact build is
// one file for claude.ai, and the legacy files are concatenated inside ONE IIFE, in file-name order (after the typed
// core, src/core, bundled as RR_CORE by tools/core-bundle.mjs), so hoisting and load order work exactly as before.
import path from 'node:path';
import { assembleWithCore, watchedDirs } from './rr-assemble.mjs';

/** @param {{ kind: 'artifact' | 'pages' | 'test' | 'dev' }} opts */
export default function roadRiotLegacy({ kind }){
  let base = '/', root;
  return {
    name: 'road-riot-legacy-concat',
    configResolved(c){ base = c.base; root = c.root; },
    transformIndexHtml: {
      order: 'post',
      handler(html){ return assembleWithCore({ root, mode: kind, base, shell: html }); },
    },
    configureServer(server){
      const dirs = watchedDirs(root);
      server.watcher.add(dirs);
      const reload = f => { if (dirs.some(d => f === d || f.startsWith(d + path.sep))) server.ws.send({ type: 'full-reload' }); };
      for (const ev of ['change', 'add', 'unlink']) server.watcher.on(ev, reload);
    },
  };
}
