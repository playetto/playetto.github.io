import { GAMES, RELEASED } from '../../games/registry';
import { dateOfDay } from '../../shared/daily/calendar';
import { dayClock } from '../../shared/daily/dayClock';
import { longDate, pick } from '../../shared/i18n';
import type { ProgressService } from '../../shared/progress/ProgressService';
import type { StorageIssue } from '../../shared/progress/types';
import { primaryLogo, signature } from '../components/brand';
import { figures, platformFigures, titleOf } from '../components/figures';
import { futureCard, gameCard, gameTitle } from '../components/gameCard';
import { html, nothing, type Raw } from '../components/html';
import { barLink, meter, playLabel, settingsLink } from '../components/parts';
import { brandText, t } from '../i18n';
import type { Page, PageData } from './types';

function notice({ kind, game }: StorageIssue): string {
  const key = { 'migration-incomplete': 'issueMigration', damaged: 'issueDamaged', newer: 'issueNewer', blocked: 'issueBlocked' } as const;
  return t(key[kind], { game: titleOf(game) });
}

/** Only when there is something to know: records on their way, not safe yet, or in a place that forgets. */
function keepingNotice({ keeping }: ProgressService): string[] {
  if (keeping === 'connecting') return [t('keepConnecting')];
  if (keeping === 'waiting') return [t('keepWaiting')];
  // Inside another app's page the browser may drop what it saved. On a site of its own it does not.
  return keeping === 'browser' && globalThis.self !== globalThis.top ? [t('keepRisk')] : [];
}

function featured(progress: ProgressService): Raw {
  const game = RELEASED[0];
  if (!game) return nothing;
  const summary = progress.for(game.id).summary();
  return html`<section class="featured" aria-labelledby="featured-title">
    <img src="${game.cover}" alt="" width="600" height="600" />
    <div>
      ${gameTitle(game, 'h2', 'featured-title')}
      <p class="category">${pick(game.category)}</p>
      <p class="about">${pick(game.description)}</p>
      <p class="figure"><strong>${summary.completed}/${summary.total}</strong> ${t('levelsLabel')}</p>
      ${meter(summary)}
      ${barLink(game.id, playLabel(summary))}
    </div>
  </section>`;
}

function dailyBand({ daily }: PageData): Raw {
  const today = dayClock.today;
  const date = longDate(dateOfDay(today));
  const { current } = daily.streak(today);
  return html`<section class="daily" aria-labelledby="daily-title">
    <div>
      <h2 id="daily-title">${t('daily')}</h2>
      <p>${t(daily.result(today) ? 'dailyDone' : 'dailyWaiting', { date })}</p>
      ${current > 1 ? html`<p class="run">${t('runOf', { n: current })}</p>` : nothing}
    </div>
    ${barLink('daily', t('dailyOpen'))}
  </section>`;
}

function myProgress({ progress }: PageData): Raw {
  const issues = [...new Set([...progress.issues.map(notice), ...keepingNotice(progress)])];
  return html`<section class="progress" aria-labelledby="progress-title">
    <h2 id="progress-title">${t('progress')}</h2>
    ${figures(platformFigures(progress))}
    ${issues.map((text) => html`<p class="notice" role="status">${text}</p>`)}
    ${barLink('progress', t('progressAll'))}
    ${signature()}
  </section>`;
}

export const homePage: Page = {
  content: (data) => {
    const { progress } = data;
    const all = progress.overview();
    return html`
    <header class="top">
      <h1><a href="#">${primaryLogo()}</a></h1>
      ${settingsLink()}
    </header>
    <div class="strap">
      <p>${brandText('tagline')}</p>
      <p>${t('levelsOf', { done: all.completedLevels, total: all.playableLevels })}</p>
    </div>
    <main>
      ${featured(progress)}
      <section class="library" aria-labelledby="games">
        <h2 id="games" tabindex="-1">${t('games')}</h2>
        <p>${brandText('motto')}</p>
        <ul>${GAMES.map((game) => gameCard(game, progress))}${futureCard()}</ul>
      </section>
      ${dailyBand(data)}
      ${myProgress(data)}
    </main>`;
  },
};
