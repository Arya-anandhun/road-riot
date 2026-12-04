import crypto from 'node:crypto';
import { describe, it, expect } from 'vitest';
// @ts-ignore (plain ESM build helpers)
import { assembleWithCore, legacyFiles, threeText } from '../../tools/rr-assemble.mjs';
// @ts-ignore
import { buildCore } from '../../tools/core-bundle.mjs';
import original from '../fixtures/original.json';
import pkg from '../../package.json';
import threePkg from '../../node_modules/three/package.json';

const sha = (s: string) => crypto.createHash('sha256').update(s).digest('hex');

// Until refactor Step 3 this test proved the build was the old one-file game byte for byte. Step 3 changed the code on
// purpose (typed core, wrap(), `game` state), so "same game" is now proven by behaviour instead:
//   tests/layout-hash.spec.ts (the city did not move), tests/smoke.spec.ts (every mode and feature group),
//   tests/saves.spec.ts (old saves load and keep cash, cars and progress), and the unit tests in this folder.
// tests/fixtures/original.json keeps the hashes of the last one-file game for reference.
describe('the build', () => {
  it('three.js is the pinned npm release, bundled as the global THREE', async () => {
    // the one-file game had r128 inline (original.threeInline); since Step 5 the build bundles whatever package.json pins
    const pin: string = pkg.dependencies.three, rev = pin.split('.')[1];
    expect(threePkg.version).toBe(pin);
    const t: string = await threeText();
    expect(t.startsWith('var THREE=')).toBe(true);
    expect(t).toContain('@license');
    const g: any = new Function('self', 'window', t + '; return THREE;')({}, {});
    expect(g.REVISION).toBe(rev);
    expect(typeof g.WebGLRenderer).toBe('function');
    expect(sha(t)).not.toBe(original.threeInline);
    const page: string = await assembleWithCore({ mode: 'artifact' });
    expect(page).toContain('<script id="three-js">' + t + '</script>');
  });
  it('puts the core bundle at the top of the one game IIFE, before the legacy files', async () => {
    const core = await buildCore();
    const page: string = await assembleWithCore({ mode: 'artifact' });
    const at = page.indexOf('(() => {\n' + core);
    expect(at).toBeGreaterThan(0);
    expect(page.indexOf('const { game } = RR_CORE;')).toBeGreaterThan(at);
    expect(page.match(/var RR_CORE = /g)).toHaveLength(1);
  });
  it('debug hooks are only in dev/test builds', async () => {
    expect(legacyFiles(undefined, { debug: false }).some((f: string) => /debug/.test(f))).toBe(false);
    expect(legacyFiles(undefined, { debug: true })).toContain('zz-debug.js');
    expect(await assembleWithCore({ mode: 'pages', base: '/road-riot/' })).not.toContain('window.__rr = ');
    expect(await assembleWithCore({ mode: 'test' })).toContain('window.__rr = ');
  });
});
