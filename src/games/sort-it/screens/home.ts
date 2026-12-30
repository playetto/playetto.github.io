import { LEVEL_IDS } from '../data/levels';
import { t } from '../i18n';
import { rackSvg } from '../render/art';
import { iconButton, mainButton, quietButton, wordmark } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** A rack half sorted: one tube finished, one nearly, the rest waiting. */
const SCENE = [[1, 1, 1, 1], [0, 2, 0, 4], [2, 2, 2], [4, 0, 4, 0]];

export function homeScreen({ host, progress, sound, open }: Services): Screen {
  const total = LEVEL_IDS.length;
  const { done, stars } = progress.tally();
  const next = progress.next;
  const element = build(
    'home',
    `<header class="head">${iconButton('exit', 'back', t('allGames'))}${iconButton('settings', 'settings', t('settings'))}</header>
    <div class="intro"><h1 tabindex="-1">${wordmark()}</h1><p>${t('tagline')}</p></div>
    ${rackSvg(SCENE, { attributes: 'class="scene" aria-hidden="true"' })}
    <div class="summary">
      <p>${next === null ? t('allDone') : t('levelsCleared', { done, total })}</p>
      <p>${t('starCount', { got: stars, all: total * 3 })}</p>
      <div class="gauge" aria-hidden="true"><i style="width:${(done / total) * 100}%"></i></div>
    </div>
    ${mainButton('play', t('play'), next === null ? '' : t('playLevel', { n: next + 1 }))}
    <nav>${quietButton('levels', t('levels'))}${quietButton('records', t('progress'))}</nav>`,
  );
  onPress(element, {
    exit: () => host.exit(),
    settings: () => open('options'),
    play: () => {
      sound.tap();
      open(next === null ? 'levels' : `level-${next + 1}`);
    },
    levels: () => open('levels'),
    records: () => open('records'),
  });
  return { element };
}
