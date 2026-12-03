// Wrappable game functions ("middleware instead of reassignment").
//
// Before, a feature group changed an earlier function by reassigning it:
//     { const _dc = damageCar; damageCar = function(c, amt){ const r = _dc.apply(this, arguments); …; return r; }; }
// Now the function is registered once in `api` and features wrap it:
//     wrap('damageCar', _dc => function(c, amt){ const r = _dc.apply(this, arguments); …; return r; });
// `next` (here `_dc`) is whatever `api.damageCar` was before this wrap, so wraps stack in the order they run, exactly
// like the reassignments did. The legacy function keeps its name as a small dispatcher
//     function damageCar(...a){ return api.damageCar.apply(this, a); }
// so every call (and `this`, the arguments and the return value) goes through the whole chain.
//
// `override(name, fn)` replaces a function outright (the old code sometimes did that without calling the original).

/* eslint-disable @typescript-eslint/no-explicit-any */
export type AnyFn = (this: any, ...a: any[]) => any;
export type Middleware<F extends AnyFn = AnyFn> = (next: F) => F;

/** the current implementation of every wrappable function, by name */
export const api: Record<string, AnyFn> = Object.create(null);
/** the original (unwrapped) implementations, for debugging and tests */
export const bases: Record<string, AnyFn> = Object.create(null);
/** how many times each function has been wrapped or overridden */
export const wrapCount: Record<string, number> = Object.create(null);

/** register the original implementations (the legacy code does this once, at the top of the game, via hoisting) */
export function define(fns: Record<string, AnyFn>): void {
  for (const k in fns){
    if (typeof fns[k] !== 'function') throw new TypeError('define: ' + k + ' is not a function');
    if (k in api) throw new Error('define: ' + k + ' is already defined');
    api[k] = bases[k] = fns[k]; wrapCount[k] = 0;
  }
}

/** wrap a registered function: mw gets the current implementation and returns the new one */
export function wrap<F extends AnyFn = AnyFn>(name: string, mw: Middleware<F>): void {
  const next = api[name] as F;
  if (!next) throw new Error('wrap: unknown function ' + name);
  const f = mw(next);
  if (typeof f !== 'function') throw new TypeError('wrap(' + name + '): the middleware must return a function');
  api[name] = f; wrapCount[name]++;
}

/** replace a registered function outright (the old implementation is not called) */
export function override<F extends AnyFn = AnyFn>(name: string, f: F): void { wrap(name, () => f); }
