import { LOCALES, type Texts } from '../../locales';
import { LANGUAGES, type Language, type Localized } from './types';

let current: Language = 'en';
const listeners = new Set<(language: Language) => void>();

/** The language of the whole platform. Games read it and may offer to change it. */
export const language = (): Language => current;

export function setLanguage(next: Language): void {
  const changed = next !== current;
  current = next;
  if (typeof document !== 'undefined') document.documentElement.lang = LOCALES[next].tag;
  if (changed) for (const listener of [...listeners]) listener(next);
}

/** Calls back after every change. Returns a function that stops it. */
export function onLanguageChange(listener: (language: Language) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The device's first language if there is a translation for it, otherwise English. */
export function detectLanguage(preferred: readonly string[]): Language {
  return LANGUAGES.find((language) => LOCALES[language].serves.test(preferred[0] ?? '')) ?? 'en';
}

export const pick = (text: Localized): string => text[current];

type Section = Exclude<keyof Texts, 'games'>;

/** Makes a lookup for one section of the locale files. {name} marks a value filled in at runtime. */
export function createTranslator<S extends Section>(section: S) {
  return (key: keyof Texts[S] & string, values: Readonly<Record<string, string | number>> = {}): string =>
    (LOCALES[current].texts[section] as Record<string, string>)[key]!.replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));
}

/** A game's words on the platform, in every language. */
export function gameText<Id extends keyof Texts['games']>(id: Id, key: keyof Texts['games'][Id] & string): Localized {
  return Object.fromEntries(LANGUAGES.map((language) => [language, (LOCALES[language].texts.games[id] as Record<string, string>)[key]])) as unknown as Localized;
}

/** Joins short phrases the way the current language does. */
export const joined = (...phrases: readonly (string | undefined)[]): string => phrases.filter(Boolean).join(LOCALES[current].comma);

const dated = (date: Date, options: Intl.DateTimeFormatOptions): string => date.toLocaleDateString(LOCALES[current].dates, options);

/** Day and month, such as "24 December" or "12月24日". */
export const longDate = (date: Date): string => dated(date, { day: 'numeric', month: 'long' });

/** Such as "December 2026" or "2026年12月". */
export const monthTitle = (date: Date): string => dated(date, { month: 'long', year: 'numeric' });

/** One letter and one full name for each day of the week, from Sunday. */
export function weekdays(): { readonly short: string; readonly long: string }[] {
  // 4 January 2026 is a Sunday.
  return Array.from({ length: 7 }, (_, i) => {
    const day = new Date(2026, 0, 4 + i);
    return { short: dated(day, { weekday: 'narrow' }), long: dated(day, { weekday: 'long' }) };
  });
}
