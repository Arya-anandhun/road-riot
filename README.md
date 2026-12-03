# Road Riot

An open-world driving game set in Chennai, for one young player and their friends: free roam, races, drag races,
rally, stunts, police chases, jobs, a career, planes, trains, islands, hills, a port, an airport and even space.
It runs in the browser with three.js r128 (WebGL), plays on its claude.ai artifact page and on GitHub Pages.
All pictures, music and sounds are original (no real brands, cars, games or logos).

## Quick start

```sh
npm install
npm run dev            # http://localhost:5173 , reloads when you save a file under src/ or index.html
```

The dev page has the test hooks: in the console `__rr()` (player, keys, setDay, placePlayer, ...),
`__ev('code')` (runs code inside the game's scope), `__pump(n)` / `__resume()` (run frames by hand).

## Build

| Command | Output | What for |
| --- | --- | --- |
| `npm run build:pages` | `dist/` | GitHub Pages, base `/road-riot/`; pictures and sounds are files in `dist/assets/hf/` |
| `npm run build:artifact` | `dist-artifact/index.html` | claude.ai: ONE self-contained file (three.js, art and sound inlined) |
| `npm run build:test` | `dist-test/` | like Pages (base `/`) plus the test hooks; used by the Playwright tests |

## Test

```sh
npm run typecheck      # tsc --noEmit
npm test               # Vitest unit tests (tests/unit), incl. "the build is the one-file game byte for byte"
npm run test:smoke     # builds dist-test/, serves it with vite preview on :8891, runs tests/*.spec.ts in Chrome
npm run test:all       # all of the above + both builds
```

- `tests/smoke.spec.ts` starts every mode and feature group (steps in `tests/smoke-steps.js`) and fails on any page error.
  Each step's value is saved to `test-results/smoke-results.json`; compare two runs with `node tools/compare-smoke.mjs a.json b.json`.
- `tests/layout-hash.spec.ts` checks the city has not moved (buildings, roads, walls, road spots, areas, ground heights)
  against `tests/fixtures/layout-hash.json` (recorded from the original one-file game with `tools/record-layout-hash.mjs`).
- Locally the tests use your installed Google Chrome with the GPU; in CI (or with `PW_CHROMIUM=1`) Playwright's Chromium
  with SwiftShader (`npx playwright install chromium` first). `PORT=...` changes the preview port.

## Publish

- **claude.ai**: `npm run build:artifact`, then publish `dist-artifact/index.html` exactly like the old `index.html`
  (same shape: the first line is the `<!doctype …><body>` wrapper and the last line `</body></html>`; the publish routine
  strips them with `sed '1d;$d' dist-artifact/index.html`). Today it is byte-identical to the last one-file `index.html`.
- **GitHub Pages**: push to `main`; `.github/workflows/pages.yml` builds `dist/` and deploys it to
  https://crosswinndd.github.io/road-riot/ (Settings → Pages → Source: GitHub Actions).
- CI (`.github/workflows/ci.yml`) runs typecheck, unit tests, both builds and the Playwright tests on every push and PR.

## Folder layout

```
index.html               the shell: head, then directives that pull in the pieces below (see tools/rr-assemble.mjs)
src/legacy/NNN-*.js      the game, cut into ordered files; concatenated in file-name order into ONE IIFE at build time
src/legacy/zz-debug.js   test hooks (__rr, __ev, __f); only in dev and test builds
src/debug/frame-pump.js  the manual frame pump (__pump, __resume); only in dev and test builds
src/styles/NNN-*.css     the CSS, by area / feature group (src/styles/hf/loading.css: the loading screen)
src/ui/templates/*.html  the HTML: HUD, menu, overlays, by feature group (hf/loading.html: the loading screen)
src/core/                typed helpers for the next refactor steps (format, rng; tested against the legacy code)
src/assets/hf-manifest.json  the art/sound keys, files and MIME types (order matters)
public/assets/hf/        the pictures, songs and sound effects as real files
tests/                   Playwright (smoke, layout hash) and Vitest (tests/unit) tests, fixtures
tools/                   build helpers: rr-assemble.mjs, vite-legacy-concat.mjs, split-legacy.mjs, recorders
docs/ARCHITECTURE.md     how the game is put together and where the refactor is going
```

## Adding a feature

1. Pick the feature-group file it belongs to, or add a new one, e.g. `src/legacy/705-AS-my-feature.js` (the number sets
   where it runs: after everything it uses, before `710-G-settings-admin-abuse.js` and `740-start.js`). Everything in
   the game is in scope (it is all one IIFE); use the plug-in points (`onHook`, `MARK_FINDERS`, `LAND_TESTS`, `AREAS`…).
2. CSS goes in a new `src/styles/NNN-AS-my-feature.css`, HTML in `src/ui/templates/NNN-AS-my-feature.html`
   (number them after the group they follow; menu tiles go inside the menu: between `120-menu-…` and `130-garage-…`).
3. Add a step to `tests/smoke-steps.js` (before the last one) and run `npm run test:smoke`.
4. Game rules: no real brands; three.js r128 core only (global `THREE`); localStorage only through `store`;
   money with `fmtR` / `addCash`; respect `SET` (Settings).
5. The byte-identity test (`tests/unit/build.test.ts`) guards the refactor. Once you change the game on purpose, update
   the hashes in `tests/fixtures/original.json` (`indexHtml`, `legacyBody`) — and if the city layout is meant to change,
   re-record `tests/fixtures/layout-hash.json`.

`node tools/split-legacy.mjs [one-file.html]` re-creates `src/` from a one-file `index.html` (default: the last
one-file commit); it checks the rebuilt page is identical. Don't run it after editing `src/` (it overwrites).
