#!/usr/bin/env node
// Splits the old one-file Road Riot (index.html, ~36,500 lines) into the project layout, without changing a byte of the game:
//   src/legacy/NNN-name.js        the game IIFE body, cut at section comments and /*@@JS_X@@*/ anchors
//   src/styles/NNN-name.css       the main <style> block, cut at /*@@CSS_X@@*/ anchors
//   src/styles/hf/loading.css     the <style id="hf-css"> block
//   src/ui/templates/NNN-name.html  the HTML body (HUD, menu, overlays), cut at <!--@@MENU_X@@--> / <!--@@HTML_X@@--> anchors
//   src/ui/templates/hf/loading.html  the #hfLoad loading screen (its picture is a placeholder)
//   public/assets/hf/...          the Higgsfield pictures and sounds as real files (decoded from base64)
//   src/assets/hf-manifest.json   their keys (in the original order), files and MIME types
//   index.html                    the shell that tools/rr-assemble.mjs turns back into the one-file game
// It then rebuilds the artifact from those pieces and checks that it equals the input byte for byte.
//
// Usage: node tools/split-legacy.mjs [one-file-index.html]
//   (without an argument it reads index.html from the last one-file commit, BASE_COMMIT below)
// Anything you changed by hand in the generated files is overwritten, except debug-only legacy files (zz-debug.js).
// HISTORICAL (refactor Step 1): it only works on a checkout from before Step 5, when npm three was pinned to 0.128.0
// (build/three.min.js inlined on one line as <script id="three-r128">). The build now bundles newer three from ES modules.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ROOT, assemble, isDebugFile } from './rr-assemble.mjs';

const BASE_COMMIT = '572a9f47d414b45fa7865075e77398e219e65900';
const arg = process.argv[2];
const SRC = arg ? fs.readFileSync(arg, 'utf8') : execFileSync('git', ['show', BASE_COMMIT + ':index.html'], { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
const L = SRC.split('\n');

// short names for the feature groups (anchors); used in file names
const GROUPS = {
  A: 'phone-radio', B: 'street-life-witnesses', C: 'two-leads-property-heist', D: 'circuit-racing-rewind', E: 'tuning-paint-photo',
  F: 'levels-festival-floods', H: 'garage-400-cars', I: 'busy-roads', J: 'new-districts', K: 'city-jobs-story',
  L: 'south-expressway-countryside', M: 'damage-mechanics-fuel', N: 'traffic-lights', O: 'shiny-cars-glowing-city', P: 'weather-speed-fx',
  Q: 'driving-feel-crashes', R: 'chases-drag-races', S: 'stunt-park-night-meet', T: 'menu-helpers', U: 'brush-stroke-ui',
  V: 'rally-country', W: 'body-kits-wheels', X: 'friends-online', Y: 'street-crews', Z: 'smooth-bodies', ZZ: 'wheels-cabins-dirt',
  AA: 'replays-dents', AB: 'festival-nights-traffic', AC: 'airport-helicopters', AD: 'mukil-hills-toy-train', AE: 'container-port-lorries',
  AF: 'lakes-phone-controls', AG: 'tidy-hud', AH: 'fair-race-starts', AI: 'real-driving', AJ: 'street-life-traffic',
  AK: 'road-hazards-landmarks', AL: 'street-surprises-velu', AM: 'career-mission-board', AN: 'big-moments', AO: 'ultra-shaders',
  AP: 'surfaces-haze', AQ: 'people-city-life', AR: 'city-sounds', G: 'settings',
};

const must = (i, what) => { if (i < 0) throw new Error('split-legacy: cannot find ' + what); return i; };
const find = (pred, from = 0, what = '') => { for (let i = from; i < L.length; i++) if (pred(L[i])) return i; return must(-1, what); };
const at = s => l => l.startsWith(s);

// ---- the page's outline -------------------------------------------------------------------------------------------
const iStyle = find(l => l === '<style>', 0, '<style>');
const iStyleEnd = find(l => l === '</style>', iStyle, '</style>');
const iThreeNote = find(at('<!-- three.js r128'), iStyleEnd, 'three.js comment');
const iHfCss = find(at('<style id="hf-css">'), iThreeNote, 'hf-css');
const iHfLoad = find(at('<div id="hfLoad">'), iHfCss, '#hfLoad');
const iHfData = find(at('<script id="rr-hf-data">'), iHfLoad, 'rr-hf-data');
const iThree = find(at('<script id="three-r128">'), iHfData, 'three-r128');
if (L[iThree + 1] !== '<script>' || L[iThree + 2] !== '(() => {') throw new Error('split-legacy: the game script must follow three.js and start with (() => {');
const iBody0 = iThree + 3;
let iBodyEnd = L.lastIndexOf('})();'); must(iBodyEnd, '})();');
if (L[iBodyEnd + 1] !== '</script>') throw new Error('split-legacy: })(); must be followed by </script>');
if (iHfLoad !== iHfCss + 1 || iHfData !== iHfLoad + 1 || iThree !== iHfData + 1) throw new Error('split-legacy: unexpected order of the hf / three lines');

// ---- helpers ------------------------------------------------------------------------------------------------------
const rm = d => fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });
const write = (f, s) => { const p = path.join(ROOT, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };
const SEP = /^(\/\/ ---|\/\* --- \*\/|<!-- --- -->)$/;
const ANCHOR = /^(?:\/\*@@(?:JS|CSS)_(\w+)@@\*\/|<!--@@(?:HTML|MENU)_(\w+)@@-->)$/;
const anchorOf = l => { const m = l.match(ANCHOR); return m ? (m[1] || m[2]) : null; };
const kindOf = l => l.startsWith('<!--@@MENU_') ? 'menu-' : '';

/**
 * Cut lines [a, b) into files. named: [[linePrefix, name]] (first match at or after the previous cut);
 * every anchor line (with the separator line just above it) also starts a file. A group with nothing but
 * anchors/separators/blank lines is merged into the next one.
 */
function cutRegion(a, b, named){
  const cuts = [{ i: a, name: named[0][1] }];
  let from = a;
  for (const [p, name] of named.slice(1)){
    const i = find(at(p), from, p); if (i >= b) throw new Error('split-legacy: ' + p + ' is outside its region');
    cuts.push({ i, name }); from = i + 1;
  }
  for (let i = a; i < b; i++){
    const g = anchorOf(L[i]); if (!g) continue;
    const ci = i > a && SEP.test(L[i - 1]) ? i - 1 : i;
    cuts.push({ i: ci, name: GROUPS[g] || g.toLowerCase(), anchor: g, kind: kindOf(L[i]) });
  }
  cuts.sort((x, y) => x.i - y.i);
  for (let k = 1; k < cuts.length; k++) if (cuts[k].i === cuts[k - 1].i) throw new Error('split-legacy: two cuts at line ' + (cuts[k].i + 1));
  // merge empty groups forward
  const groups = [];
  let carry = [];
  for (let k = 0; k < cuts.length; k++){
    const s = cuts[k].i, e = k + 1 < cuts.length ? cuts[k + 1].i : b;
    const empty = L.slice(s, e).every(l => !l.trim() || SEP.test(l) || ANCHOR.test(l));
    if (empty && k + 1 < cuts.length){ carry.push(cuts[k]); continue; }
    const all = [...carry, cuts[k]]; carry = [];
    const anchors = all.filter(c => c.anchor);
    const ls = anchors.map(c => c.anchor), letters = ls.length > 3 ? ls[0] + '-to-' + ls[ls.length - 1] : ls.join('-');
    const name = (anchors.length ? anchors[0].kind + letters + '-' : '') + cuts[k].name;
    groups.push({ s: all[0].i, e, name });
  }
  return groups.map((g, n) => ({ file: String(n * 10).padStart(3, '0') + '-' + g.name, text: L.slice(g.s, g.e).map(l => l + '\n').join('') }));
}

// ---- JS: the game IIFE body ---------------------------------------------------------------------------------------
const H = '/* ================= ';
const jsFiles = cutRegion(iBody0, iBodyEnd, [
  [null, 'helpers-rng-store'],
  [H + 'renderer & scene', 'renderer-post'],
  [H + 'city layout', 'city-layout-ground-backdrop'],
  [H + 'buildings', 'buildings-landmarks'],
  [H + 'trees', 'trees-nature-sea-view-hill'],
  [H + 'street detail', 'street-detail-beach-ramps-labels'],
  [H + 'cars =', 'cars'],
  [H + 'group Z: smooth', 'Z-car-bodies'],
  [H + 'showroom', 'showroom-person'],
  [H + 'physics', 'physics'],
  [H + 'save / garage data', 'save-accounts-player'],
  [H + 'traffic =', 'traffic-pedestrians'],
  [H + 'police, helicopter', 'police-code-red'],
  [H + 'coins', 'coins-missions-story'],
  [H + 'race =', 'race'],
  [H + 'environment', 'environment-day-night-rain'],
  [H + 'input', 'input-audio'],
  [H + 'HUD helpers', 'hud-minimap'],
  [H + 'game state', 'game-state'],
  [H + 'garage UI', 'garage-character-admin-intro-slots'],
  [H + 'per-frame: player car', 'frame-player-blaster-online-police'],
  [H + 'world: airports', 'world-airports-islands-planes'],
  [H + 'island activities: something', 'island-activities-world-map'],
  [H + 'space:', 'space'],
  [H + 'things to do in the Solar System', 'solar-system-activities'],
  [H + 'fun:', 'fun-combos-drift-radio'],
  [H + 'main loop', 'main-loop-plug-in-points'],
  [H + 'water: better water', 'water'],
  [H + 'settings:', 'settings-admin-abuse'],
  [H + 'the speedometer', 'speedometer'],
  [H + 'Higgsfield art and sound', 'hfx-art-sound'],
  ['requestAnimationFrame(frame);', 'start'],
]);

// ---- CSS: the main <style> block ------------------------------------------------------------------------------------
const cssFiles = cutRegion(iStyle + 1, iStyleEnd, [
  [null, 'base-layout-hud'],
  ['/* overlays */', 'overlays'],
  ['/* garage */', 'garage'],
  ['/* the tribute intro', 'intro'],
  ['/* touch */', 'touch'],
]);

// ---- HTML body: HUD, menu, overlays ---------------------------------------------------------------------------------
const htmlFiles = cutRegion(iStyleEnd + 1, iThreeNote, [
  [null, 'canvas-hud'],
  ['<div class="overlay" id="menu">', 'menu'],
  ['<div class="overlay" id="garage" hidden>', 'garage-character-map-race-pick'],
]);

// ---- write everything ----------------------------------------------------------------------------------------------
for (const f of fs.existsSync(path.join(ROOT, 'src/legacy')) ? fs.readdirSync(path.join(ROOT, 'src/legacy')) : [])
  if (!isDebugFile(f)) fs.rmSync(path.join(ROOT, 'src/legacy', f));
rm('src/styles'); rm('src/ui/templates'); rm('public/assets/hf');
for (const f of jsFiles) write('src/legacy/' + f.file + '.js', f.text);
for (const f of cssFiles) write('src/styles/' + f.file + '.css', f.text);
for (const f of htmlFiles) write('src/ui/templates/' + f.file + '.html', f.text);

// hf-css and the loading screen
write('src/styles/hf/loading.css', L[iHfCss].slice('<style id="hf-css">'.length, -'</style>'.length) + '\n');
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'audio/mp4': 'm4a', 'audio/mpeg': 'mp3', 'audio/ogg': 'ogg', 'audio/wav': 'wav' };
const saveData = (uri, file) => {
  const m = uri.match(/^data:([\w/.+-]+);base64,(.*)$/s); if (!m) throw new Error('split-legacy: not a base64 data URI for ' + file);
  const buf = Buffer.from(m[2], 'base64'); if (buf.toString('base64') !== m[2]) throw new Error('split-legacy: base64 does not round-trip for ' + file);
  const f = 'assets/hf/' + file + '.' + (EXT[m[1]] || 'bin'); write('public/' + f, buf); return { file: f, mime: m[1] };
};
const loadM = L[iHfLoad].match(/^(<div id="hfLoad"><img alt="" src=")(data:[^"]+)(".*)$/); if (!loadM) throw new Error('split-legacy: #hfLoad line changed shape');
const manifest = { loading: saveData(loadM[2], 'loading'), img: {}, snd: {} };
write('src/ui/templates/hf/loading.html', loadM[1] + '%HF_LOADING_SRC%' + loadM[3] + '\n');
const hfPre = '<script id="rr-hf-data">window.HF_DATA = ', hfPost = ';</script>';
if (!L[iHfData].startsWith(hfPre) || !L[iHfData].endsWith(hfPost)) throw new Error('split-legacy: rr-hf-data line changed shape');
const HF = JSON.parse(L[iHfData].slice(hfPre.length, -hfPost.length));
for (const g of Object.keys(HF)){ if (g !== 'img' && g !== 'snd') throw new Error('split-legacy: unknown HF_DATA group ' + g); for (const k in HF[g]) manifest[g][k] = saveData(HF[g][k], g + '/' + k); }
write('src/assets/hf-manifest.json', JSON.stringify(manifest, null, 2) + '\n');

// three.js: the inline copy must be the npm three@0.128.0 build
const inlineThree = L[iThree].slice('<script id="three-r128">'.length, -'</script>'.length);
if (!inlineThree.includes('REVISION="128"') && !inlineThree.includes('"128"')) throw new Error('split-legacy: the inline three.js is not r128');

// the shell
const shell = [
  ...L.slice(0, iStyle),
  '<!--@rr:styles-->',
  '<!--@include src/ui/templates/-->',
  ...L.slice(iThreeNote, iHfCss),
  '<!--@rr:hf-css-->',
  '<!--@rr:hf-loading-->',
  '<!--@rr:hf-data-->',
  '<!--@rr:three-->',
  '<!--@rr:debug-pump-->',
  '<!--@rr:game-->',
  ...L.slice(iBodyEnd + 2),
].join('\n');
write('index.html', shell);

// ---- self-check: the artifact build of these pieces is the input, byte for byte ------------------------------------
const back = assemble({ mode: 'artifact', shell, core: '', three: inlineThree }).replace('<script id="three-js">', '<script id="three-r128">');
if (back !== SRC){
  let i = 0; while (i < back.length && back[i] === SRC[i]) i++;
  throw new Error('split-legacy: rebuilt page differs at byte ' + i + ': ' + JSON.stringify(SRC.slice(i, i + 80)) + ' vs ' + JSON.stringify(back.slice(i, i + 80)));
}
console.log(`split-legacy: ${jsFiles.length} legacy JS files, ${cssFiles.length} CSS files, ${htmlFiles.length} HTML partials, ` +
  `${Object.keys(manifest.img).length} pictures + ${Object.keys(manifest.snd).length} sounds + loading picture; rebuilt artifact is identical (${SRC.length} bytes)`);
