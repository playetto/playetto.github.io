import { CHAPTERS, firstLevelOf, LEVEL_IDS } from '../data/levels';
import { pick, t } from '../i18n';
import { ballArt, BALL_SHADING } from '../render/art';
import { topBar } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** How far the player is, chapter by chapter: a tube on its side with a ball for every cleared level. */
export function recordsScreen({ progress, up }: Services): Screen {
  const total = LEVEL_IDS.length;
  const { done, stars } = progress.tally();
  const element = build(
    'records scrolls',
    `${topBar(t('progress'))}
    <svg width="0" height="0" aria-hidden="true" class="shading"><defs>${BALL_SHADING}</defs></svg>
    <dl class="numbers">
      <div data-figure="completed"><dt>${t('cleared')}</dt><dd>${done}<small> / ${total}</small></dd></div>
      <div data-figure="rate"><dt>${t('completionRate')}</dt><dd>${Math.floor((done / total) * 100)}%</dd></div>
      <div data-figure="stars"><dt>${t('stars')}</dt><dd>${stars}<small> / ${total * 3}</small></dd></div>
    </dl>
    <p class="note">${t('recordsNote')}</p>
    ${CHAPTERS.map((chapter, i) => {
      const first = firstLevelOf(i);
      const cleared = progress.tally(first, chapter.levels.length).done;
      return `<section class="chapter" aria-labelledby="records-${i}"><header><h2 id="records-${i}">${pick(chapter.name)}</h2><p>${t('levelsCleared', { done: cleared, total: chapter.levels.length })}</p></header>
      <ol class="shelf">${chapter.levels
        .map((level, k) => {
          const n = first + k + 1;
          const record = progress.get(first + k);
          const label = record ? t('recordBest', { n, moves: record.bestMoves, par: level.par }) : t('recordNone', { n });
          const ball = record ? `<svg viewBox="-50 -50 100 100" aria-hidden="true">${ballArt(i)}</svg>` : '';
          return `<li aria-label="${label}" class="${record ? 'done' : ''}${record && record.bestMoves <= level.shortest ? ' shortest' : ''}"><span>${ball}<b>${n}</b></span><strong>${record?.bestMoves ?? '–'}</strong></li>`;
        })
        .join('')}</ol></section>`;
    }).join('')}`,
  );
  onPress(element, { back: up });
  return { element };
}
