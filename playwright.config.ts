import { defineConfig } from '@playwright/test';

/** Real touch input in phone-sized windows, and a mouse and keyboard on desktop. */
const phone = (width: number, height: number, deviceScaleFactor: number) => ({
  viewport: { width, height },
  deviceScaleFactor,
  hasTouch: true,
  isMobile: true,
});
const testIgnore = 'desktop.spec.ts';

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 45_000,
  workers: 2,
  reporter: 'list',
  use: { baseURL: 'http://localhost:5199' },
  webServer: { command: 'npx vite --port 5199 --strictPort', url: 'http://localhost:5199', reuseExistingServer: true },
  projects: [
    { name: 'small phone 320x568', use: phone(320, 568, 2), testIgnore },
    { name: 'phone in browser 375x553', use: phone(375, 553, 2), testIgnore },
    { name: 'phone 390x844', use: phone(390, 844, 3), testIgnore },
    { name: 'large phone 430x932', use: phone(430, 932, 3), testIgnore },
    { name: 'tablet 768x1024', use: phone(768, 1024, 2), testIgnore },
    { name: 'desktop 1280x800', use: { viewport: { width: 1280, height: 800 } }, testMatch: 'desktop.spec.ts' },
  ],
});
