import { CHAPTERS, firstLevelOf, LEVEL_IDS, minimumOf } from '../data/levels';
import { pick, t } from '../i18n';
import { lane, topBar } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** How far the player is, chapter by chapter, with the fewest moves for every level. */
export function recordsScreen({ progress, up }: Services): Screen {
  const total = LEVEL_IDS.length;
  const { done, stars } = progress.tally();
  const element = build(
    'records scrolls',
    `${topBar(t('records'))}
    <dl class="numbers">
      <div data-figure="completed"><dt>${t('cleared')}</dt><dd>${done}<small> / ${total}</small></dd></div>
      <div data-figure="rate"><dt>${t('completionRate')}</dt><dd>${Math.floor((done / total) * 100)}%</dd></div>
      <div data-figure="stars"><dt>${t('stars')}</dt><dd>${stars}<small> / ${total * 3}</small></dd></div>
    </dl>
    <p class="note">${t('recordsNote')}</p>
    ${CHAPTERS.map((chapter, i) => {
      const first = firstLevelOf(i);
      const cleared = progress.tally(first, chapter.levels.length).done;
      const items = chapter.levels.map((level, k) => {
        const n = first + k + 1;
        const record = progress.get(first + k);
        const minimum = minimumOf(level);
        const label = record ? t('recordBest', { n, moves: record.bestMoves, minimum }) : t('recordNone', { n });
        return `<li aria-label="${label}" class="${record && record.bestMoves <= minimum ? 'fewest' : ''}"><span>${n}</span><strong>${record?.bestMoves ?? '–'}</strong></li>`;
      });
      return `<section class="chapter" aria-labelledby="records-${i}"><header><h2 id="records-${i}">${pick(chapter.name)}</h2><p>${t('levelsCleared', { done: cleared, total: chapter.levels.length })}</p></header><ol class="fewest-moves">${items.join('')}</ol>${lane(cleared, chapter.levels.length)}</section>`;
    }).join('')}`,
  );
  onPress(element, { back: up });
  return { element };
}
