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
