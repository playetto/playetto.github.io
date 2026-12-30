import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOCKUP, SYMBOL, WORDMARK } from '../../src/brand/geometry';
import { appIcon, logo, type Tone, type Variant } from '../../src/brand/logo';
import { BRAND_NAME, COLORS } from '../../src/brand/tokens';
import en from '../../src/locales/en.json';
import zh from '../../src/locales/zh-Hant.json';

const css = readFileSync('src/brand/tokens.css', 'utf8');
const colorsIn = (svg: string): string[] => [...new Set(svg.match(/#[0-9a-f]{6}/g))].sort();

describe('colour tokens', () => {
  it('are the colours of Brand Identity V1.0', () => {
    expect(COLORS).toMatchObject({ ivory: '#f5f2ea', charcoal: '#252722', sage: '#91a995', terracotta: '#e5a16f', butter: '#e8d98d', stone: '#d9d2c4' });
  });

  it('are the same in CSS and in code', () => {
    for (const [name, hex] of Object.entries(COLORS)) expect(css, name).toContain(`--${name}: ${hex};`);
  });

  it('are the only colours in the platform’s styles', () => {
    for (const file of globSync('src/{platform,shared}/**/*.css')) expect(readFileSync(file, 'utf8').match(/#[0-9a-f]{3,8}\b(?=[;\s)])/gi) ?? [], file).toEqual([]);
  });

  it('keep text readable: at least 4.5:1', () => {
    const light = (hex: string): number => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
    };
    const contrast = (a: string, b: string): number => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    for (const [text, ground] of [
      ['charcoal', 'ivory'], ['muted', 'ivory'], ['charcoal', 'butter'], ['charcoal', 'sage'], ['charcoal', 'stone'], ['ivory', 'charcoal'], ['stone', 'charcoal'],
    ] as const) expect(contrast(COLORS[text], COLORS[ground]), `${text} on ${ground}`).toBeGreaterThanOrEqual(4.5);
  });
});

describe('logo', () => {
  it('comes in every version, each in the right colours', () => {
    const { charcoal, ivory, butter, sage, terracotta } = COLORS;
    expect(colorsIn(logo('primary', 'light'))).toEqual([charcoal, butter, sage, terracotta].sort());
    expect(colorsIn(logo('symbol', 'dark'))).toEqual([ivory, butter, sage, terracotta].sort());
    expect(colorsIn(logo('primary', 'charcoal'))).toEqual([charcoal]);
    expect(colorsIn(logo('wordmark', 'ivory'))).toEqual([ivory]);
  });

  it('is pure geometry: no picture, no font, no trademark sign', () => {
    for (const variant of ['primary', 'symbol', 'wordmark'] as const) {
      expect(logo(variant)).not.toMatch(/<image|<text|data:|font|[®™]/);
      expect(logo(variant)).toContain('aria-label="PLAYETTO"');
    }
    expect(WORDMARK.letters).toHaveLength(BRAND_NAME.length);
  });

  it('gives every game its name, and leaves the ids alone', async () => {
    const { GAMES } = await import('../../src/games/registry');
    expect([BRAND_NAME, ...GAMES.map(({ title }) => title)]).toEqual(['PLAYETTO', 'TRACETTO', 'SORTETTO', 'WOBBLETTO', 'NUDGETTO']);
    // Players' records are filed under these.
    expect(GAMES.map(({ id }) => id)).toEqual(['one-line', 'sort-it', 'tilt', 'unblock']);
  });

  it('leaves room around every round shape, so none is cut flat', () => {
    // The O reaches furthest: 106 from its middle, in letters 204 high.
    const [, , top, , height] = /viewBox="(\S+) (\S+) (\S+) (\S+)"/.exec(logo('wordmark'))!.map(Number) as [number, number, number, number, number];
    expect(top).toBeLessThan(102 - 106);
    expect(top + height).toBeGreaterThan(102 + 106);
  });

  it('keeps the proportions that were approved', () => {
    expect(SYMBOL.width / SYMBOL.height).toBeCloseTo(396 / 383, 1);
    // The approved lockup was 1935 wide with 1448 of letters. PLAYETTO has 1368.
    expect(LOCKUP.width / LOCKUP.height).toBeCloseTo((1935 - 80) / 383, 1);
    expect(WORDMARK.height / SYMBOL.height).toBeCloseTo(206 / 383, 2);
  });

  it('keeps the app icon inside the circle that phones crop to', () => {
    const [, x, y, scale] = /translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)/.exec(appIcon())!.map(Number);
    const corners = [[0, 0], [SYMBOL.width, 0], [0, SYMBOL.height], [SYMBOL.width, SYMBOL.height]].map(([cx, cy]) => Math.hypot(x! + cx! * scale! - 512, y! + cy! * scale! - 512));
    expect(Math.max(...corners)).toBeLessThanOrEqual(1024 * 0.4);
  });

  it('is what the exported files contain', () => {
    const file = (path: string): string => readFileSync(path, 'utf8').trim();
    for (const variant of ['primary', 'symbol', 'wordmark'] as Variant[])
      for (const tone of ['light', 'dark', 'charcoal', 'ivory'] as Tone[]) expect(file(`brand/logo/playetto-${variant}-${tone}.svg`), 'run `npm run brand`').toBe(logo(variant, tone));
    expect(file('public/favicon.svg')).toBe(appIcon('light', { rounded: true }));
  });
});

describe('words', () => {
  it('has the approved taglines, and one name in every language', () => {
    expect(en.brand).toMatchObject({ tagline: 'A Playground for the Mind.', motto: 'Think. Play. Discover.' });
    for (const texts of [en, zh]) expect(JSON.stringify(texts)).not.toMatch(/Puzzle Games|解謎遊戲集|[®™]/);
  });

  it('keeps interface text in the locale files, and out of the code', () => {
    // Level names and tips belong to the levels and are written beside them, in both languages.
    const files = globSync('src/**/*.ts').filter((file) => !/locales|data[\\/]levels\.ts$/.test(file));
    const chinese = files.filter((file) => /[\u4e00-\u9fff]/.test(readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').replace("'關，！'", '')));
    expect(chinese).toEqual([]);
  });
});
