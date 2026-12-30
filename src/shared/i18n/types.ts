import { LOCALES } from '../../locales';

export type Language = keyof typeof LOCALES;
export const LANGUAGES = Object.keys(LOCALES) as Language[];

/** A text written in every language, for content that lives with its game, such as level tips. */
export type Localized = Readonly<Record<Language, string>>;

export const isLanguage = (value: unknown): value is Language => LANGUAGES.includes(value as Language);

export const LANGUAGE_NAMES = Object.fromEntries(LANGUAGES.map((language) => [language, LOCALES[language].name])) as Localized;
