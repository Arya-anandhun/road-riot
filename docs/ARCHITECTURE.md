# Road Riot architecture

## Today (refactor Step 3: typed core under the legacy files)

### Step 2: the "concatenation split"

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

Proof it was the same game at Step 2 (Step 3 changed the code on purpose; see below for how it is proven now):
- the artifact build was byte-identical to the last one-file `index.html` (`tests/unit/build.test.ts`, sha256 in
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

### Step 3: the typed core (`src/core/`)

`tools/core-bundle.mjs` bundles `src/core/index.ts` with rolldown (the bundler inside Vite) into
`var RR_CORE = (function(exports){ … })({});` and `tools/rr-assemble.mjs` puts it as the first statement INSIDE the game
IIFE in every build (artifact, Pages, test, dev). So the core is a local of the game scope (not a window global), the
artifact is still one file, and the core is ready before any legacy file runs. `src/legacy/000-core.js` takes the names
out of it:

| module | what | legacy names |
| --- | --- | --- |
| `state.ts` | `game` (also exported as `G`): the shared state | `game.player`, `game.state`, `game.mode`, `game.onFoot`, `game.dayT`, `game.save`, `game.cash`, `game.heat` |
| `events.ts` | per-frame plug-in points and game events, optional `{ order }` (default: registration order) | `onHook`, `runHooks`, `gameEvent`, `HOOKS` |
| `hooks.ts` | wrappable functions: `api`, `define`, `wrap(name, next => fn)`, `override(name, fn)` | 82 functions (`damageCar`, `makeCar`, `phRender`, …) |
| `registry.ts` | world extension points, typed | `LAND_TESTS`, `GROUND_FNS`, `SURF_FNS`, `BUILD_TESTS`, `COLLIDE_FNS`, `RAISED_TESTS`, `GROUND_BOXES`, `MAP_DRAWERS`, `EXTRA_SPOTS`, `AREAS`, `RESET_FNS`, `MARK_FINDERS`, `TP` |
| `store.ts` | localStorage that never throws (same keys) | `store` |
| `rng.ts` | `makeRand(seed)` and the shared city `rand` (same sequence) | `rand` |
| `format.ts` | `fmtR`, `fmt`, `clamp`, `lerp`, `wrapA` | same |
| `types.ts` | `CarSpec`, `Car`, `SaveData`, `Settings`, `Mission`, `GamePhase`, `GameMode` | — |

How the legacy code was moved (codemods in `tools/codemods/`, both AST-based: acorn + eslint-scope via
`tools/legacy-ast.mjs`, so only identifiers that resolve to the game's top-level binding were touched):
- `wraps.mjs`: the 117 `{ const _x = F; F = function(){ … _x() … } }` patches became 105 `wrap('F', _x => function(){ … })`
  and 12 `override('F', …)` calls, in the same places, so they still run in the same order. Each wrappable function
  keeps its name as a dispatcher, `function F(...a){ return api.F.apply(this, a); }`, and its original body became
  `FBase`, registered at the top of the game by `RR_CORE.define({ F: FBase, … })` in `000-core.js` (function
  declarations are hoisted, so the registry is complete before anything runs). Calling `F(…)` anywhere runs the whole
  chain with the same `this`, arguments and return value as before.
- `state.ts` (codemod `state.mjs`): every reference to the old top-level `let player` (etc.) became `game.player`
  (3,276 references); the declarations became `game.player = null;` at the same place. Locals, parameters and
  properties with the same names were not touched. The legacy alias is `game` because `G` is already used by ~60
  locals in the legacy code. The debug `__ev(code)` evaluates inside `with (game)`, so `__ev('player.x')` still works.

Still shared through the one scope (left for Step 4): the other ~85 top-level `let`s (`mission`, `inPlane`, `inSpace`,
`time`, `shake`, `rainI`, `nos`, `camMode`, `loopRun`, …), `SET`, `ST`, `CARS`, the 56 `typeof X !== 'undefined'` guards,
and load order (the city takes numbers from the shared `rand` in load order; `define` must list a function before it
can be wrapped).

How "same game" is proven now (the byte-identity test is gone because the code changed on purpose):
- `tests/layout-hash.spec.ts`: the city layout hash equals the one recorded from the one-file game;
- `tests/smoke.spec.ts`: every mode and feature group, no page errors; `tools/compare-smoke.mjs` compares runs (only the
  steps that sample random traffic/timing differ);
- `tests/saves.spec.ts`: saves recorded from the old game (`tests/fixtures/saves/`, `tools/record-save-fixtures.mjs`)
  load and keep cash, cars, upgrades, stats and career, also after driving and saving again;
- unit tests: core behaviour (`core.test.ts`), `fmtR`/`rand` against a frozen copy of the original helpers
  (`tests/fixtures/legacy-helpers.js`), and the scope rules (`legacy-scope.test.ts`: no function reassignment, the moved
  state is not re-declared, every `wrap` names a defined function).

## Where it is going (from the refactor plan)

- **Step 3 — core APIs (TypeScript)**: done for state (8 globals), events, wrap, registries, store, rng, format, types
  (see above). Still to come in `src/core/`: `save/` (schema, versions, migrations), `settings.ts` (`SET`), `quality.ts`,
  `audio/`, `input/`, `loop.ts`, and the rest of the top-level `let`s into `game`.
- **Step 4 — features become modules**, leaves first: `src/features/<name>/` (`index.ts` + `style.css` + `ui.html`)
  importing from core; target folders `src/render`, `src/world`, `src/vehicles`, `src/systems`, `src/ui`,
  `src/features`. `strict` TypeScript folder by folder.
- **Step 5 — three.js upgrade** (r128 → current) once systems are isolated.

After the refactor a feature is one folder that only uses core APIs, so helpers can work in parallel without anchors,
and PRs must pass CI (typecheck, build, smoke, layout hash) before `main` deploys to Pages.
