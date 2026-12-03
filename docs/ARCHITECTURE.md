# Road Riot architecture

## Today (refactor Step 2: "concatenation split")

Until December 2026 the whole game was one `index.html` (~36,500 lines, 7.7 MB): CSS, HTML, base64 art and sound
(`window.HF_DATA`), three.js r128 inline, and ONE big IIFE of game code that 45 feature groups (A…AR, G) were bolted onto
through `/*@@JS_X@@*/`, `/*@@CSS_X@@*/`, `<!--@@HTML_X@@-->` and `<!--@@MENU_X@@-->` anchors.

It is now split into files **without changing a byte of the game**:

```
index.html (shell)
  <head>, title, fonts
  <!--@rr:styles-->            <style> + src/styles/*.css (file-name order) + </style>
  <!--@include src/ui/templates/-->   HUD, menu (with MENU anchors), overlays (HTML anchors)
  <!--@rr:hf-css-->            the loading screen's CSS (src/styles/hf/loading.css)
  <!--@rr:hf-loading-->        the loading screen (src/ui/templates/hf/loading.html + public/assets/hf/loading.jpg)
  <!--@rr:hf-data-->           window.HF_DATA (art + sound) — see below
  <!--@rr:three-->             three.js r128 from npm (three@0.128.0/build/three.min.js) as the global THREE
  <!--@rr:debug-pump-->        dev/test only: __pump / __resume
  <!--@rr:game-->              <script>(() => { src/legacy/*.js in file-name order })();</script>
```

`tools/rr-assemble.mjs` expands the directives; `tools/vite-legacy-concat.mjs` runs it as a Vite `transformIndexHtml`
hook with `order: 'post'`, so Vite never touches the game's CSS, HTML or JS. Because the legacy files are concatenated
back into the same single IIFE, everything still shares one scope: hoisting, the ~90 shared top-level `let`s, the
`{ const _f = fn; fn = function(){…} }` wrapping between groups, and the load order all work exactly as before.

Proof it is the same game:
- the artifact build is byte-identical to the last one-file `index.html` (`tests/unit/build.test.ts`, sha256 in
  `tests/fixtures/original.json`); the legacy concat equals the old IIFE body; npm three r128 equals the inline copy
  (only the licence banner's line breaks differed);
- the city-layout hash (`tests/layout-hash.spec.ts`) equals the one recorded from the old file;
- the Playwright smoke test gives the same step values as the old CDP smoke (apart from random traffic/timing values).

### Builds

| mode | art/sound | debug hooks | base | out |
| --- | --- | --- | --- | --- |
| `artifact` | inline data URIs (`window.HF_DATA = {...}` as before) | no | `./` | `dist-artifact/index.html` (vite-plugin-singlefile) |
| `pages` | files in `assets/hf/`, fetched by a small loader | no | `/road-riot/` | `dist/` |
| `test` | files, loader | yes | `/` | `dist-test/` |
| dev (`vite`) | files, loader | yes | `/` | — |

The loader (in `rr-assemble.mjs`, `hfLoader`) fetches every file in `src/assets/hf-manifest.json`, turns each into the
same data URI the one-file game had (same keys, same order), sets `window.HF_DATA`, and only then starts the game script
(which waits in `<script type="text/x-road-riot" id="rr-game">`). HFX reads `window.HF_DATA` at startup and nulls it,
as before. A file that fails to load is skipped (HFX already copes with a missing key).

### The legacy files

`src/legacy/` holds ~75 files cut at the old section comments and anchors: `000-helpers-rng-store.js` …
`260-main-loop-plug-in-points.js` are the original core (renderer, city, cars, physics, traffic, police, missions,
input, audio, HUD, game state, per-frame updates, world, space, main loop, plug-in points); `270-A-…` to `700-AR-…` are the
feature groups in their original order; then `710-G-settings-admin-abuse.js`, `720-speedometer.js`, `730-hfx-art-sound.js`
and `740-start.js` (`requestAnimationFrame(frame)`). `zz-debug.js` (dev/test only) adds `window.__rr`, `__ev`, `__f`.
Empty anchors were merged into the next file (its name lists the letters, e.g. `120-N-to-Q-…`).

Things that still matter inside the one scope:
- order: the city uses the shared seeded `rand()`; later groups wrap earlier functions; hooks run in registration order;
- 56 `typeof X !== 'undefined'` guards hide circular dependencies;
- top-level `let`s (`player`, `state`, `mode`, `onFoot`, `dayT`, `save`, `cash`, `heat`, …) are shared by everything.

## Where it is going (from the refactor plan)

- **Step 3 — core APIs (TypeScript)** in `src/core/`: `state.ts` (one `G` object; legacy `let`s become getter/setter
  shims), `events.ts` (typed `onHook`/`gameEvent` with priorities), `hooks.ts` (`wrap('damageCar', next => …)` instead of
  reassigning functions), `registry.ts` (`LAND_TESTS`, `GROUND_FNS`, `AREAS`, `MARK_FINDERS`, …), `rng.ts`, `store.ts`
  (same save keys `marinaHeat.*`, `rush.*`, `roadRiot.*`), `save/` (schema, versions, migrations), `settings.ts`,
  `quality.ts`, `audio/`, `input/`, `loop.ts`; types for `CarSpec`, `Car`, `SaveData`, `Settings`, `Mission`.
  `src/core/format.ts` and `rng.ts` already exist and are unit-tested against the legacy code.
- **Step 4 — features become modules**, leaves first: `src/features/<name>/` (`index.ts` + `style.css` + `ui.html`)
  importing from core; target folders `src/render`, `src/world`, `src/vehicles`, `src/systems`, `src/ui`,
  `src/features`. `strict` TypeScript folder by folder.
- **Step 5 — three.js upgrade** (r128 → current) once systems are isolated.

After the refactor a feature is one folder that only uses core APIs, so helpers can work in parallel without anchors,
and PRs must pass CI (typecheck, build, smoke, layout hash) before `main` deploys to Pages.
