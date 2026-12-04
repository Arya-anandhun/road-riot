/* ================= the typed core (src/core/*.ts) =================
   RR_CORE is the core bundle that tools/core-bundle.mjs puts just above this file, inside the same game IIFE.
   These are the names the legacy code uses; new code should use them too (see docs/ARCHITECTURE.md):
     game          the shared state: game.player, game.state, game.mode, game.onFoot, game.dayT, game.save, game.cash, game.heat,
                   and every other shared variable (game.mission, game.time, game.inPlane, game.race, game.police, …)
     SET / saveSet, keys / raw, ST, $         settings, input, stats, getElementById (src/core/settings|input|stats|dom.ts)
     onHook / gameEvent / runHooks / HOOKS     per-frame plug-in points and game events (src/core/events.ts)
     api / wrap / override                     wrappable functions: wrap('damageCar', next => function(…){ … next(…) … })
     LAND_TESTS, GROUND_FNS, … MARK_FINDERS, TP  world registries (src/core/registry.ts)
     store, rand, clamp, lerp, wrapA, fmtR, fmt  helpers
     L             the legacy facade (src/core/legacy-api.ts): legacy code reads names that modules own as L.name */
const { clamp, lerp, wrapA, fmtR, fmt, rand, store, $ } = RR_CORE;
const { SET, saveSet, keys, raw, ST } = RR_CORE;
const { game } = RR_CORE;
const { HOOKS, onHook, runHooks, gameEvent } = RR_CORE;
const { api, wrap, override } = RR_CORE;
const { L } = RR_CORE;   // the legacy facade: names that converted modules provide (src/core/legacy-api.ts)
const { LAND_TESTS, GROUND_FNS, SURF_FNS, BUILD_TESTS, COLLIDE_FNS, RAISED_TESTS, GROUND_BOXES, MAP_DRAWERS, EXTRA_SPOTS, AREAS, RESET_FNS, MARK_FINDERS, TP } = RR_CORE;
// @wrappable-start (tools/codemods/wraps.mjs; keep one per line)
// the original implementations of the wrappable functions (hoisted function declarations, so this runs first)
RR_CORE.define({
  buildFar: buildFarBase,
  makeCar: makeCarBase,
  freeObj: freeObjBase,
  puddleAt: puddleAtBase,
  syncMesh: syncMeshBase,
  mergeSaves: mergeSavesBase,
  equipCurrent: equipCurrentBase,
  placeTraffic: placeTrafficBase,
  planJunction: planJunctionBase,
  addTraffic: addTrafficBase,
  trafficGap: trafficGapBase,
  updateTraffic: updateTrafficBase,
  wxDesc: wxDescBase,
  strike: strikeBase,
  thunder: thunderBase,
  setEngineVoice: setEngineVoiceBase,
  exhaustPop: exhaustPopBase,
  blowOff: blowOffBase,
  gearClunk: gearClunkBase,
  updateEngineSound: updateEngineSoundBase,
  addCash: addCashBase,
  drawMinimap: drawMinimapBase,
  cycleCam: cycleCamBase,
  povRig: povRigBase,
  povCam: povCamBase,
  placePlayer: placePlayerBase,
  resetCar: resetCarBase,
  useAction: useActionBase,
  openGarage: openGarageBase,
  closeGarage: closeGarageBase,
  rebuildShowCar: rebuildShowCarBase,
  renderGarage: renderGarageBase,
  runAdmin: runAdminBase,
  updatePlayerCar: updatePlayerCarBase,
  updatePed: updatePedBase,
  fireBlaster: fireBlasterBase,
  exitPlane: exitPlaneBase,
  updatePlane: updatePlaneBase,
  planeCam: planeCamBase,
  emitSmoke: emitSmokeBase,
  emitSpray: emitSprayBase,
  emitSparks: emitSparksBase,
  emitShards: emitShardsBase,
  dentCar: dentCarBase,
  damageCar: damageCarBase,
  repairCar: repairCarBase,
  emitSparksAt: emitSparksAtBase,
  musicTick: musicTickBase,
  renderStats: renderStatsBase,
  findMark: findMarkBase,
  openRacePick: openRacePickBase,
  addXP: addXPBase,
  phReply: phReplyBase,
  phPlaces: phPlacesBase,
  phRender: phRenderBase,
  slHorn: slHornBase,
  slCrime: slCrimeBase,
  slPlayerHorn: slPlayerHornBase,
  restHome: restHomeBase,
  lockupVisit: lockupVisitBase,
  cMapDots: cMapDotsBase,
  tuneStats: tuneStatsBase,
  dressCar: dressCarBase,
  renderETab: renderETabBase,
  startFestEvent: startFestEventBase,
  mfxRestore: mfxRestoreBase,
  mfxCarMods: mfxCarModsBase,
  mfxFuelActive: mfxFuelActiveBase,
  laneOvertake: laneOvertakeBase,
  laneSteer: laneSteerBase,
  jumpedRed: jumpedRedBase,
  tyrePuff: tyrePuffBase,
  qDriveMods: qDriveModsBase,
  dragBegin: dragBeginBase,
  dragClear: dragClearBase,
  rivalTick: rivalTickBase,
  dragResults: dragResultsBase,
  wkWheels: wkWheelsBase,
  wkRate: wkRateBase,
  waterSurf: waterSurfBase,
  wtLevel: wtLevelBase,
  renderSettings: renderSettingsBase,
});
// @wrappable-end
