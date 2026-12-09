import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import roadRiotLegacy from './tools/vite-legacy-concat.mjs';

// Builds (see README.md):
//   vite                        dev server: assets as files + debug hooks (window.__rr, __ev, __pump)
//   vite build --mode pages     dist/           GitHub Pages (https://arya-anandhun.github.io/road-riot/), assets as files
//   vite build --mode artifact  dist-artifact/  ONE self-contained index.html for claude.ai (assets inlined)
//   vite build --mode test      dist-test/      like pages (base /) + debug hooks, for the Playwright tests
type Kind = 'artifact' | 'pages' | 'test' | 'dev';

export default defineConfig(({ command, mode }) => {
  const kind: Kind = mode === 'artifact' ? 'artifact' : mode === 'test' ? 'test'
    : mode === 'pages' || command === 'build' ? 'pages' : 'dev';
  const outDir = { artifact: 'dist-artifact', pages: 'dist', test: 'dist-test', dev: 'dist-test' }[kind];
  return {
    base: kind === 'pages' ? '/road-riot/' : kind === 'artifact' ? './' : '/',
    publicDir: kind === 'artifact' ? false : 'public',
    build: { outDir, emptyOutDir: true, reportCompressedSize: false, chunkSizeWarningLimit: 10000 },
    plugins: [roadRiotLegacy({ kind }), kind === 'artifact' ? viteSingleFile() : null],
    server: { port: Number(process.env.PORT) || 5173 },
    preview: { port: Number(process.env.PORT) || 8891, strictPort: true },
  };
});
