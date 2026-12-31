import fs from 'node:fs';
import { test, expect } from '@playwright/test';
// @ts-ignore (plain JS helper)
import { openGame } from './browser.js';

// Save compatibility: saves written by the game BEFORE refactor Step 3 (tests/fixtures/saves/, recorded with
// tools/record-save-fixtures.mjs from the old one-file game) must load without errors and keep cash, cars, upgrades
// and progress; starting a mode and saving again must keep them too.
const dir = new URL('./fixtures/saves/', import.meta.url);
const fixtures = fs.readdirSync(dir).filter(f => f.endsWith('.json')).sort();

for (const name of fixtures){
  test('old save loads: ' + name, async ({ page }) => {
    const ls: Record<string, string> = JSON.parse(fs.readFileSync(new URL(name, dir), 'utf8')).localStorage;
    const want = JSON.parse(ls['marinaHeat.save2']), wantCash = +ls['marinaHeat.cash'];
    const errors: string[] = [];
    page.on('pageerror', e => errors.push(String(e && (e.stack || e.message) || e).slice(0, 400)));
    // put the save in place before the game's first script runs (only on the first load of this page)
    await page.addInitScript(items => {
      if (sessionStorage.getItem('rrFixture')) return;
      sessionStorage.setItem('rrFixture', '1'); localStorage.clear();
      localStorage.setItem('roadRiot.festival', 'off');   // no New Year gift: these tests compare the cash
      for (const k in items) localStorage.setItem(k, items[k]);
    }, ls);
    await openGame(page, '/', { settle: 2000 });
    const got = await page.evaluate(() => {
      const R = (window as any).__rr(), ev = (window as any).__ev;
      return { cash: R.cash, owned: R.save.owned.slice(), current: R.save.current, up: { ...R.save.up }, color: R.save.color,
        rim: R.save.rim, glow: R.save.glow, xp: ev('ST.xp'), races: ev('ST.races'), am: R.save.am ? JSON.stringify(R.save.am) : null };
    });
    expect(got.cash).toBe(wantCash);
    expect(got.owned).toEqual(want.owned);
    expect(got.current).toBe(want.current);
    expect(got.up).toEqual(want.up);
    expect(got.rim).toBe(want.rim || 'gold');
    expect(got.glow).toBe(want.glow || 'lime');
    expect(got.color).toBe(want.color >= 10 ? 1 : want.color);
    expect(got.xp).toBe(+(want.stats?.xp || 0));
    expect(got.races).toBe(+(want.stats?.races || 0));
    if (want.am) expect(JSON.parse(got.am!)).toEqual(want.am);

    // drive a little in free roam with that car, then save: nothing may be lost
    const after = await page.evaluate(() => {
      const ev = (window as any).__ev;
      document.getElementById('intro')!.hidden = true; (window as any).__rr().openMenu();
      document.getElementById('mFree')!.click(); (window as any).__pump(5);
      const R = (window as any).__rr();   // __rr() is a snapshot: take it after the mode started
      R.keys.gas = true; (window as any).__pump(60); R.keys.gas = false; (window as any).__pump(5);
      ev('persist()');
      const s = JSON.parse(localStorage.getItem('marinaHeat.save2')!);
      return { car: R.player && R.player.spec.id, owned: s.owned, current: s.current, cash: +localStorage.getItem('marinaHeat.cash')!, state: R.state };
    });
    expect(after.car).toBe(want.current);
    expect(after.owned).toEqual(want.owned);
    expect(after.current).toBe(want.current);
    expect(after.cash).toBeGreaterThanOrEqual(wantCash);   // a progressed player can earn a bonus on the first drive
    expect(after.state).toBe('play');
    expect(errors).toEqual([]);
  });
}

// Joining a brand new browser's save with an account save: the outfit came from one and "who you are" from the other, so
// both leads looked like Vikram and Nila's finished missions were forgotten.
for (const [name, now, broken] of [['new browser', null, false], ['already mixed up', 0, true], ['mixed up while playing Vikram', 1, true]] as const){
  test('the two leads never look the same: ' + name, async ({ page }) => {
    await openGame(page, '/', { settle: 2000 });
    const r = await page.evaluate(async ([now, broken]: any) => {
      const w = window as any, ev = w.__ev, g = ev('game'); document.getElementById('intro')!.hidden = true; w.__rr().openMenu(); document.getElementById('mFree')!.click(); w.__pump(5);
      const acc = JSON.parse(JSON.stringify(g.save)), V = acc.leads.list[1].look, N = Object.assign({}, V, { style: 'long', hat: 'none', glasses: 'none', shirt: 0xff4fa3 });
      Object.assign(acc, { look: V, owned: ['hatch', 'tusker'], current: 'tusker', leads: { cur: broken ? now : 1, list: [{ look: broken ? V : N, car: 'hatch', color: 1, m: 1 }, { look: V, car: 'tusker', color: 8, m: 0 }] } }); g.save.t = 2000;
      w.claude = { use: async (k: string) => k === 'user' ? { id: async () => 'u1' } : { doc: () => ({ get: async () => ({ exists: true, data: () => ({ v: 1, t: 1000, save: acc, cash: 9000 }) }), set: async () => {} }) } };
      await ev('acctInit()'); w.__pump(10); const S = g.save.leads, same = () => JSON.stringify(g.save.look) === JSON.stringify(g.save.leads.list[1 - g.save.leads.cur].look), out: any = { cur: S.cur, look: g.save.look, same: same(), m: S.list[0].m, car: g.save.current, want: { V, N } };
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ' })); w.__pump(300); out.cur2 = g.save.leads.cur; out.same2 = same();
      g.save.leads.list[1 - g.save.leads.cur].look = JSON.parse(JSON.stringify(g.save.look)); w.__pump(5); out.onPurpose = same(); return out;
    }, [now, broken] as any);
    expect(r.same).toBe(false); expect(r.cur2).toBe(1 - r.cur); expect(r.same2).toBe(false); expect(r.onPurpose).toBe(true); expect(r.m).toBe(1); expect(r.car).toBe('tusker'); expect(r.cur).toBe(broken ? now : 1);
    if (r.cur === 1) expect(r.look).toEqual(r.want.V);
  });
}
