import { expect, test } from '@playwright/test';
import { openGame } from './browser.js';

// A phone: real fingers on the on-screen buttons
test.use({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true });

test('phone buttons: slide between the arrows, gas with the other thumb, the drawer', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', e => errors.push(String(e)));
  await openGame(page, '/', { settle: 2000 });
  await page.evaluate(() => { const w = window as any; document.getElementById('intro')!.hidden = true; w.__rr().openMenu(); document.getElementById('mFree')!.click(); w.__pump(40); });
  const cdp = await page.context().newCDPSession(page), finger = async (type: 'touchStart' | 'touchMove' | 'touchEnd', at: number[][]) => { await cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at.map(([x, y], id) => ({ x, y, id })) }); await page.waitForTimeout(150); };   // the browser hands moves over with its next picture
  const mid = (s: string) => page.evaluate(q => { const r = document.querySelector(q)!.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, s);
  const now = (n: number) => page.evaluate(k => { const w = window as any; w.__pump(k); const K = w.__rr().keys; return { keys: ['left', 'right', 'gas', 'brake'].filter(q => K[q]).join('+'), steer: +w.__ev('game.padSteer').toFixed(2) }; }, n);
  const L = await mid('[data-k=left]'), R = await mid('[data-k=right]'), G = await mid('[data-k=gas]'), B = await mid('[data-k=brake]');
  await finger('touchStart', [L]); const tap = await now(1); expect(tap.keys).toBe('left'); expect(tap.steer).toBeGreaterThan(0.2); expect(tap.steer).toBeLessThan(0.8); expect((await now(30)).steer).toBe(1);
  await finger('touchMove', [R]); expect(await now(30)).toEqual({ keys: 'right', steer: -1 });
  await finger('touchStart', [R, G]); expect((await now(2)).keys).toBe('right+gas'); await finger('touchMove', [R, B]); expect((await now(2)).keys).toBe('right+brake');
  await finger('touchEnd', []); expect(await now(2)).toEqual({ keys: '', steer: 0 });
  // one finger slid from GAS to BRAKE, a second one on GAS: lifting the first must not let go of GAS
  const touch = (type: string, id: number, at: number[]) => page.evaluate(([t, i, x, y]: any) => { const el = document.querySelector('[data-k=gas]')!; el.dispatchEvent(new PointerEvent(t, { pointerId: i, clientX: x, clientY: y, bubbles: true })); }, [type, id, at[0], at[1]]);
  await touch('pointerdown', 71, G); await touch('pointermove', 71, B); await touch('pointerdown', 72, G); expect((await now(1)).keys).toBe('gas+brake'); await touch('pointerup', 71, B); await touch('lostpointercapture', 71, B); expect((await now(1)).keys).toBe('gas'); await touch('pointerup', 72, G); await touch('lostpointercapture', 72, G); expect((await now(1)).keys).toBe('');
  const D = await mid('#pbDots'); await finger('touchStart', [D]); await finger('touchEnd', []); await now(12);
  const shown = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#tbar button')].filter(b => b.offsetParent).map(b => b.textContent + (b.dataset.ic ? '' : ' (no picture)')).join()); expect(shown).toContain('MENU,CAM,MAP,MORE,RESET,PHONE'); expect(shown).not.toContain('no picture');
  const P = await mid('#pbMore [data-a=phone]'); await finger('touchStart', [P]); await finger('touchEnd', []); expect(await page.evaluate(() => [document.getElementById('pbMore')!.hidden, document.getElementById('phone')!.hidden])).toEqual([true, false]);
  expect(errors).toEqual([]);
});
