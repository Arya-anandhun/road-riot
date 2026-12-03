// Pull pure helpers straight out of the legacy game code (no DOM, no three.js) so unit tests can compare against them.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const helpers = fs.readFileSync(path.join(ROOT, 'src/legacy/000-helpers-rng-store.js'), 'utf8');

/** run the legacy helper lines (everything before the world extension points) and return the named values */
export function legacyHelpers(): Record<string, any> {
  const end = helpers.indexOf('/* world extension points');
  const code = helpers.slice(0, end).replace(/^const \$ = .*$/m, '');
  // eslint-disable-next-line no-new-func
  return new Function(code + '\nreturn { clamp, lerp, wrapA, fmtR, fmt, rand };')();
}
