import { dateOfDay, nextMidnight } from '../../shared/daily/calendar';
import { dayClock } from '../../shared/daily/dayClock';
import { longDate } from '../../shared/i18n';
import { figures } from '../components/figures';
import { html, nothing } from '../components/html';
import { barLink, pageHeader, quietLink } from '../components/parts';
import { t } from '../i18n';
import { gameAddress } from '../navigation/routes';
import type { Page } from './types';

function untilMidnight(): string {
  const now = new Date();
  const minutes = Math.max(1, Math.ceil((nextMidnight(now).getTime() - now.getTime()) / 60_000));
  return t('hoursMinutes', { h: Math.floor(minutes / 60), m: minutes % 60 });
}

/** Today's challenge: its board, whether it is solved, the streak, and when the next one comes. */
export const dailyPage: Page = {
  content: ({ daily }) => {
    const today = dayClock.today;
    const game = daily.gameFor(today);
    const result = daily.result(today);
    const streak = daily.streak(today);
    return html`
      ${pageHeader('charcoal')}
      <main class="page daily-page" data-day="${today}">
        <h1 tabindex="-1">${t('daily')}</h1>
        <p class="date">${longDate(dateOfDay(today))}</p>
        ${game ? html`<div class="board" role="img" aria-label="${t('dailyBoard')}"></div>
          <p>${t('dailyFrom', { game: game.title })}</p>
          <p>${t(result ? 'dailyStamp' : 'dailyRule')}</p>
          ${barLink(gameAddress(game.id, game.daily!.screen), t(result ? 'dailyAgain' : 'dailyPlay'))}` : nothing}
        ${figures([
          { name: 'streak', label: t('streak'), value: streak.current },
          { name: 'next', label: t('dailyNext'), value: untilMidnight(), words: true },
        ])}
        ${quietLink('progress', t('dailyHistory'))}
      </main>`;
  },

  bind: (root, { daily }) => {
    const today = dayClock.today;
    const game = daily.gameFor(today);
    const board = root.querySelector<HTMLElement>('.board');
    if (game && board) {
      game.daily!.picture(today).then(
        (svg) => { board.innerHTML = svg; },
        () => board.remove(),
      );
    }
    const left = root.querySelector('[data-figure=next] dd')!;
    const timer = setInterval(() => { left.textContent = untilMidnight(); }, 10_000);
    return () => clearInterval(timer);
  },
};
