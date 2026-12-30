import en from './en.json';
import zhHant from './zh-Hant.json';

/** Every text of the interface. English is the reference: another language must have the same keys. */
export type Texts = typeof en;

interface Locale {
  /** The language in its own words. */
  readonly name: string;
  /** For the page's lang attribute. */
  readonly tag: string;
  /** How dates are written. */
  readonly dates: string;
  /** Which device languages it serves. */
  readonly serves: RegExp;
  /** What goes between two short phrases. */
  readonly comma: string;
  readonly texts: Texts;
}

/**
 * The languages. To add one: translate a copy of en.json, add it here, and follow the type checker
 * to the level tips in the games. If it needs letters the bundled fonts lack, see scripts/build-fonts.ts.
 * The key is saved with the player's settings, so never rename one.
 */
export const LOCALES = {
  en: { name: 'English', tag: 'en', dates: 'en-GB', serves: /^en\b/i, comma: ', ', texts: en },
  /** Traditional Chinese, as written in Taiwan. */
  zh: { name: '中文', tag: 'zh-Hant-TW', dates: 'zh-TW', serves: /^zh\b/i, comma: '，', texts: zhHant },
} as const satisfies Record<string, Locale>;
