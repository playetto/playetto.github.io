import { RELEASED } from '../../games/registry';
import type { ReleasedGame } from '../../games/types';
import { dayClock } from '../../shared/daily/dayClock';
import { pick } from '../../shared/i18n';
import { calendar, monthOf } from '../components/calendar';
import { gameTitle } from '../components/gameCard';
import { dayWords, figures, platformFigures } from '../components/figures';
import { html, nothing, type Raw } from '../components/html';
import { emptyState } from '../components/brand';
import { meter, pageHeader } from '../components/parts';
import { t } from '../i18n';
import type { Page, PageData } from './types';

function personalBests(game: ReleasedGame, { progress }: PageData): Raw {
  const saved = progress.for(game.id);
  return html`
    <p>${pick(game.bests.note)}</p>
    <ol class="bests">${game.bests.list((id) => saved.record(id)).map(({ label, value, stars, perfect }) => {
      const words = value === null ? t('bestNone', { n: label }) : t('bestLevel', { n: label, value, stars });
      return html`<li class="${value === null ? 'none' : perfect ? 'perfect' : ''}" aria-label="${words}">
        <span>${label}</span><strong>${value ?? '–'}</strong>
      </li>`;
    })}</ol>`;
}

function recentGames({ progress }: PageData): Raw {
  const games = progress.recentGames();
  const first = RELEASED[0];
  if (games.length === 0) return emptyState(t('emptyRecent'), first && { address: first.id, label: t('emptyStart', { game: first.title }) });
  return html`<ul class="recent">${games.map(({ id, lastPlayed }) => {
    const game = RELEASED.find((g) => g.id === id)!;
    const summary = progress.for(id).summary();
    return html`<li><a href="#${id}">
      <img src="${game.cover}" alt="" width="600" height="600" />
      <div>
        ${gameTitle(game, 'h3')}
        <p>${lastPlayed ? dayWords(lastPlayed) : nothing}</p>
        ${meter(summary)}
        <p>${t('levelsOf', { done: summary.completed, total: summary.total })}</p>
      </div>
    </a></li>`;
  })}</ul>`;
}

/** Everything the player has done, from what is saved on this device. */
export const progressPage: Page = {
  content: (data) => {
    const { progress, daily } = data;
    const today = dayClock.today;
    const all = progress.overview();
    const streak = daily.streak(today);
    return html`
      ${pageHeader()}
      <main class="page progress-page">
        <h1 tabindex="-1">${t('progress')}</h1>
        ${figures([
          ...platformFigures(progress).filter(({ name }) => name !== 'recent'),
          { name: 'stars', label: t('starsEarned'), value: all.stars, after: ` / ${all.maxStars}` },
        ])}

        <section aria-labelledby="history">
          <h2 id="history">${t('history')}</h2>
          ${figures([
            { name: 'streak', label: t('streak'), value: streak.current },
            { name: 'longest', label: t('longest'), value: streak.longest },
            { name: 'stamps', label: t('stamps'), value: streak.total },
          ])}
          <div class="history">${calendar(daily, monthOf(today), today)}</div>
        </section>

        <section aria-labelledby="bests">
          <h2 id="bests">${t('bests')}</h2>
          ${RELEASED.map((game) => html`${gameTitle(game, 'h3')}${personalBests(game, data)}`)}
        </section>

        <section aria-labelledby="recent">
          <h2 id="recent">${t('recentGames')}</h2>
          ${recentGames(data)}
        </section>
      </main>`;
  },

  bind: (root, { daily }) => {
    const history = root.querySelector<HTMLElement>('.history')!;
    history.addEventListener('click', (event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>('[data-month]');
      if (!button) return;
      const forward = button.dataset.month! > (history.querySelector<HTMLElement>('[data-day]')?.dataset.day ?? '');
      history.innerHTML = calendar(daily, button.dataset.month!, dayClock.today).markup;
      const buttons = history.querySelectorAll<HTMLButtonElement>('[data-month]');
      const same = buttons[forward ? 1 : 0]!;
      (same.disabled ? buttons[forward ? 0 : 1]! : same).focus({ preventScroll: true });
    });
  },
};
