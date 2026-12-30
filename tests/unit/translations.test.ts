import { globSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../src/games/one-line/data/levels';
import { CHAPTERS as SORT_CHAPTERS } from '../../src/games/sort-it/data/levels';
import { CHAPTERS as TILT_CHAPTERS } from '../../src/games/tilt/data/levels';
import { CHAPTERS as UNBLOCK_CHAPTERS } from '../../src/games/unblock/data/levels';
import { longDate, setLanguage, t } from '../../src/games/one-line/i18n';
import { LOCALES } from '../../src/locales';
import { detectLanguage } from '../../src/shared/i18n';
import type { Localized } from '../../src/shared/i18n/types';
import { wrapText } from '../../src/games/one-line/ui/wrap';

/** Every text in a locale file, by its path, such as "platform.start". */
const flat = (value: object, path = ''): Map<string, string> =>
  new Map(Object.entries(value).flatMap(([key, inner]) => (typeof inner === 'string' ? [[path + key, inner] as const] : [...flat(inner, `${path}${key}.`)])));

const reference = flat(LOCALES.en.texts);
const others = Object.entries(LOCALES).filter(([language]) => language !== 'en');
/** Level names and tips, which live with the levels. */
const inLevels: [string, Localized][] = [
  ...CHAPTERS.map((chapter, i): [string, Localized] => [`chapter ${i + 1}`, chapter.name]),
  ...CHAPTERS.flatMap((chapter) => chapter.levels).flatMap((level): [string, Localized][] => (level.tip ? [[level.id, level.tip]] : [])),
  ...SORT_CHAPTERS.flatMap(({ name, levels }): [string, Localized][] => [[`sort-it ${name.en}`, name], ...levels.flatMap((level): [string, Localized][] => (level.tip ? [[level.id, level.tip]] : []))]),
  ...TILT_CHAPTERS.flatMap(({ name, levels }): [string, Localized][] => [[`tilt ${name.en}`, name], ...levels.flatMap((level): [string, Localized][] => (level.tip ? [[level.id, level.tip]] : []))]),
  ...UNBLOCK_CHAPTERS.flatMap(({ name, levels }): [string, Localized][] => [[`unblock ${name.en}`, name], ...levels.flatMap((level): [string, Localized][] => (level.tip ? [[level.id, level.tip]] : []))]),
];
const slots = (value: string): string[] => [...value.matchAll(/\{\w+\}/g)].map(String).sort();

afterEach(() => setLanguage('en'));

describe('translations', () => {
  it.each(others)('%s has exactly the texts of the English file, each with the same values to fill in', (_, { texts }) => {
    const translated = flat(texts);
    expect([...translated.keys()].sort()).toEqual([...reference.keys()].sort());
    for (const [key, text] of reference) {
      expect(text.trim(), key).not.toBe('');
      expect(translated.get(key)!.trim(), key).not.toBe('');
      expect(slots(translated.get(key)!), key).toEqual(slots(text));
    }
  });

  it('every text is used somewhere', () => {
    const code = globSync('src/**/*.ts').map((file) => readFileSync(file, 'utf8')).join('\n');
    expect([...reference.keys()].map((key) => key.split('.').at(-1)!).filter((key) => !new RegExp(`['"\`]${key}['"\`]`).test(code))).toEqual([]);
  });

  it.each(inLevels)('%s is written in every language', (_, text) => {
    expect(Object.keys(text).sort()).toEqual(Object.keys(LOCALES).sort());
    expect(Object.values(text).every((value) => value.trim())).toBe(true);
  });

  it('are covered by the bundled Chinese font', () => {
    const bundled = new Set(readFileSync('src/shared/fonts/noto-sans-tc.txt', 'utf8'));
    const used = [...new Set([...flat(LOCALES.zh.texts).values(), ...inLevels.map(([, text]) => text.zh), LOCALES.zh.name, '年月日一二三四五六'].join(''))].filter((c) => c.charCodeAt(0) > 0x2e7f);
    expect(used.filter((c) => !bundled.has(c)), 'run `npm run fonts`').toEqual([]);
  });

  it('switch at once and fill in values', () => {
    expect(t('levelTitle', { n: 7 })).toBe('Level 7');
    expect(longDate(new Date(2026, 11, 24))).toBe('24 December');
    setLanguage('zh');
    expect(t('levelTitle', { n: 7 })).toBe('第 7 關');
    expect(longDate(new Date(2026, 11, 24))).toBe('12月24日');
  });

  it.each([
    [['zh-TW', 'en'], 'zh'],
    [['zh-Hant-HK'], 'zh'],
    [['en-US', 'zh-TW'], 'en'],
    [['ja'], 'en'],
    [[], 'en'],
  ] as const)('starts in the device language: %j is %s', (preferred, expected) => {
    expect(detectLanguage(preferred)).toBe(expected);
  });
});

describe('wrapText', () => {
  const measure = (part: string): number => [...part].reduce((sum, c) => sum + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0);

  it('keeps English words whole', () => {
    expect(wrapText('Follow the green line.', 11, measure)).toEqual(['Follow the', 'green line.']);
  });

  it('breaks Chinese anywhere, but never before closing punctuation', () => {
    expect(wrapText('走不下去了，請復原', 10, measure)).toEqual(['走不下去', '了，請復原']);
  });

  it('leaves a text that fits alone', () => {
    expect(wrapText('已退回 2 步', 40, measure)).toEqual(['已退回 2 步']);
    expect(wrapText('', 40, measure)).toEqual(['']);
  });
});
