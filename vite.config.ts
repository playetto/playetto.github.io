import { readFileSync } from 'node:fs';
import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { appIcon, logo } from './src/brand/logo';

/** The licences of others' work go wherever the page goes: beside it as a file, or inside it when it is the only file. */
const licenses = (single: boolean): string =>
  single
    ? `<!--\n${readFileSync('public/THIRD-PARTY-LICENSES.txt', 'utf8').replace(/-{2,}/g, (dashes) => '='.repeat(dashes.length))}-->`
    : '<!-- Software and fonts by others in this page: see THIRD-PARTY-LICENSES.txt -->';

/** Puts the logo into the page itself, so it is there before any script has loaded. */
const brand = (single: boolean): Plugin => ({
  name: 'brand',
  transformIndexHtml: {
    order: 'pre',
    handler: (html) =>
      html
        .replace('<!-- brand:symbol -->', logo('symbol', 'light', { className: 'building' }))
        .replace('<!-- brand:licenses -->', licenses(single))
        .replace(
          '<!-- brand:icons -->',
          single
            ? `<link rel="icon" href="data:image/svg+xml,${encodeURIComponent(appIcon('light', { rounded: true }))}" />`
            : `<link rel="icon" href="./favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="./apple-touch-icon.png" />
    <link rel="manifest" href="./manifest.webmanifest" />`,
        ),
  },
});

export default defineConfig(({ mode }) => {
  const single = mode === 'single';
  return {
    // Relative paths, so the build runs from any folder or inside an app shell.
    base: './',
    // One file has nothing beside it: its icon is written into the page.
    publicDir: single ? false : 'public',
    plugins: [brand(single), ...(single ? [viteSingleFile()] : [])],
    build: {
      target: 'es2020',
      outDir: single ? 'dist-single' : 'dist',
      chunkSizeWarningLimit: 1600,
      ...(single ? {} : { rollupOptions: { output: { manualChunks: { phaser: ['phaser'] } } } }),
    },
    test: { include: ['tests/unit/**/*.test.ts'] },
  };
});
