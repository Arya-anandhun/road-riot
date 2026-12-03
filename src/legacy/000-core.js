/* ================= the typed core (src/core/*.ts) =================
   RR_CORE is the core bundle that tools/core-bundle.mjs puts just above this file, inside the same game IIFE.
   These are the names the legacy code uses; new code should use them too (see docs/ARCHITECTURE.md):
     game          the shared state: game.player, game.state, game.mode, game.onFoot, game.dayT, game.save, game.cash, game.heat
     onHook / gameEvent / runHooks / HOOKS     per-frame plug-in points and game events (src/core/events.ts)
     api / wrap / override                     wrappable functions: wrap('damageCar', next => function(…){ … next(…) … })
     LAND_TESTS, GROUND_FNS, … MARK_FINDERS, TP  world registries (src/core/registry.ts)
     store, rand, clamp, lerp, wrapA, fmtR, fmt  helpers */
const { clamp, lerp, wrapA, fmtR, fmt, rand, store } = RR_CORE;
const { HOOKS, onHook, runHooks, gameEvent } = RR_CORE;
const { LAND_TESTS, GROUND_FNS, SURF_FNS, BUILD_TESTS, COLLIDE_FNS, RAISED_TESTS, GROUND_BOXES, MAP_DRAWERS, EXTRA_SPOTS, AREAS, RESET_FNS, MARK_FINDERS, TP } = RR_CORE;
