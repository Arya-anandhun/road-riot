// Vite plugin: turns the shell index.html into the full game page (see tools/rr-assemble.mjs for the directives).
// It runs as a "post" HTML transform, so Vite never rewrites the game's CSS, HTML or scripts: the artifact build is
// byte-identical to the old one-file index.html, and the legacy files are concatenated inside ONE IIFE, in file-name
// order, so hoisting, the shared `let`s and the function wrapping between groups work exactly as before.
import path from 'node:path';
import { assemble, watchedDirs } from './rr-assemble.mjs';

/** @param {{ kind: 'artifact' | 'pages' | 'test' | 'dev' }} opts */
export default function roadRiotLegacy({ kind }){
  let base = '/', root;
  return {
    name: 'road-riot-legacy-concat',
    configResolved(c){ base = c.base; root = c.root; },
    transformIndexHtml: {
      order: 'post',
      handler(html){ return assemble({ root, mode: kind, base, shell: html }); },
    },
    configureServer(server){
      const dirs = watchedDirs(root);
      server.watcher.add(dirs);
      const reload = f => { if (dirs.some(d => f === d || f.startsWith(d + path.sep))) server.ws.send({ type: 'full-reload' }); };
      for (const ev of ['change', 'add', 'unlink']) server.watcher.on(ev, reload);
    },
  };
}
