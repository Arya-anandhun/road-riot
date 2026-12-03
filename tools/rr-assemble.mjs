// Builds the game's single HTML page from the shell (index.html) and the pieces under src/.
// Used by the Vite plugin (tools/vite-legacy-concat.mjs), by the splitter's self-check and by the tests.
//
// Directives in the shell (each on a line of its own unless noted):
//   <!--@include DIR/-->        every file directly in DIR, in file-name order (one after another, as is)
//   <!--@rr:styles-->           <style> with every file in src/styles/ (file-name order) </style>
//   <!--@rr:hf-css-->            <style id="hf-css"> with src/styles/hf/loading.css (the loading screen) </style>
// (<style> tags live in directives, not in the shell, so Vite never minifies or rewrites the game's CSS)
//   <!--@rr:hf-loading-->       the #hfLoad loading screen (src/ui/templates/hf/loading.html) with its picture
//   <!--@rr:hf-data-->          window.HF_DATA: inline data URIs (artifact) or a loader that fetches public/assets/hf
//   <!--@rr:three-->            three.js r128 from npm (three/build/three.min.js), as the global THREE
//   <!--@rr:debug-pump-->       dev/test only: the manual frame pump (__pump / __resume)
//   <!--@rr:game-->             the game: the typed core (src/core, bundled by tools/core-bundle.mjs as `var RR_CORE`)
//                               then src/legacy/*.js concatenated, in file-name order, inside ONE IIFE
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const HF_MANIFEST = 'src/assets/hf-manifest.json';

const read = (root, f) => fs.readFileSync(path.join(root, f), 'utf8');
const listDir = (root, dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true })
  .filter(d => d.isFile() && !d.name.startsWith('.')).map(d => d.name).sort();

/** a debug-only legacy file: included in dev and test builds only (e.g. zz-debug.js) */
export const isDebugFile = name => /(^|[-.])debug\.js$/.test(name);

/** the legacy game files in concatenation order */
export function legacyFiles(root = ROOT, { debug = false } = {}){
  return listDir(root, 'src/legacy').filter(n => n.endsWith('.js') && (debug || !isDebugFile(n)));
}

/** the body of the game IIFE: every legacy file one after the other, byte for byte */
export function legacyBody(root = ROOT, opts = {}){
  return legacyFiles(root, opts).map(n => read(root, 'src/legacy/' + n)).join('');
}

/** three.js r128 exactly as the one-file game had it inline: the npm build with its licence banner on one line */
export function threeText(root = ROOT){
  let p;
  try { p = path.join(path.dirname(fileURLToPath(import.meta.resolve('three/package.json'))), 'build/three.min.js'); }
  catch (e){ p = path.join(root, 'node_modules/three/build/three.min.js'); }
  return fs.readFileSync(p, 'utf8').replace(/\n$/, '').replace(/\n/g, ' ');
}

// Python-style json.dumps (", " and ": "), which is how the one-file game stored HF_DATA
const pyJson = o => typeof o === 'string' ? JSON.stringify(o) : '{' + Object.keys(o).map(k => JSON.stringify(k) + ': ' + pyJson(o[k])).join(', ') + '}';

export function hfManifest(root = ROOT){ return JSON.parse(read(root, HF_MANIFEST)); }

const dataUri = (root, e) => 'data:' + e.mime + ';base64,' + fs.readFileSync(path.join(root, 'public', e.file)).toString('base64');

function hfData(root, inline, base){
  const M = hfManifest(root);
  if (inline){
    const D = {};
    for (const g of ['img', 'snd']){ D[g] = {}; for (const k in M[g]) D[g][k] = dataUri(root, M[g][k]); }
    return '<script id="rr-hf-data">window.HF_DATA = ' + pyJson(D) + ';</script>\n';
  }
  // the Pages / dev / test build: fetch the files, turn them into the same data URIs, then start the game
  const L = { img: {}, snd: {} };
  for (const g of ['img', 'snd']) for (const k in M[g]) L[g][k] = [base + M[g][k].file, M[g][k].mime];
  return '<script id="rr-hf-data">(' + hfLoader.toString() + ')(' + JSON.stringify(L) + ');</script>\n';
}

// Runs in the page (Pages / dev / test builds): fetches the Higgsfield files, turns them into the same data URIs the
// one-file game had inline (same keys, same order), sets window.HF_DATA, then starts the game script (#rr-game).
function hfLoader(M){
  const get = ([u, mime]) => fetch(u).then(r => { if (!r.ok) throw new Error(u + ' ' + r.status); return r.blob(); })
    .then(b => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(new Blob([b], { type: mime })); }));
  const D = { img: {}, snd: {} }, jobs = [];
  for (const g in M) for (const k in M[g]) jobs.push(get(M[g][k]).then(d => { D[g][k] = d; }, e => console.warn('Road Riot: could not load ' + k, e)));
  const ready = document.readyState === 'loading' ? new Promise(r => document.addEventListener('DOMContentLoaded', r, { once: true })) : Promise.resolve();
  Promise.all(jobs).then(() => ready).then(() => {
    const O = { img: {}, snd: {} }; for (const g in M) for (const k in M[g]) if (D[g][k]) O[g][k] = D[g][k];
    window.HF_DATA = O;
    const src = document.getElementById('rr-game'), s = document.createElement('script');
    s.textContent = src.textContent; src.remove(); document.body.appendChild(s);
  });
}

/**
 * mode: 'artifact' (one self-contained file), 'pages' (assets as files), 'test' and 'dev' (assets as files + debug hooks)
 * core: the bundled core (await buildCore() from tools/core-bundle.mjs); '' only for the historical split check
 */
export function assemble({ root = ROOT, mode = 'artifact', base = '/', shell, core } = {}){
  if (typeof core !== 'string') throw new Error('assemble: pass core (await buildCore(root) from tools/core-bundle.mjs)');
  const inline = mode === 'artifact', debug = mode === 'test' || mode === 'dev';
  shell = shell ?? read(root, 'index.html');
  const lines = shell.split('\n'), out = [];
  for (let i = 0; i < lines.length; i++){
    let line = lines[i];
    const last = i === lines.length - 1, nl = last ? '' : '\n';
    let m;
    if ((m = line.match(/^<!--@include (\S+?)\/?-->$/))){
      out.push(listDir(root, m[1]).map(n => read(root, m[1] + '/' + n)).join('')); continue;
    }
    if ((m = line.match(/^<!--@rr:([\w-]+)-->$/))){
      const k = m[1];
      if (k === 'styles') out.push('<style>\n' + listDir(root, 'src/styles').map(n => read(root, 'src/styles/' + n)).join('') + '</style>\n');
      else if (k === 'hf-css') out.push('<style id="hf-css">' + read(root, 'src/styles/hf/loading.css').replace(/\n$/, '') + '</style>\n');
      else if (k === 'hf-loading'){
        const t = read(root, 'src/ui/templates/hf/loading.html');
        const src = inline ? dataUri(root, hfManifest(root).loading) : base + hfManifest(root).loading.file;
        out.push(t.replace('%HF_LOADING_SRC%', () => src));
      }
      else if (k === 'hf-data') out.push(hfData(root, inline, base));
      else if (k === 'three') out.push('<script id="three-r128">' + threeText(root) + '</script>\n');
      else if (k === 'debug-pump'){ if (debug) out.push('<script>' + read(root, 'src/debug/frame-pump.js').replace(/\n$/, '') + '</script>\n'); }
      else if (k === 'game'){
        const body = legacyBody(root, { debug });
        out.push((inline ? '<script>\n' : '<script type="text/x-road-riot" id="rr-game">\n') + '(() => {\n' + core + body + '})();\n</script>\n');
      }
      else throw new Error('unknown directive ' + line);
      continue;
    }
    out.push(line + nl);
  }
  return out.join('');
}

/** every file the page is built from (for the dev server's reload and Vite's watcher) */
export function watchedDirs(root = ROOT){
  return ['index.html', 'src/core', 'src/legacy', 'src/styles', 'src/ui/templates', 'src/debug', HF_MANIFEST].map(p => path.join(root, p));
}

/** assemble() with the core bundled first (what the Vite plugin and the tests use) */
export async function assembleWithCore(opts = {}){
  const { buildCore } = await import('./core-bundle.mjs');
  return assemble({ ...opts, core: await buildCore(opts.root || ROOT) });
}
