import { CHAPTERS, LEVEL_IDS } from '../data/levels';
import { pick, t } from '../i18n';
import { beam, ICONS, stars, topBar } from './parts';
import { build, onPress, type Screen, type Services } from './screen';

/** All levels as balls, five to a beam. */
export function levelsScreen({ progress, sound, open, up }: Services): Screen {
  const { next } = progress;
  const ball = (index: number): string => {
    const n = index + 1;
    const record = progress.get(index);
    const locked = !progress.isUnlocked(index);
    const label = locked ? t('levelLocked', { n }) : record ? t('levelDone', { n, stars: record.stars, tilts: record.bestMoves }) : t('levelOpen', { n });
    const kind = locked ? 'locked' : record ? 'done' : 'open';
    return `<li><button type="button" class="level ${kind}${index === next ? ' next' : ''}" data-do="level" data-level="${n}" aria-label="${label}" ${locked ? 'aria-disabled="true"' : ''}><b>${n}</b>${locked ? ICONS.lock : stars(record?.stars ?? 0)}</button></li>`;
  };
  let first = 0;
  const element = build(
    'levels scrolls',
    `${topBar(t('levels'), `<p class="total">${t('starCount', { got: progress.tally().stars, all: LEVEL_IDS.length * 3 })}</p>`)}
    ${CHAPTERS.map((chapter, i) => {
      const { length } = chapter.levels;
      const { done } = progress.tally(first, length);
      const items = chapter.levels.map((_, k) => ball(first + k));
      first += length;
      return `<section class="chapter" aria-labelledby="chapter-${i}"><header><h2 id="chapter-${i}">${pick(chapter.name)}</h2><p>${t('levelsCleared', { done, total: length })}</p></header>${beam(items, done, 'rack')}</section>`;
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
      sound.fell();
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
