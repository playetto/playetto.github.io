import { isReleased } from '../../games/registry';
import type { GameModule } from '../../games/types';
import { pick } from '../../shared/i18n';
import type { ProgressService } from '../../shared/progress/ProgressService';
import { t } from '../i18n';
import { symbol } from './brand';
import { html, nothing, Raw } from './html';
import { meter, playLabel } from './parts';

const raw = (markup: string): Raw => new Raw(markup);

/** A game's name in its own typeface, or the platform's if it has none. */
export const gameTitle = (game: GameModule, level: 'h2' | 'h3', id?: string): Raw => html`<${raw(level)}${id ? html` id="${id}"` : nothing} class="title"${game.titleFont ? html` data-own style="--title: ${game.titleFont}"` : nothing}>${game.title}</${raw(level)}>`;

interface CardParts {
  readonly picture: Raw;
  readonly status: Raw;
  readonly title: Raw;
  readonly category: string;
  readonly about: string;
  readonly state: Raw;
  readonly action: Raw;
}

/** Every card has the same six parts in the same places, filled or not, so any two line up. */
const layout = ({ picture, status, title, category, about, state, action }: CardParts): Raw => html`
  <div class="cover">${picture}${status}</div>
  ${title}
  <p class="category">${category}</p>
  <p class="about">${about}</p>
  <div class="state">${state}</div>
  <div class="action">${action}</div>`;

/**
 * A game in the library. A released game is one big link. An announced game is not a link at all,
 * so there is nothing to press by accident.
 */
export function gameCard(game: GameModule, progress: ProgressService): Raw {
  const about = {
    picture: html`<img src="${game.cover}" alt="" width="600" height="600" />`,
    title: gameTitle(game, 'h3'),
    category: pick(game.category),
    about: pick(game.description),
  };
  if (!isReleased(game)) {
    return html`<li class="card" data-game="${game.id}" data-status="coming-soon">${layout({
      ...about,
      status: html`<p class="status">${t('comingSoon')}</p>`,
      state: nothing,
      action: html`<p class="closed">${t('notOpen')}</p>`,
    })}</li>`;
  }
  const summary = progress.for(game.id).summary();
  return html`<li class="card" data-game="${game.id}" data-status="released"><a href="#${game.id}">${layout({
    ...about,
    status: html`<p class="status">${t('released')}</p>`,
    state: html`${meter(summary)}<p class="count">${t('levelsOf', { done: summary.completed, total: summary.total })}</p>`,
    action: html`<span class="play">${playLabel(summary)}</span>`,
  })}</a></li>`;
}

/** Room for what comes next. It stands for no particular game, so it is not in the registry. */
export const futureCard = (): Raw => html`<li class="card" data-game="future" data-status="none">${layout({
  picture: html`<div class="blank">${symbol('outline')}</div>`,
  status: nothing,
  title: html`<h3>${t('futureTitle')}</h3>`,
  category: t('futureCategory'),
  about: t('futureText'),
  state: nothing,
  action: nothing,
})}</li>`;
