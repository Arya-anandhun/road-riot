// The real modules (refactor Step 4), in boot order. tools/core-bundle.mjs bundles this file as RR_MODULES (right after
// the core, inside the game IIFE) and tools/rr-assemble.mjs puts `RR_MODULES.boot('<slot>');` between the legacy files
// where each slot sorts by name, so every converted chunk runs exactly where its legacy file ran (same load order, same
// numbers from the shared city `rand`). See docs/ARCHITECTURE.md › "Converting a legacy chunk into a module".
//
// A module is a file (usually src/<area>/<name>/index.ts) exporting:
//   slot   where it boots: the name of the legacy file it replaced (without .js), or any NNN-name that sorts into place
//   init() does the work: reads legacy names from L, registers hooks / wraps, builds its meshes and DOM
// Its top level only declares (functions, constants, types): the build runs it in a sandbox to read the slots.
// Modules with the same slot boot in the order they are listed here.
export interface RRModule { slot: string; init(): void }

import { bootFinished } from '@core';
import * as renderer from '../render/renderer';
import * as cityLayout from '../world/city-layout';
import * as worldHelpers from '../world/helpers';
import * as buildings from '../world/buildings';
import * as natureHill from '../world/nature-hill';
import * as streetDetail from '../world/street-detail';
import * as cars from '../vehicles/cars';
import * as carCatalogue from '../vehicles/car-catalogue';
import * as carBodies from '../vehicles/car-bodies';
import * as showroomPerson from '../vehicles/showroom-person';
import * as physics from '../vehicles/physics';
import * as saveAccounts from '../systems/save-accounts';
import * as trafficPeds from '../systems/traffic-peds';
import * as police from '../systems/police';
import * as missions from '../systems/missions';
import * as race from '../systems/race';
import * as environment from '../world/environment';
import * as inputAudio from '../systems/input-audio';
import * as hudMinimap from '../ui/hud-minimap';
import * as gameState from '../systems/game-state';
import * as garageCharacter from '../ui/garage-character';
import * as playerFrame from '../systems/player-frame';
import * as islandsPlanes from '../world/islands-planes';
import * as space from '../world/space';
import * as solarSystem from '../world/solar-system';
import * as funCombos from '../systems/fun-combos';
import * as moreToDo from '../systems/more-to-do';
import * as phoneRadio from '../features/phone-radio';
import * as streetLife from '../features/street-life';
import * as leadsHeist from '../features/leads-property-heist';
import * as circuitsRewind from '../features/circuits-rewind';
import * as tuningPhoto from '../features/tuning-photo';
import * as levelsFest from '../features/levels-fest-floods';
import * as garage400 from '../vehicles/garage-400-cars';
import * as crowdTraffic from '../systems/crowd-traffic';
import * as districts from '../world/districts';
import * as jobs from '../features/jobs';
import * as expressway from '../world/expressway-islands';
import * as farIslands from '../world/far-islands';
import * as damageFuel from '../features/damage-fuel';
import * as trafficLights from '../systems/traffic-lights';
import * as carReflections from '../render/car-reflections';
import * as weatherFx from '../render/weather-fx';
import * as drivingCrashes from '../vehicles/driving-crashes';
import * as chasesDrag from '../systems/chases-drag';
import * as stuntParkMeet from '../features/stunt-park-meet';
import * as menuHelpers from '../ui/menu-helpers';
import * as menu from '../ui/menu';
import * as rally from '../features/rally';
import * as bodyKits from '../features/body-kits';
import * as friends from '../features/friends';
import * as crews from '../features/crews';
import * as bodiesWheels from '../vehicles/bodies-wheels';
import * as water from '../world/water';
import * as replays from '../features/replays';
import * as festivalsTraffic from '../features/festivals-traffic';
import * as airport from '../features/airport';
import * as hillStation from '../features/hill-station';
import * as portLorries from '../features/port-lorries';
import * as waterPhoneControls from '../features/water-phone-controls';
import * as settingsPanel from '../ui/settings-panel';
import * as tidyHud from '../features/tidy-hud';
import * as raceStartPolice from '../systems/race-start-police';
import * as ultraShaders from '../render/ultra-shaders';
import * as drivingFeel from '../features/driving-feel';
import * as streetTraffic from '../features/street-traffic';
import * as roadHazards from '../features/road-hazards';
import * as surprises from '../features/surprises';
import * as career from '../features/career';
import * as bigMoments from '../features/big-moments';
import * as surfaces from '../render/surfaces';
import * as people from '../features/people';
import * as citySounds from '../features/city-sounds';
import * as sea from '../features/sea';
import * as spaceLife from '../features/space-life';
import * as settingsAdmin from '../ui/settings-admin';
import * as frame from '../systems/frame';
import * as hfxArtSound from '../features/hfx-art-sound';
import * as installApp from '../features/install-app';
import * as fpsMonitor from '../features/fps-monitor';
import * as vehicleFeel from '../features/vehicle-feel';
import * as jetWeapons from '../features/jet-weapons';
import * as jetChallenges from '../features/jet-challenges';
import * as jetGear from '../features/jet-gear';
import * as airliner from '../features/airliner';
import * as planeCrash from '../features/plane-crash';
import * as planeChase from '../features/plane-chase';
import * as atc from '../features/atc';
import * as phoneButtons from '../features/phone-buttons';
import * as gForce from '../features/g-force';
import * as start from '../systems/start';

export const MODULES: RRModule[] = [
  renderer,       // 010  renderer, scene, camera, lights, post (bloom, grade), adaptive resolution
  cityLayout,     // 020  the city layout (roads, grid), ground and backdrop
  worldHelpers,   // 025  ground and geometry helpers (hasGround, weld, mergeStatic, makeLabel, inBuilding…; the city build calls them while it loads)
  buildings,      // 030  buildings and landmarks
  natureHill,     // 040  trees, nature, the sea view, the hill
  streetDetail,   // 050  street detail, the beach, ramps, labels and beacons
  cars,           // 060  cars: specs, wheels, far LOD (buildFar)
  carCatalogue,   // 065  groups E + H: car classes and the generated cars (genCars runs while 070 loads)
  carBodies,      // 070  group Z: car bodies (makeCar, freeObj)
  showroomPerson, // 080  the showroom and people (makePerson)
  physics,        // 090  car physics (stepCar, collisions; puddleAt, syncMesh)
  saveAccounts,   // 100  save and accounts (same save keys; mergeSaves, equipCurrent), the player
  trafficPeds,    // 110  traffic and pedestrians (placeTraffic … updateTraffic)
  police,         // 120  police and Code Red
  missions,       // 130  coins, missions and the story
  race,           // 140  races: checkpoints, rivals, finish
  environment,    // 150  environment: day and night, sky, rain, lightning (wxDesc, strike, thunder)
  inputAudio,     // 160  input (keys, touch) and audio (engine voice)
  hudMinimap,     // 170  HUD and minimap (addCash, drawMinimap)
  gameState,      // 180  game state: cameras (cockpit), placePlayer, resetCar, useAction, open/close garage
  garageCharacter,// 190  garage, character, admin, intro, save slots
  playerFrame,    // 200  per frame: player car, on foot, blaster, online, police
  islandsPlanes,  // 210  the world: airports, islands, planes, island activities, the world map (220 merged in)
  space,          // 230  space: rocket, ship, planets, black holes
  solarSystem,    // 240  the solar system and its activities, deep space, galaxies
  funCombos,      // 250  fun: combos, drift, smash, sparks and smoke (damageCar…), radio
  moreToDo,       // 260  main-loop variables, daily challenges, stats, race pick, tutorial, plug-in points (addXP…)
  phoneRadio,     // 270  group A: the phone and the radio
  streetLife,     // 280  group B: street life and witnesses
  leadsHeist,     // 290  group C: two leads, property and the heist
  circuitsRewind, // 300  group D: circuit racing, aids and rewind
  tuningPhoto,    // 310  group E: car classes, tuning, paint, photo mode, wheelspins
  levelsFest,     // 320  group F: levels, the festival and floods
  garage400,      // 330  group H: 400 cars in the garage (search, filters, pages)
  crowdTraffic,   // 340  group I: busy roads (the crowd of cars)
  districts,      // 350  group J: new districts
  jobs,           // 360  group K: 400 city jobs and the story
  expressway,     // 370  group L: South Expressway, countryside, three islands
  farIslands,     // 371  five islands far out at sea
  damageFuel,     // 380  group M: damage, mechanics and fuel
  trafficLights,  // 390  group N: traffic lights and lanes
  carReflections, // 400  group O: shiny cars, a glowing city
  weatherFx,      // 410  group P: weather and speed effects
  settingsPanel,  // 415  group G: the Settings panel's labels (renderSettings; split out of 710 so 420-Q and 580-AF can wrap it)
  drivingCrashes, // 420  group Q: driving feel, crashes
  chasesDrag,     // 430  group R: chases, drag races
  stuntParkMeet,  // 440  group S: the stunt park and the night meet
  menuHelpers,    // 450  group T: menu helpers
  menu,           // 460  group U: the brush-stroke menu (RRUI)
  rally,          // 470  group V: Rally Country
  bodyKits,       // 480  group W: body kits and wheels
  friends,        // 490  group X: friends online
  crews,          // 500  group Y: street crews
  bodiesWheels,   // 510  groups Z, ZZ: wheels, cabins, dirt
  water,          // 520  water
  replays,        // 530  group AA: replays and dents
  festivalsTraffic, // 540  group AB: festival nights + traffic
  airport,        // 550  group AC: airport + helicopters
  hillStation,    // 560  group AD: Mukil hills + toy train
  portLorries,    // 570  group AE: container port + lorry jobs
  waterPhoneControls, // 580  group AF: lakes + phone controls
  tidyHud,        // 590  group AG: a tidy HUD
  raceStartPolice, // 600  group AH: fair race starts + police difficulty
  drivingFeel,    // 610  group AI: driving that feels real
  streetTraffic,  // 620  group AJ: Chennai street life in traffic
  roadHazards,    // 630  group AK: road hazards and landmarks
  surprises,      // 640  group AL: street surprises and Vroom Velu
  career,         // 650  group AM: career story mode and the mission board
  bigMoments,     // 660  group AN: big moments (set pieces)
  ultraShaders,   // 670  group AO: the Ultra shaders pack
  surfaces,       // 680  group AP: real-looking surfaces and distance haze
  people,         // 690  group AQ: people and city life
  citySounds,     // 700  group AR: a city you can hear
  sea,            // 705  the sea: boats, Pavalam Island, diving, treasure
  spaceLife,      // 706  space life: own ships, missions, pirates, the station, aliens
  settingsAdmin,  // 710  group G: settings, phone pausing, admin abuse
  frame,          // 720  the speedometer and the frame loop (frame, simFrame)
  hfxArtSound,    // 730  HFX: the generated art and sound
  installApp,     // 735  the Install app tile (the Pages build is a phone web app)
  fpsMonitor,     // 736  the FPS monitor (Settings switch, a stats box under the minimap)
  vehicleFeel,    // 738  starter motor, tyre chirp on landing, airliner gear whirr, shaking near a stall
  jetWeapons,     // 739-a the fighter jet's gun, missiles, lock-on, and the practice range over the sea
  jetChallenges,  // 739  the jet's ring races, landings, low run and the hangar panel (G)
  jetGear,        // 739-c the jet's wheels: the key (N), the warning, sounds, tyre smoke, belly landings
  airliner,       // 739-d take any airliner and fly it (LG.liner)
  planeCrash,     // 739-e plane damage and big crashes (LG.planeCrash)
  planeChase,     // 739-f police and fighter jets come after a taken plane (LG.planeChase)
  atc,            // 739-g the control tower: it talks to you while you fly (LG.atc)
  gForce,         // 739-h high g in jets and spaceships: grey, dark, passing out (LG.gForce)
  phoneButtons,   // 739-i the phone's buttons: icons, sliding arrows, the ••• drawer (after everything that adds a button)
  start,          // 740  requestAnimationFrame(frame): the game starts
];

const booted = new Set<RRModule>();

/** runs the modules of one slot (called from the game IIFE; each module once) */
export function boot(slot: string): void {
  for (const m of MODULES) if (m.slot === slot && !booted.has(m)){ booted.add(m); m.init(); }
  // after the last module: the late binds (afterBoot in src/core/legacy-api.ts) read their names from L once
  if (booted.size === MODULES.length) bootFinished();
}

/** the distinct slots in boot order (read by the build) */
export function slots(): string[] { return [...new Set(MODULES.map(m => m.slot))]; }
