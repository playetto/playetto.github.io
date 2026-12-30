import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../../../shared/i18n/types';
import { language, setLanguage, t } from '../i18n';
import { topBar } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** The language is the platform's and changes everywhere. The sound belongs to this game alone. */
export function settingsScreen({ progress, sound, up }: Services): Screen {
  const choice = (name: string, value: string, label: string, chosen: boolean): string => `<button type="button" data-do="set" data-name="${name}" data-value="${value}" aria-pressed="${chosen}">${label}</button>`;
  const row = (title: string, choices: string): string => `<div class="setting" role="group" aria-label="${title}"><h2>${title}</h2><div class="choices">${choices}</div></div>`;
  const markup = (): string => `${topBar(t('settings'))}
    ${row(t('language'), LANGUAGES.map((code) => choice('language', code, LANGUAGE_NAMES[code], code === language())).join(''))}
    ${row(t('soundEffects'), choice('sound', 'on', t('on'), progress.sound) + choice('sound', 'off', t('off'), !progress.sound))}`;
  const element = build('settings scrolls', markup());
  onPress(element, {
    back: up,
    set: ({ dataset: { name, value } }) => {
      if (name === 'language') setLanguage(value as Language);
      else progress.sound = sound.enabled = value === 'on';
      sound.tap();
      element.innerHTML = markup();
      element.querySelector<HTMLElement>(`[data-name="${name}"][data-value="${value}"]`)!.focus({ preventScroll: true });
    },
  });
  return { element };
}
