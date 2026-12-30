import { SharePanel } from '../../../shared/share/SharePanel';
import type { Stars } from '../config/scoring';
import type { Position } from '../core/rules';
import { LEVELS } from '../data/levels';
import { t } from '../i18n';
import { rackSvg } from '../render/art';
import { shareCard } from '../share/shareCard';
import type { Outcome } from '../storage/ProgressStore';
import { iconButton, mainButton, quietButton, stars as starRow } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

export interface Finished {
  readonly index: number;
  readonly moves: number;
  readonly stars: Stars;
  readonly position: Position;
  readonly outcome: Outcome;
}

export function resultScreen({ host, progress, sound, open }: Services, finished: Finished): Screen {
  const { index, moves, stars, position, outcome } = finished;
  const level = LEVELS[index]!;
  const last = index === LEVELS.length - 1;
  const tubes = position.filter((tube) => tube.length > 0);
  const remark =
    moves <= level.shortest ? t('shortestFound') : moves <= level.par ? t('shortestIs', { n: level.shortest }) : t('overPar', { over: moves - level.par, par: level.par });

  const element = build(
    'result scrolls',
    `<header class="head">${iconButton('levels', 'back', t('levels'))}<p>${t('levelTitle', { n: index + 1 })}</p></header>
    ${rackSvg(tubes, { marks: progress.marks, attributes: 'class="rack" aria-hidden="true"' })}
    <h1 tabindex="-1">${t('wellSorted')}</h1>
    ${starRow(stars, t('starCount', { got: stars, all: 3 }))}
    <p class="remark">${remark}</p>
    <dl class="numbers">
      <div data-figure="moves"><dt>${t('moves')}</dt><dd>${moves}</dd></div>
      <div data-figure="par"><dt>${t('par')}</dt><dd>${level.par}</dd></div>
      <div data-figure="best"${outcome.newBest ? ' class="new"' : ''}><dt>${t(outcome.newBest ? 'newBest' : 'best')}</dt><dd>${outcome.record.bestMoves}</dd></div>
    </dl>
    ${last ? mainButton('levels', t('levels'), progress.next === null ? t('allDone') : '') : mainButton('next', t('nextLevel'), t('playLevel', { n: index + 2 }))}
    <nav>${quietButton('share', t('shareResult'))}${quietButton('again', t('playAgain'))}</nav>
    ${quietButton('exit', t('allGames'))}`,
  );
  const panel = new SharePanel(() => undefined);
  onPress(element, {
    next: () => open(`level-${index + 2}`),
    again: () => open(`level-${index + 1}`),
    levels: () => open('levels'),
    exit: () => host.exit(),
    share: async () => {
      const card = await shareCard(finished, progress.marks);
      if (element.isConnected) await panel.open(card);
    },
  });
  for (let i = 0; i < stars; i++) sound.star(i, 0.25 + i * 0.16);
  return { element, destroy: () => panel.close() };
}
