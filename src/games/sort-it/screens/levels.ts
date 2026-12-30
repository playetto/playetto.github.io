import { CHAPTERS, firstLevelOf, LEVEL_IDS } from '../data/levels';
import { pick, t } from '../i18n';
import { ICONS, stars, topBar } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** How full a level's tube is for its stars. Two stars stay clear of the number. */
const FILL = [0, 0.32, 0.56, 1];

/** All levels, each one a small tube that fills with its stars. */
export function levelsScreen({ progress, sound, open, up }: Services): Screen {
  const { next } = progress;
  const cell = (index: number): string => {
    const n = index + 1;
    const record = progress.get(index);
    const locked = !progress.isUnlocked(index);
    const label = locked ? t('levelLocked', { n }) : record ? t('levelDone', { n, stars: record.stars, moves: record.bestMoves }) : t('levelOpen', { n });
    const kind = locked ? 'locked' : record ? 'done' : 'open';
    return `<li><button type="button" class="level ${kind}${index === next ? ' next' : ''}" data-do="level" data-level="${n}" aria-label="${label}" ${locked ? 'aria-disabled="true"' : ''} style="--fill:${FILL[record?.stars ?? 0]}">
      <span class="flask"><b>${n}</b>${locked ? ICONS.lock : stars(record?.stars ?? 0)}</span>
      <small>${record ? t('bestMoves', { n: record.bestMoves }) : ''}</small>
    </button></li>`;
  };
  const element = build(
    'levels scrolls',
    `${topBar(t('levels'), `<p class="total">${t('starCount', { got: progress.tally().stars, all: LEVEL_IDS.length * 3 })}</p>`)}
    ${CHAPTERS.map((chapter, i) => {
      const first = firstLevelOf(i);
      const { done } = progress.tally(first, chapter.levels.length);
      return `<section class="chapter" aria-labelledby="chapter-${i}"><header><h2 id="chapter-${i}">${pick(chapter.name)}</h2><p>${t('levelsCleared', { done, total: chapter.levels.length })}</p></header><ol>${chapter.levels.map((_, k) => cell(first + k)).join('')}</ol></section>`;
    }).join('')}
    <p class="toast" role="status"></p>`,
  );
  const toast = element.querySelector<HTMLElement>('.toast')!;
  let hiding = 0;
  onPress(element, {
    back: up,
    level: (pressed) => {
      const n = Number(pressed.dataset.level);
      if (progress.isUnlocked(n - 1)) {
        sound.tap();
        open(`level-${n}`);
        return;
      }
      sound.refused();
      pressed.classList.remove('refused');
      void pressed.offsetWidth;
      pressed.classList.add('refused');
      toast.textContent = t('clearFirst', { n: (next ?? 0) + 1 });
      toast.classList.add('shown');
      clearTimeout(hiding);
      hiding = window.setTimeout(() => toast.classList.remove('shown'), 2200);
    },
  });
  // Opens at the chapter the player is in.
  requestAnimationFrame(() => element.querySelector('.next')?.closest('.chapter')?.scrollIntoView({ block: 'center' }));
  return { element, destroy: () => clearTimeout(hiding) };
}
