import { describe, it, expect, vi } from 'vitest';
import { HOOKS, onHook, runHooks, gameEvent } from '../../src/core/events';
import { api, define, wrap, override, bases } from '../../src/core/hooks';
import { store } from '../../src/core/store';

describe('events', () => {
  it('run in registration order; { order } moves a hook earlier or later; errors are logged, not thrown', () => {
    const seen: string[] = [];
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    onHook('event', t => seen.push('a' + t));
    onHook('event', () => { throw new Error('boom'); });
    onHook('event', t => seen.push('late' + t), { order: 5 });
    onHook('event', t => seen.push('b' + t));
    const off = onHook('event', t => seen.push('first' + t), { order: -1 });
    gameEvent('1');
    off(); runHooks('event', '2', {});
    expect(seen).toEqual(['first1', 'a1', 'b1', 'late1', 'a2', 'b2', 'late2']);
    expect(err).toHaveBeenCalledTimes(2);
    expect(HOOKS.event.length).toBe(4);
    err.mockRestore();
  });
});

describe('wrap', () => {
  it('stacks like the old reassignments and passes this, arguments and the return value through', () => {
    define({ t1(this: any, a: number, b: number){ return [this && this.tag, a + b]; } });
    wrap('t1', next => function(this: any, a: number, b: number){ const r = next.apply(this, arguments as any); return [...r, 'w1']; });
    wrap('t1', next => function(this: any, ...a: any[]){ return [...next.apply(this, a), 'w2']; });
    expect(api.t1.call({ tag: 'me' }, 2, 3)).toEqual(['me', 5, 'w1', 'w2']);
    expect(bases.t1.call({}, 1, 1)).toEqual([undefined, 2]);
    override('t1', () => 'new');
    expect(api.t1()).toBe('new');
    expect(() => wrap('nope', n => n)).toThrow();
    expect(() => define({ t1: () => 0 })).toThrow();
  });
});

describe('store', () => {
  it('never throws without localStorage', () => {
    expect(store.get('x')).toBe(null);
    expect(() => store.set('x', 1)).not.toThrow();
  });
});
