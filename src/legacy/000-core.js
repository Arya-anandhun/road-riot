/* ================= the game IIFE's own names (refactor Step 4c: every chunk of game code is a module now) =================
   RR_CORE (src/core, bundled by tools/core-bundle.mjs) and RR_MODULES (src/modules/index.ts) come just above this file,
   inside the same game IIFE; the modules boot from the RR_MODULES.boot('<slot>') lines between the files of this folder.
   What is left of the old shared scope are these names: the debug hooks (zz-debug.js, dev/test builds only) use them,
   and the console's __ev('…') evaluates code here, so e.g. __ev('fmtR(cash)') still works. New code imports from '@core'.
     game          the shared state (game.player, game.state, game.mission, …; src/core/state.ts)
     SET / saveSet, keys / raw, ST, $         settings, input, stats, getElementById
     onHook / gameEvent / runHooks / HOOKS     per-frame plug-in points and game events
     api / wrap / override                     wrappable functions
     LAND_TESTS, GROUND_FNS, … MARK_FINDERS, TP  world registries
     store, rand, clamp, lerp, wrapA, fmtR, fmt  helpers
     L             the facade: everything modules provide() (src/core/legacy-api.ts) */
const { clamp, lerp, wrapA, fmtR, fmt, rand, store, $ } = RR_CORE;
const { SET, saveSet, keys, raw, ST } = RR_CORE;
const { game } = RR_CORE;
const { HOOKS, onHook, runHooks, gameEvent } = RR_CORE;
const { api, wrap, override } = RR_CORE;
const { L } = RR_CORE;
const { LAND_TESTS, GROUND_FNS, SURF_FNS, BUILD_TESTS, COLLIDE_FNS, RAISED_TESTS, GROUND_BOXES, MAP_DRAWERS, EXTRA_SPOTS, AREAS, RESET_FNS, MARK_FINDERS, TP } = RR_CORE;
// the wrappable functions' originals are registered by their modules: define({ F: FBase }) at the start of init()
