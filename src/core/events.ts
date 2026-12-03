// Game events and per-frame plug-in points ("hooks").
//
//   onHook('frame', (realDt, dt) => …)    every simulation step, any state
//   onHook('play',  (dt, speed) => …)     every step while you are playing
//   onHook('start', mode => …)            a mode just started ('free', 'race', 'park', 'fly', 'space', …)
//   onHook('event', (type, data) => …)    something happened: trick, escape, busted, takedown, race, mission, levelup, crash…
//   gameEvent('crash', { amt: 0.3 })      tell every 'event' hook
//
// Hooks run in registration order (the order the legacy files load in). Pass `{ order }` to run earlier (negative)
// or later (positive) than the default 0; equal orders keep registration order. A hook that throws is logged and the
// others still run (exactly as the old code in src/legacy/260-main-loop-plug-in-points.js did).

export interface HookArgs {
  frame: [realDt: number, dt: number];
  play: [dt: number, speed: number];
  start: [mode: string];
  event: [type: string, data: GameEventData];
}
export type HookName = keyof HookArgs;
export type HookFn<K extends HookName> = (...a: HookArgs[K]) => void;
export type GameEventData = Record<string, any>;
export interface HookOptions { /** lower runs first; default 0 */ order?: number }

/** the hook lists, in the order they run (legacy code may read them; add with onHook) */
export const HOOKS: { [K in HookName]: HookFn<K>[] } = { frame: [], play: [], start: [], event: [] };
const ORDERS: { [K in HookName]: number[] } = { frame: [], play: [], start: [], event: [] };

/** add a hook; returns a function that removes it */
export function onHook<K extends HookName>(k: K, f: HookFn<K>, opts?: HookOptions): () => void {
  const list = HOOKS[k] as HookFn<K>[], orders = ORDERS[k], o = opts?.order ?? 0;
  let i = orders.length;
  while (i > 0 && orders[i - 1] > o) i--;
  if (i === orders.length){ list.push(f); orders.push(o); }
  else { list.splice(i, 0, f); orders.splice(i, 0, o); }
  return () => { const j = list.indexOf(f); if (j >= 0){ list.splice(j, 1); orders.splice(j, 1); } };
}

/** run every hook of one kind; errors are logged, never thrown */
export function runHooks<K extends HookName>(k: K, ...a: HookArgs[K]): void {
  for (const f of HOOKS[k] as HookFn<K>[]){ try { f(...a); } catch (e){ console.error('[hook ' + k + ']', e); } }
}

/** something happened in the game: runs every 'event' hook with (type, data) */
export function gameEvent(type: string, data?: GameEventData): void { runHooks('event', type, data || {}); }
