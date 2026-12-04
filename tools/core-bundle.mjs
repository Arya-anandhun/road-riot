// Bundles the typed core (src/core/index.ts) into a small IIFE, `var RR_CORE = (function(exports){ … })({});`,
// with rolldown (the bundler inside Vite). tools/rr-assemble.mjs puts it at the very top of the game's one IIFE, so it
// is a local of the game scope (not a window global) and is ready before any src/legacy/*.js file runs.
// Same text in every build (artifact, Pages, test, dev), not minified (it is small and stays readable).
import path from 'node:path';
import { rolldown } from 'rolldown';
import { ROOT } from './rr-assemble.mjs';

export const CORE_ENTRY = 'src/core/index.ts';
export const CORE_NAME = 'RR_CORE';

/** @returns {Promise<string>} the bundle, ending with a newline */
export async function buildCore(root = ROOT){
  const bundle = await rolldown({ input: path.join(root, CORE_ENTRY), platform: 'browser', logLevel: 'warn', treeshake: false });
  try {
    const { output } = await bundle.generate({ format: 'iife', name: CORE_NAME, exports: 'named', minify: false, comments: { legal: false, annotation: false, jsdoc: false } });
    const code = output[0].code.replace(/\n*$/, '\n');
    if (!code.startsWith('var ' + CORE_NAME + ' =')) throw new Error('core-bundle: unexpected output start: ' + code.slice(0, 80));
    return code;
  } finally { await bundle.close(); }
}

// ---------------------------------------------------------------------------------------------------------------------
// The real modules (refactor Step 4): src/modules/index.ts lists them in boot order. They are bundled like the core into
// `var RR_MODULES = (function(exports, core){ … })({}, RR_CORE);`, placed right after the core inside the game IIFE.
// '@core' is NOT bundled again: it is the RR_CORE instance (one game state, one hook list). tools/rr-assemble.mjs puts
// `RR_MODULES.boot('NNN-x');` between the legacy files where each module's slot sorts, so a converted chunk still runs at
// exactly the place its legacy file did.
export const MODULES_ENTRY = 'src/modules/index.ts';
export const MODULES_NAME = 'RR_MODULES';
export const CORE_ID = '@core';

/** @returns {Promise<{ code: string, slots: string[] }>} the bundle (ending with a newline) and the slots in boot order */
export async function buildModules(root = ROOT, core){
  const coreDir = path.join(root, 'src/core') + path.sep;
  const bundle = await rolldown({
    input: path.join(root, MODULES_ENTRY), platform: 'browser', logLevel: 'warn', treeshake: false,
    external: [CORE_ID],
    plugins: [{
      name: 'rr-core-only-via-@core',
      resolveId(id, importer){
        if (importer && id.startsWith('.') && (path.resolve(path.dirname(importer), id) + path.sep).startsWith(coreDir))
          throw new Error(`${path.relative(root, importer)}: import the core as '${CORE_ID}', not '${id}' (it would be bundled twice)`);
        return null;
      },
    }],
  });
  let code;
  try {
    // strict: false — no "use strict": converted chunks keep the legacy (sloppy-mode) semantics for now
    const { output } = await bundle.generate({ format: 'iife', name: MODULES_NAME, exports: 'named', globals: { [CORE_ID]: CORE_NAME },
      strict: false, minify: false, comments: { legal: false, annotation: false, jsdoc: false } });
    code = output[0].code.replace(/\n*$/, '\n');
  } finally { await bundle.close(); }
  if (!code.startsWith('var ' + MODULES_NAME + ' =')) throw new Error('modules-bundle: unexpected output start: ' + code.slice(0, 80));
  // the slots, by running the bundle's top level in a sandbox (modules only declare things there; init() does the work)
  const vm = await import('node:vm');
  let slots;
  try { slots = vm.runInNewContext((core ?? await buildCore(root)) + code + ';' + MODULES_NAME + '.slots()', {}); }
  catch (e){ throw new Error('modules-bundle: a module does work at its top level (move it into init()): ' + e.message); }
  return { code, slots: [...slots] };
}

// ---------------------------------------------------------------------------------------------------------------------
// three.js (refactor Step 5): npm `three` is ES modules only since r160 (build/three.min.js was deprecated in r150 and
// is gone), so the game's global THREE is bundled here from three's ES module build into one minified IIFE,
// `var THREE = (function(exports){ … })({});`, with its licence comment. tools/rr-assemble.mjs puts it in
// <script id="three-js"> before the game. Cached per three version (the dev server rebuilds the page on every save).
export const THREE_NAME = 'THREE';
const threeCache = new Map();

/** @returns {Promise<string>} three.js as a classic script that defines the global THREE (no trailing newline) */
export async function buildThree(root = ROOT){
  const fs = await import('node:fs');
  const dir = path.join(root, 'node_modules/three');
  const version = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).version;
  // stale node_modules (e.g. after pulling a three.js upgrade without `npm ci`) would ship the old engine with new game code
  const want = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8')).dependencies?.three;
  if (want && want.replace(/^[\^~]/, '') !== version) throw new Error(`three-bundle: node_modules has three ${version} but package.json wants ${want}; run npm ci`);
  if (threeCache.has(version)) return threeCache.get(version);
  const bundle = await rolldown({ input: path.join(dir, 'build/three.module.js'), platform: 'browser', logLevel: 'warn' });
  let code;
  try {
    const { output } = await bundle.generate({ format: 'iife', name: THREE_NAME, exports: 'named', minify: true,
      comments: { legal: true, annotation: false, jsdoc: false } });
    code = output[0].code.replace(/\n*$/, '');
  } finally { await bundle.close(); }
  if (!/var THREE\s*=/.test(code.slice(0, 600))) throw new Error('three-bundle: unexpected output start: ' + code.slice(0, 120));
  if (/<\/script/i.test(code)) throw new Error('three-bundle: the bundle contains </script');
  threeCache.set(version, code);
  return code;
}
