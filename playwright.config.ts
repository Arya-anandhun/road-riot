import { defineConfig } from '@playwright/test';
// @ts-ignore (plain JS helper shared with tools/record-layout-hash.mjs)
import { launchOptions, VIEWPORT } from './tests/browser.js';

// Runs against the TEST build (dist-test/: Pages-style assets + debug hooks), served by `vite preview`.
// `npm run test:smoke` builds it first. Port: PORT env or 8891.
const PORT = Number(process.env.PORT) || 8891;

export default defineConfig({
  testDir: 'tests',
  testMatch: '*.spec.ts',
  timeout: (process.env.CI ? 120 : 15) * 60 * 1000,
  workers: 1,
  fullyParallel: false,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}/`,
    viewport: VIEWPORT,
    launchOptions: launchOptions(),
    trace: 'retain-on-failure',
  },
  webServer: {
    command: `npx vite preview --mode test --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60 * 1000,
  },
});
