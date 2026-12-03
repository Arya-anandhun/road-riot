// Shapes of the game's main objects, inferred from the legacy code. They are deliberately open (index signatures):
// the feature groups hang their own fields on cars, saves and missions (aeLorry, zzMud, am, …). Tighten them as
// features move into modules (refactor Step 4).
/* eslint-disable @typescript-eslint/no-explicit-any */

/** three.js objects are the global THREE (r128); kept loose here so core does not depend on three's types */
export type Object3D = any;

/** a car model in CARS (src/legacy/070-Z-car-bodies.js) and the 400-car garage (330-H) */
export interface CarSpec {
  id: string;
  name: string;
  price: number;
  /** top speed (m/s-ish game units), acceleration, grip and turn rate */
  max: number; accel: number; grip: number; turn: number;
  /** body [width, height, length] and cabin [width, height, length, offset] */
  size: [number, number, number];
  cabin?: [number, number, number, number];
  desc?: string;
  auto?: boolean; spoiler?: boolean; tail?: string; lift?: number; rain?: boolean;
  [k: string]: any;
}

/** tuned stats from statsFor()/tuneStats() */
export interface CarStats { max: number; accel: number; grip: number; turn: number; [k: string]: any }

/** a car in the world: the player's, traffic, police, rivals (makeCar + physics state) */
export interface Car {
  spec: CarSpec;
  mesh: Object3D;
  /** position, height, heading and velocity */
  x: number; z: number; y?: number; h: number;
  vx: number; vz: number; vy?: number;
  /** ground height under the car, surface it is on */
  gy?: number; surf?: { mu: number; roll: number; name: string; [k: string]: any };
  /** true for the player's own (garage) car */
  owned?: boolean;
  /** damage 0..1 */
  dmg?: number;
  onWater?: boolean; onRamp?: boolean;
  [k: string]: any;
}

/** the paint/upgrade levels in save.up */
export interface Upgrades { engine: number; turbo: number; tyres: number; nitro: number; [k: string]: number }

/** the browser save (localStorage 'marinaHeat.save2', JSON) and the claude.ai cloud save; cash is stored apart
 *  ('marinaHeat.cash'). Feature groups add their own sub-objects (story, props, heist, am, al, crews, …). */
export interface SaveData {
  owned: string[];
  current: string;
  color: number;
  up: Upgrades;
  rim?: string; glow?: string;
  /** last-saved time (ms) for cloud/local merging */
  t?: number;
  radio?: number;
  tune?: Record<string, any>;
  look?: Record<string, any>;
  dmg?: Record<string, number>;
  story?: any; props?: any; heist?: any; spins?: number; photos?: any[];
  [k: string]: any;
}

/** the Settings screen (localStorage 'roadRiot.settings') */
export interface Settings {
  fov: number; mph: boolean; vol: number; music: number;
  /** colour-blind friendly colours */
  cb: boolean;
  /** fewer effects */
  few: boolean;
  crashSlow?: boolean;
  [k: string]: any;
}

/** the current mission / job / story chapter (`mission` in the legacy code; null when there is none) */
export interface Mission {
  type: string;
  /** the giver it came from (GIVERS) */
  g?: any;
  t: number;
  count?: number;
  limit?: number;
  reward?: number;
  stage?: string;
  title?: string;
  target?: any;
  [k: string]: any;
}

/** the screen/phase the game is in (`state`) */
export type GamePhase = 'menu' | 'play' | 'garage' | 'countdown' | 'result' | 'done' | 'photo' | 'replay' | 'rewind' | (string & {});
/** what you are doing (`mode`): 'free', 'race', 'park', 'fly', 'space', … or null in the menu */
export type GameMode = 'free' | 'race' | 'park' | 'fly' | 'space' | (string & {}) | null;
