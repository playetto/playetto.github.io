import { boardOf, startOf } from '../core/rules';
import { LEVEL_IDS, LEVELS } from '../data/levels';
import { t } from '../i18n';
import { boardSvg } from '../render/art';
import { iconButton, lane, mainButton, quietButton, wordmark } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

export function homeScreen({ host, progress, sound, open }: Services): Screen {
  const total = LEVEL_IDS.length;
  const { done, stars } = progress.tally();
  const { next } = progress;
  // The board that is waiting, or the last one when all are done.
  const board = boardOf(LEVELS[next ?? total - 1]!.layout);
  const element = build(
    'home',
    `<header class="head">${iconButton('exit', 'back', t('allGames'))}${iconButton('settings', 'settings', t('settings'))}</header>
    <div class="intro"><h1 tabindex="-1">${wordmark()}</h1><p>${t('tagline')}</p></div>
    ${boardSvg(board, startOf(board), 'class="scene" aria-hidden="true"')}
    <div class="summary">
      <p>${next === null ? t('allDone') : t('levelsCleared', { done, total })}</p>
      <p>${t('starCount', { got: stars, all: total * 3 })}</p>
      ${lane(done, total)}
    </div>
    ${mainButton('play', t('play'), next === null ? '' : t('playLevel', { n: next + 1 }))}
    <nav>${quietButton('levels', t('levels'))}${quietButton('records', t('records'))}</nav>`,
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
