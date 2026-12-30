import { GAMES } from '../../games/registry';
import { dayKey, dayNumber } from '../../shared/daily/calendar';
import { longDate } from '../../shared/i18n';
import type { ProgressService } from '../../shared/progress/ProgressService';
import { t } from '../i18n';
import { html, nothing, type Raw } from './html';

export interface Figure {
  readonly label: string;
  readonly value: string | number;
  /** Smaller, after the value. */
  readonly after?: string;
  /** A name instead of a number. */
  readonly words?: boolean;
  readonly name?: string;
}

/** Large numbers with their names above, two to a row on a phone. */
export const figures = (list: readonly Figure[]): Raw => html`<dl class="figures">${list.map(
  ({ label, value, after, words, name = '' }) =>
    html`<div data-figure="${name}"><dt>${label}</dt><dd class="${words ? 'words' : ''}">${value}${after ? html`<small>${after}</small>` : nothing}</dd></div>`,
)}</dl>`;

export const titleOf = (id: string | null): string => GAMES.find((game) => game.id === id)?.title ?? '';

/** "today", "yesterday", or the date. */
export function dayWords(date: Date): string {
  const ago = dayNumber(dayKey(new Date())) - dayNumber(dayKey(date));
  return ago <= 0 ? t('today') : ago === 1 ? t('yesterday') : longDate(date);
}

/** The four platform figures. Each one stands alone, and none of them counts an announced game. */
export function platformFigures(progress: ProgressService): Figure[] {
  const all = progress.overview();
  const recent = progress.recentGames()[0];
  return [
    { name: 'released', label: t('releasedGames'), value: all.releasedGames },
    { name: 'completed', label: t('completedLevels'), value: all.completedLevels },
    { name: 'rate', label: t('completionRate'), value: `${all.completionRate}%` },
    {
      name: 'recent',
      label: t('recentGame'),
      value: recent ? titleOf(recent.id) : t('nothingYet'),
      words: true,
      ...(recent?.lastPlayed ? { after: dayWords(recent.lastPlayed) } : {}),
    },
  ];
}
