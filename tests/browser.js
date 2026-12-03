// How the tests start Chrome. On a Mac: the installed Google Chrome with the GPU (WebGL through Metal), like
// .claude/devtools/smoke.sh did. In CI (Linux, no GPU): Playwright's own Chromium with SwiftShader WebGL.
// Set PW_CHROMIUM=1 to use Playwright's Chromium locally too.
// PW_SWIFTSHADER=1 uses the installed Chrome but with SwiftShader, to see locally how slow CI will be.
export function launchOptions(){
  const sw = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  if (process.env.CI || process.env.PW_CHROMIUM) return { args: sw };
  if (process.env.PW_SWIFTSHADER) return { channel: 'chrome', args: sw };
  if (process.platform === 'darwin') return { channel: 'chrome', args: ['--enable-gpu', '--use-angle=metal'] };
  return { channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] };
}

export const VIEWPORT = { width: 1280, height: 800 };

/** open the game and wait until the test hooks are there (the Pages-style builds start the game after the assets load) */
export async function openGame(page, url, { settle = 6000 } = {}){
  const t0 = Date.now();
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120000 });
  await page.waitForFunction(() => typeof window.__rr === 'function' && typeof window.__pump === 'function', null, { timeout: 120000 });
  // the old CDP smoke waited 6 s after navigating before the first step; keep the same settle time
  const left = settle - (Date.now() - t0);
  if (left > 0) await page.waitForTimeout(left);
}
