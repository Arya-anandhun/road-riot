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
//   <!--@rr:three-->            three.js from npm, bundled as the global THREE (buildThree in tools/core-bundle.mjs)
//   <!--@rr:debug-pump-->       dev/test only: the manual frame pump (__pump / __resume)
//   <!--@rr:game-->             the game: the typed core (src/core, bundled by tools/core-bundle.mjs as `var RR_CORE`),
//                               the real modules (src/modules/index.ts, bundled as `var RR_MODULES`), then src/legacy/*.js
//                               concatenated in file-name order with `RR_MODULES.boot('<slot>');` lines between them,
//                               all inside ONE IIFE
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

/** the body of the game IIFE: every legacy file one after the other, byte for byte (modules: see gameParts) */
export function legacyBody(root = ROOT, opts = {}){
  return gameParts(root, opts).map(p => p.text).join('');
}

/**
 * The game IIFE's parts in order: the legacy files plus one `RR_MODULES.boot('<slot>');` line per module slot
 * (src/modules/index.ts), each slot sorted among the file names as if it were the file `<slot>.js` (so a converted
 * chunk boots exactly where its legacy file ran). A slot may not have the name of a legacy file that still exists.
 * @returns {{ name: string, text: string, slot?: string }[]}
 */
export function gameParts(root = ROOT, { debug = false, slots = [] } = {}){
  const files = legacyFiles(root, { debug });
  const parts = files.map(n => ({ name: n, text: read(root, 'src/legacy/' + n) }));
  for (const s of slots){
    if (!/^[\w.-]+$/.test(s)) throw new Error('module slot ' + JSON.stringify(s) + ': use a file-like name such as 590-AG-tidy-hud');
    if (files.includes(s + '.js')) throw new Error('module slot ' + s + ': src/legacy/' + s + '.js still exists (delete it when its module replaces it)');
    parts.push({ name: s + '.js', slot: s, text: 'RR_MODULES.boot(' + JSON.stringify(s) + ');\n' });
  }
  // the same order as listDir (plain sort of the names); stable, so modules sharing a slot keep their order
  return parts.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
}

/** the folders real modules live in (refactor Step 4); their NNN-*.css / NNN-*.html join the page's CSS / HTML */
export const MODULE_DIRS = ['src/render', 'src/world', 'src/vehicles', 'src/systems', 'src/ui', 'src/features'];

/** files named NNN-*.<ext> anywhere under the module folders (not src/ui/templates), as [base name, path from root] */
function moduleAssets(root, ext){
  const out = [];
  const visit = dir => {
    let ents; try { ents = fs.readdirSync(path.join(root, dir), { withFileTypes: true }); } catch (e){ return; }
    for (const d of ents){
      const rel = dir + '/' + d.name;
      if (d.isDirectory()){ if (rel !== 'src/ui/templates') visit(rel); }
      else if (d.isFile() && /^\d{3}-.*/.test(d.name) && d.name.endsWith(ext)) out.push([d.name, rel]);
    }
  };
  for (const d of MODULE_DIRS) visit(d);
  return out;
}

/** a page folder's files plus the modules' files of the same kind, merged by base name (the NNN- prefix sets the place) */
function mergedAssets(root, dir, ext){
  const own = listDir(root, dir).filter(n => n.endsWith(ext)).map(n => [n, dir + '/' + n]);
  const all = own.concat(moduleAssets(root, ext));
  const seen = new Set();
  for (const [n, p] of all){ if (seen.has(n)) throw new Error('two page files named ' + n + ' (' + p + ')'); seen.add(n); }
  return all.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0).map(([, p]) => read(root, p)).join('');
}

/** three.js as a classic script defining the global THREE (see buildThree in tools/core-bundle.mjs) */
export async function threeText(root = ROOT){
  const { buildThree } = await import('./core-bundle.mjs');
  return buildThree(root);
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
 * modules: the bundled modules and their slots (await buildModules(root, core)); none by default
 * three: three.js as the global THREE (await buildThree(root) from tools/core-bundle.mjs)
 */
export function assemble({ root = ROOT, mode = 'artifact', base = '/', shell, core, three, modules = { code: '', slots: [] } } = {}){
  if (typeof core !== 'string') throw new Error('assemble: pass core (await buildCore(root) from tools/core-bundle.mjs)');
  if (typeof three !== 'string') throw new Error('assemble: pass three (await buildThree(root) from tools/core-bundle.mjs)');
  const inline = mode === 'artifact', debug = mode === 'test' || mode === 'dev';
  shell = shell ?? read(root, 'index.html');
  const lines = shell.split('\n'), out = [], head = [];
  for (let i = 0; i < lines.length; i++){
    let line = lines[i];
    const last = i === lines.length - 1, nl = last ? '' : '\n';
    let m;
    if ((m = line.match(/^<!--@include (\S+?)\/?-->$/))){
      // the HUD / menu / overlay templates: plus the NNN-*.html files of the modules (sorted in by name)
      if (m[1] === 'src/ui/templates') out.push(mergedAssets(root, m[1], '.html'));
      else out.push(listDir(root, m[1]).map(n => read(root, m[1] + '/' + n)).join(''));
      continue;
    }
    if ((m = line.match(/^<!--@rr:([\w-]+)-->$/))){
      const k = m[1];
      if (k === 'styles') out.push('<style>\n' + mergedAssets(root, 'src/styles', '.css') + '</style>\n');
      else if (k === 'hf-css') out.push('<style id="hf-css">' + read(root, 'src/styles/hf/loading.css').replace(/\n$/, '') + '</style>\n');
      else if (k === 'hf-loading'){
        const t = read(root, 'src/ui/templates/hf/loading.html');
        const src = inline ? dataUri(root, hfManifest(root).loading) : base + hfManifest(root).loading.file;
        out.push(t.replace('%HF_LOADING_SRC%', () => src));
      }
      else if (k === 'hf-data') out.push(hfData(root, inline, base));
      else if (k === 'pwa'){
        // GitHub Pages only: the phone app bits (Add to Home Screen icon, full screen, offline helper). See public/sw.js.
        if (mode === 'pages') head.push(
          `<link rel="manifest" href="${base}manifest.webmanifest">\n<meta name="theme-color" content="#0b0710">\n` +
          '<meta name="mobile-web-app-capable" content="yes">\n<meta name="apple-mobile-web-app-capable" content="yes">\n' +
          '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n<meta name="apple-mobile-web-app-title" content="Road Riot">\n' +
          `<link rel="apple-touch-icon" href="${base}icons/icon-180.png">\n<link rel="icon" type="image/png" sizes="192x192" href="${base}icons/icon-192.png">\n` +
          `<script>if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('${base}sw.js', { scope: '${base}' }).catch(() => {}));</script>\n`);
      }
      else if (k === 'three') out.push('<script id="three-js">' + three + '</script>\n');
      else if (k === 'debug-pump'){ if (debug) out.push('<script>' + read(root, 'src/debug/frame-pump.js').replace(/\n$/, '') + '</script>\n'); }
      else if (k === 'game'){
        const body = legacyBody(root, { debug, slots: modules.slots });
        out.push((inline ? '<script>\n' : '<script type="text/x-road-riot" id="rr-game">\n') + '(() => {\n' + core + modules.code + body + '})();\n</script>\n');
      }
      else throw new Error('unknown directive ' + line);
      continue;
    }
    out.push(line + nl);
  }
  const html = out.join('');
  // phones read the app tags only inside <head>
  return head.length ? html.replace('</head>', () => head.join('') + '</head>') : html;
}

/** every file the page is built from (for the dev server's reload and Vite's watcher) */
export function watchedDirs(root = ROOT){
  return ['index.html', 'src', HF_MANIFEST].map(p => path.join(root, p));
}

/** assemble() with the core bundled first (what the Vite plugin and the tests use) */
export async function assembleWithCore(opts = {}){
  const { buildCore, buildModules, buildThree } = await import('./core-bundle.mjs');
  const root = opts.root || ROOT, core = await buildCore(root);
  return assemble({ ...opts, core, three: await buildThree(root), modules: await buildModules(root, core) });
}
