// Take any airliner and fly it: getting in, the funny slide scene, flying, landing, getting out.
// For now only a stand-in with the agreed names: it does nothing.
import { provide } from '@core';

/** after the jet's modules (739 … 739-c) and before the game starts (740) */
export const slot = '739-d-airliner';

/** the airliner you fly; it is game.inPlane while you sit in it. y is 0 with the wheels on flat ground; metres, m/s, radians; forward is (sin h, cos h), p > 0 is nose up */
export interface LinerState {
  acKind: 'liner'; mesh: any; li: number; x: number; y: number; z: number; h: number; p: number; r: number; v: number; vy: number; thr: number;
  /** above 0 during a crash, counts down in game seconds */ crash: number;
  /** seconds in the air, 0 on the ground */ airT: number;
  out: boolean; rev: boolean; brk: boolean; gearDown: boolean; /** 1: sliding on its belly */ belly: number;
  taken: boolean; src: 'gate' | 'hangar' | 'taxi' | 'pax' | 'respawn'; /** airport number */ home: number; dmg: any;
}
export interface Liner {
  /** the airliner, or null */ readonly pl: LinerState | null;
  /** true while you sit in it */ readonly active: boolean;
  /** true while everyone gets off */ readonly evac: boolean;
  /** ref: an AC.parked item, an AC.ai item, AC.pax or a displayJets item */ take(src: 'gate' | 'hangar' | 'taxi' | 'pax' | 'jet', ref?: any): void;
  /** get out (force: whatever the speed); true if done */ leave(force?: boolean): boolean;
  /** a clean new one at the nearest airport, with you inside */ respawn(): void;
  /** put it away and put the parked planes back */ remove(): void;
}
declare module '../../core/legacy-api' { interface ModuleApi { /** the airliner you can take and fly */ liner: Liner } }

export function init(): void {
  const liner: Liner = { pl: null, active: false, evac: false, take(){}, leave: () => false, respawn(){}, remove(){} };
  provide({ liner });
}
