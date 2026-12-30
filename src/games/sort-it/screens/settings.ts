import { LANGUAGE_NAMES, LANGUAGES, type Language } from '../../../shared/i18n/types';
import { COLOURS } from '../config/palette';
import { language, setLanguage, t } from '../i18n';
import { ballArt, BALL_SHADING } from '../render/art';
import { topBar } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** The language is the platform's and changes everywhere. The other two belong to this game alone. */
export function settingsScreen(services: Services): Screen {
  const { progress, sound, up } = services;
  const choice = (name: string, value: string, label: string, chosen: boolean): string => `<button type="button" data-do="set" data-name="${name}" data-value="${value}" aria-pressed="${chosen}">${label}</button>`;
  const row = (title: string, choices: string, extra = ''): string => `<div class="setting" role="group" aria-label="${title}"><h2>${title}</h2>${extra}<div class="choices">${choices}</div></div>`;
  const onOff = (name: string, on: boolean): string => choice(name, 'on', t('on'), on) + choice(name, 'off', t('off'), !on);

  const markup = (): string => `${topBar(t('settings'))}
    ${row(t('language'), LANGUAGES.map((code) => choice('language', code, LANGUAGE_NAMES[code], code === language())).join(''))}
    ${row(t('soundEffects'), onOff('sound', progress.sound))}
    ${row(
      t('symbols'),
      onOff('marks', progress.marks),
      `<p>${t('symbolsNote')}</p><svg class="sample" viewBox="0 0 ${COLOURS.length * 112} 104" aria-hidden="true"><defs>${BALL_SHADING}</defs>${COLOURS.map((_, i) => `<g transform="translate(${54 + i * 112} 52)">${ballArt(i, progress.marks)}</g>`).join('')}</svg>`,
    )}`;
  const element = build('settings scrolls', markup());

  const set: Readonly<Record<string, (value: string) => void>> = {
    language: (value) => setLanguage(value as Language),
    sound: (value) => {
      progress.sound = sound.enabled = value === 'on';
    },
    marks: (value) => {
      progress.marks = value === 'on';
    },
  };
  onPress(element, {
    back: up,
    set: ({ dataset: { name, value } }) => {
      set[name!]!(value!);
      sound.tap();
      element.innerHTML = markup();
      element.querySelector<HTMLElement>(`[data-name="${name}"][data-value="${value}"]`)!.focus({ preventScroll: true });
    },
  });
  return { element };
}
