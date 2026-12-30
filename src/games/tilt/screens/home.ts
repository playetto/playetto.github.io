import { LEVEL_IDS, LEVELS } from '../data/levels';
import { t } from '../i18n';
import { play } from '../physics/search';
import { restOf } from '../physics/simulate';
import { Board } from '../render/Board';
import { iconButton, mainButton, quietButton, wordmark } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** The level that plays itself once on the start screen. */
const SHOWN = LEVELS[2]!;

export function homeScreen({ host, progress, sound, open }: Services): Screen {
  const total = LEVEL_IDS.length;
  const { done, stars } = progress.tally();
  const { next } = progress;
  const element = build(
    'home',
    `<header class="head">${iconButton('exit', 'back', t('allGames'))}${iconButton('settings', 'settings', t('settings'))}</header>
    <div class="intro"><h1 tabindex="-1">${wordmark()}</h1><p>${t('tagline')}</p></div>
    <div class="summary">
      <p>${next === null ? t('allDone') : t('levelsCleared', { done, total })}</p>
      <p>${t('starCount', { got: stars, all: total * 3 })}</p>
      <div class="gauge" aria-hidden="true"><i style="width:${(done / total) * 100}%"></i></div>
    </div>
    ${mainButton('play', t('play'), next === null ? '' : t('playLevel', { n: next + 1 }))}
    <nav>${quietButton('levels', t('levels'))}${quietButton('records', t('records'))}</nav>`,
  );
  const board = new Board(SHOWN.scene, restOf(SHOWN.scene), null);
  element.querySelector('.intro')!.after(board.element);
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const start = still ? 0 : window.setTimeout(() => void board.play(play(SHOWN.scene, SHOWN.solution, undefined, true)[0]!), 700);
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
  return {
    element,
    destroy: () => {
      clearTimeout(start);
      board.destroy();
    },
  };
}
