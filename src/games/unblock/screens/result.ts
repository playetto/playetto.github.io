import type { Outcome, Stars } from '../../../shared/game/LevelProgress';
import { SharePanel } from '../../../shared/share/SharePanel';
import { boardOf, type Position } from '../core/rules';
import { LEVELS, minimumOf } from '../data/levels';
import { t } from '../i18n';
import { boardSvg } from '../render/art';
import { shareCard } from '../share/shareCard';
import { iconButton, mainButton, quietButton, stars as starRow } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

export interface Finished {
  readonly index: number;
  readonly moves: number;
  readonly stars: Stars;
  /** The board as it was left. */
  readonly position: Position;
  readonly outcome: Outcome;
}

export function resultScreen({ host, progress, sound, open }: Services, finished: Finished): Screen {
  const { index, moves, stars, position, outcome } = finished;
  const level = LEVELS[index]!;
  const minimum = minimumOf(level);
  const last = index === LEVELS.length - 1;
  const element = build(
    'result scrolls',
    `<header class="head">${iconButton('levels', 'back', t('levels'))}<p>${t('levelTitle', { n: index + 1 })}</p></header>
    ${boardSvg(boardOf(level.layout), position, 'class="picture" aria-hidden="true"')}
    <h1 tabindex="-1">${t('pathCleared')}</h1>
    ${starRow(stars, t('starCount', { got: stars, all: 3 }))}
    <p class="remark">${moves <= minimum ? t('fewestMade') : t('overMinimum', { over: moves - minimum, minimum })}</p>
    <dl class="numbers">
      <div data-figure="moves"><dt>${t('yourMoves')}</dt><dd>${moves}</dd></div>
      <div data-figure="minimum"><dt>${t('minimum')}</dt><dd>${minimum}</dd></div>
      <div data-figure="best"${outcome.newBest ? ' class="new"' : ''}><dt>${t(outcome.newBest ? 'newBest' : 'best')}</dt><dd>${outcome.record.bestMoves}</dd></div>
    </dl>
    ${last ? mainButton('levels', t('levels'), progress.next === null ? t('allDone') : '') : mainButton('next', t('nextLevel'), t('playLevel', { n: index + 2 }))}
    <nav>${quietButton('share', t('shareResult'))}${quietButton('again', t('playAgain'))}</nav>
    <button type="button" class="link" data-do="exit">${t('allGames')}</button>`,
  );
  const panel = new SharePanel(() => undefined);
  onPress(element, {
    next: () => open(`level-${index + 2}`),
    again: () => open(`level-${index + 1}`),
    levels: () => open('levels'),
    exit: () => host.exit(),
    share: async () => {
      const card = await shareCard(finished);
      if (element.isConnected) await panel.open(card);
    },
  });
  for (let i = 0; i < stars; i++) sound.star(i, 0.25 + i * 0.16);
  return { element, destroy: () => panel.close() };
}
