// The helpers as they were in the one-file game (a frozen copy in tests/fixtures/legacy-helpers.js), so unit tests can
// check the typed core (src/core) still behaves exactly like the original.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const helpers = fs.readFileSync(path.join(ROOT, 'tests/fixtures/legacy-helpers.js'), 'utf8');

/** run the frozen legacy helper lines and return the named values */
export function legacyHelpers(): Record<string, any> {
  // eslint-disable-next-line no-new-func
  return new Function(helpers + '\nreturn { clamp, lerp, wrapA, fmtR, fmt, rand };')();
}
