import { dateOfDay, dayKey, dayNumber, shiftDay, type DayKey } from '../../shared/daily/calendar';
import type { DailyService } from '../../shared/daily/DailyService';
import type { ReleasedGame } from '../../games/types';
import { longDate, monthTitle, weekdays } from '../../shared/i18n';
import { t } from '../i18n';
import { html, nothing, type Raw } from './html';

/** The first day of the month a day is in. */
export const monthOf = (day: DayKey): DayKey => `${day.slice(0, 8)}01`;

export function shiftMonth(month: DayKey, by: number): DayKey {
  const first = dateOfDay(month);
  return dayKey(new Date(first.getFullYear(), first.getMonth() + by, 1));
}

/**
 * A month of daily challenges in the colours of the games: green is solved, yellow is today and
 * still open. Days in a row are joined by a line.
 */
export function calendar(daily: DailyService<ReleasedGame>, month: DayKey, today: DayKey): Raw {
  const solved = new Set(daily.history());
  const earliest = monthOf([...solved][0] ?? today);
  const start = shiftDay(month, -dateOfDay(month).getDay());
  const length = dayNumber(shiftMonth(month, 1)) - dayNumber(month);
  const weeks = Math.ceil((dateOfDay(month).getDay() + length) / 7);

  const cell = (day: DayKey, column: number): Raw => {
    if (day.slice(0, 7) !== month.slice(0, 7)) return html`<td></td>`;
    const done = solved.has(day);
    const joined = done && column < 6 && solved.has(shiftDay(day, 1)) && shiftDay(day, 1).slice(0, 7) === month.slice(0, 7);
    const date = longDate(dateOfDay(day));
    const state = done ? 'solved' : day === today ? 'open' : dayNumber(day) > dayNumber(today) ? 'ahead' : 'missed';
    const label = done
      ? t('daySolved', { date, stars: daily.result(day)?.stars ?? 0 })
      : day === today ? t('dayToday', { date }) : '';
    return html`<td class="${state}${joined ? ' joined' : ''}" data-day="${day}">
      <span${label ? html` role="img" aria-label="${label}"` : nothing}>${Number(day.slice(8))}</span>
    </td>`;
  };

  return html`
    <div class="month">
      <button type="button" data-month="${shiftMonth(month, -1)}" aria-label="${t('previousMonth')}"${month <= earliest ? html` disabled` : nothing}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5l-7 7 7 7"/></svg>
      </button>
      <h3 aria-live="polite">${monthTitle(dateOfDay(month))}</h3>
      <button type="button" data-month="${shiftMonth(month, 1)}" aria-label="${t('nextMonth')}"${month >= monthOf(today) ? html` disabled` : nothing}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 5l7 7-7 7"/></svg>
      </button>
    </div>
    <table class="calendar">
      <thead><tr>${weekdays().map(({ short, long }) => html`<th scope="col"><abbr title="${long}">${short}</abbr></th>`)}</tr></thead>
      <tbody>${Array.from({ length: weeks }, (_, week) => html`<tr>${Array.from({ length: 7 }, (_, i) => cell(shiftDay(start, week * 7 + i), i))}</tr>`)}</tbody>
    </table>`;
}
