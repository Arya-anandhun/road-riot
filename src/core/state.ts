// The shared game state: ONE object instead of top-level `let`s that every file reaches into.
// In the legacy code it is called `game` (the short name `G` is already used by ~60 locals there):
//     game.player.x, game.state === 'play', game.onFoot, game.dayT = 0.5, game.save.owned, game.cash, game.heat
// The legacy files were rewritten by tools/codemod-state.mjs: every reference to the old top-level `let player`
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
};

/** the plan's name for it */
export const G = game;

/** the top-level legacy variables that now live in `game` (tools/codemod-state.mjs, tests) */
export const STATE_KEYS = Object.keys(game) as Array<keyof GameState>;
