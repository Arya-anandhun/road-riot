// The shared game state: ONE object instead of top-level `let`s that every file reaches into.
// In the legacy code it is called `game` (the short name `G` is already used by ~60 locals there):
//     game.player.x, game.state === 'play', game.onFoot, game.dayT = 0.5, game.save.owned, game.cash, game.heat
// Since refactor Step 4a it also holds every other top-level `let` that more than one legacy file reads and someone
// reassigns (game.mission, game.time, game.inPlane, game.shake, game.camMode, …) and the shared mutable singletons
// race, raceCfg, traffic, police, ped, WX, drift, QT. A `let` used by one file only stays in that file (it becomes
// module state when the file is converted).
// The legacy files were rewritten by tools/codemods/state.mjs: every reference to the old top-level `let player`
// (etc.) became `game.player`; locals and properties that merely share the name were left alone.
// The values here are placeholders until the legacy code sets them at the same point it used to declare them
// (100-save… sets save/cash/player/onFoot, 150-… dayT, 170-… heat, 180-… state/mode).
import type { Car, GameMode, GamePhase, SaveData } from './types';

export interface GameState {
  /** the player's car (null before the first mode starts) */
  player: Car | null;
  /** 'menu', 'play', 'garage', 'result', … */
  state: GamePhase;
  /** 'free', 'race', 'park', … or null in the menu */
  mode: GameMode;
  /** walking instead of driving */
  onFoot: boolean;
  /** time of day 0..1 (0.5 = noon) */
  dayT: number;
  /** the save (cars, upgrades, progress); persisted by the legacy persist() */
  save: SaveData;
  /** money in rupees (stored apart from the save: 'marinaHeat.cash') */
  cash: number;
  /** police wanted level 0..5 */
  heat: number;

  // ---- refactor Step 4a: the other shared top-level `let`s (and a few shared singletons such as race, police, WX),
  // by the legacy file that sets them first (tools/codemods/state.mjs). Loosely typed for now.
  // 010-renderer-post.js
  gdt: number;
  // 020-city-layout-ground-backdrop.js
  statics: any[];
  // 040-trees-nature-sea-view-hill.js
  birds: any;
  // 060-cars.js
  envMap: any;
  // 080-showroom-person.js
  showCar: any;
  showId: any;
  // 090-physics.js
  GRAV: number;
  driveArcade: any;
  // 100-save-accounts-player.js
  infMoney: any;
  bootDone: boolean;
  nos: number;
  nosOn: boolean;
  /** seconds until the pilot wakes up after too much g (0: awake) */ faint: number; /** the g in the spaceship, said anew every step */ shipG: number | undefined;
  scrapeT: number;
  ped: any;
  // 110-traffic-pedestrians.js
  traffic: any[];
  // 120-police-code-red.js
  police: any[];
  copN: number;
  tdCam: any;
  getaway: any;
  pitCD: number;
  camShot: any;
  // 130-coins-missions-story.js
  mission: any;
  sprint: any;
  // 140-race.js
  ROUTE: any;
  rivals: any[];
  race: any;
  // 150-environment-day-night-rain.js
  rainI: number;
  rainTarget: number;
  weatherT: number;
  WX: any;
  skyTimer: number;
  darkness: number;
  wetness: number;
  roadWet: number;
  // 160-input-audio.js
  actx: any;
  engGain: any;
  siren: any;
  sirenGain: any;
  muted: any;
  AB: any;
  siren2: any;
  engNoise: any;
  // 170-hud-minimap.js
  bannerT: number;
  heatCD: number;
  evadeT: number;
  bustT: number;
  spikeT: number;
  blockT: number;
  // 180-game-state.js
  camH: number;
  camRoll: number;
  camDist: number;
  camY: number;
  camLookY: number;
  camMode: any;
  airT: number;
  shake: number;
  time: number;
  loopRun: any;
  povOn: any;
  povRigOn: any;   // the inside of the car you are sitting in
  povYaw: number;
  // 190-garage-character-admin-intro-slots.js
  showPerson: any;
  adminOk: any;
  // 200-frame-player-blaster-online-police.js
  netRoom: any;
  netMe: string;
  netLastKey: string;
  netName: any;
  netLobby: any;
  // 210-world-airports-islands-planes.js
  windSock: any;
  inPlane: any;
  waypoint: any;
  boomT: number;
  // 230-space.js
  inRocket: boolean;
  inSpace: boolean;
  spaceScene: any;
  ship: any;
  ton: any;
  asteroidBelt: any;
  lastFact: string;
  warmQ: any;
  // 240-solar-system-activities.js
  warpOn: boolean;
  spaceRegion: string;
  deepScene: any;
  spaceTarget: any;
  hyperT: number;
  eater: any;
  inSurface: boolean;
  surf: any;
  // the frame rate limit (src/systems/frame): Settings 'auto' | '60' | '30', and the rate the game runs at now
  fpsCap: string;
  fpsHz: number;
  // 250-fun-combos-drift-radio.js
  timeScale: number;
  slowmo: boolean;
  planeSlow: boolean;
  smokeIdx: number;
  drift: any;
  musicGain: any;
  // 260-main-loop-plug-in-points.js
  last: any;
  playT: number;
  simAcc: number;
  nearMark: any;
  hidNow: boolean;
  raceNet: any;
  padSteer: number;
  lookYaw: number;
  lookPitch: number;
  rebinding: any;
  raceCfg: any;
  ghost: any;
  userKeys: any;
  // 270-A-phone-radio.js
  radioDuck: number;
  // 310-E-tuning-paint-photo.js
  eTab: any;
  // 410-P-weather-speed-fx.js
  camShakeK: any;
  pSmokeAcc: number;
  pSide: number;
  // 420-Q-driving-feel-crashes.js
  QT: any;
  // 480-W-body-kits-wheels.js
  wkNext: any;
  // 720-speedometer.js
  curSpeed: number;
}

export const game: GameState = {
  player: null,
  state: 'menu',
  mode: null,
  onFoot: false,
  dayT: 0.42,
  save: null as unknown as SaveData,
  cash: 0,
  heat: 0,
  // placeholders: the legacy code sets each one where it used to declare it (same order as before)
  // 010-renderer-post.js
  gdt: 0.016,
  // 020-city-layout-ground-backdrop.js
  statics: [],
  // 040-trees-nature-sea-view-hill.js
  birds: null,
  // 060-cars.js
  envMap: null,   // the game sets envDay
  // 080-showroom-person.js
  showCar: null,
  showId: null,
  // 090-physics.js
  GRAV: 9.81,
  driveArcade: null,   // the game sets store.get('rush.drive') !== 'real'
  // 100-save-accounts-player.js
  infMoney: null,   // the game sets store.get('roadRiot.infMoney') === '1'
  bootDone: false,
  nos: 3,
  nosOn: false,
  faint: 0, shipG: undefined,
  scrapeT: 0,
  ped: null,   // the game sets { mesh: makePerson(0, cleanLook(game.save.look)), x: 0, z…
  // 110-traffic-pedestrians.js
  traffic: [],
  // 120-police-code-red.js
  police: [],
  copN: 0,
  tdCam: null,
  getaway: null,
  pitCD: 0,
  camShot: null,
  // 130-coins-missions-story.js
  mission: null,
  sprint: null,
  // 140-race.js
  ROUTE: null,   // the game sets COAST.slice()
  rivals: [],
  race: null,   // the game sets { state: 'off', t: 0, cp: 1, count: 0, order: [] }
  // 150-environment-day-night-rain.js
  rainI: 0,
  rainTarget: 0,
  weatherT: 70,
  WX: null,   // the game sets { live: store.get('roadRiot.liveSky') !== '0', clock: tru…
  skyTimer: 0,
  darkness: 0,
  wetness: 0,
  roadWet: 0,
  // 160-input-audio.js
  actx: null,
  engGain: undefined,
  siren: undefined,
  sirenGain: undefined,
  muted: null,   // the game sets store.get('roadRiot.muted') !== '0'
  AB: null,
  siren2: null,
  engNoise: null,
  // 170-hud-minimap.js
  bannerT: 0,
  heatCD: 0,
  evadeT: 0,
  bustT: 0,
  spikeT: 6,
  blockT: 10,
  // 180-game-state.js
  camH: 0,
  camRoll: 0,
  camDist: 11,
  camY: 5,
  camLookY: 1.4,
  camMode: null,   // the game sets clamp(+store.get('marinaHeat.cam') || 0, 0, 3) | 0
  airT: 0,
  shake: 0,
  time: 0,
  loopRun: null,
  povOn: null,
  povRigOn: null,
  povYaw: 0,
  // 190-garage-character-admin-intro-slots.js
  showPerson: null,
  adminOk: null,   // the game sets store.get('roadRiot.adminOk') === ADMIN_KEY
  // 200-frame-player-blaster-online-police.js
  netRoom: null,
  netMe: '',
  netLastKey: '',
  netName: null,   // the game sets (store.get('roadRiot.name') || '').slice(0, 14) || 'Racer…
  netLobby: null,
  // 210-world-airports-islands-planes.js
  windSock: null,
  inPlane: null,
  waypoint: null,
  boomT: 0,
  // 230-space.js
  inRocket: false,
  inSpace: false,
  spaceScene: null,
  ship: null,
  ton: null,
  asteroidBelt: null,
  lastFact: '',
  warmQ: null,
  // 240-solar-system-activities.js
  warpOn: false,
  spaceRegion: 'solar',
  deepScene: null,
  spaceTarget: null,
  hyperT: 0,
  eater: null,
  inSurface: false,
  surf: null,
  fpsCap: 'auto',
  fpsHz: 60,
  // 250-fun-combos-drift-radio.js
  timeScale: 1,
  slowmo: false,
  planeSlow: false,   // slow motion after a big plane crash (src/features/plane-crash)
  smokeIdx: 0,
  drift: null,   // the game sets { on: false, pts: 0, off: 0 }
  musicGain: null,
  // 260-main-loop-plug-in-points.js
  last: null,   // the game sets performance.now()
  playT: 0,
  simAcc: 0,
  nearMark: null,
  hidNow: false,
  raceNet: null,
  padSteer: 0,
  lookYaw: 0,
  lookPitch: 0,
  rebinding: null,
  raceCfg: null,   // the game sets { track: store.get('roadRiot.track') || 'coast', diff: st…
  ghost: null,
  userKeys: null,   // the game sets {}
  // 270-A-phone-radio.js
  radioDuck: 1,
  // 310-E-tuning-paint-photo.js
  eTab: null,
  // 410-P-weather-speed-fx.js
  camShakeK: null,   // the game sets FXS.shake ? 1 : 0
  pSmokeAcc: 0,
  pSide: 1,
  // 420-Q-driving-feel-crashes.js
  QT: null,   // the game sets { on: false, car: null, roll: 0, pitch: 0, wr: 0, wp: 0, …
  // 480-W-body-kits-wheels.js
  wkNext: null,
  // 720-speedometer.js
  curSpeed: 0,
};

/** the plan's name for it */
export const G = game;

/** the top-level legacy variables that now live in `game` (tools/codemod-state.mjs, tests) */
export const STATE_KEYS = Object.keys(game) as Array<keyof GameState>;
