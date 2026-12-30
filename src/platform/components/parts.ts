import { logo, type Tone } from '../../brand/logo';
import type { ProgressSummary } from '../../shared/progress/types';
import { t } from '../i18n';
import { html, Raw } from './html';

const icon = (paths: string): Raw =>
  new Raw(`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`);

const SETTINGS = icon('<path d="M3 8h9m6 0h3M3 16.5h3m6 0h9"/><circle cx="15" cy="8" r="3"/><circle cx="9" cy="16.5" r="3"/>');
const BACK = icon('<path d="M14.5 5l-7 7 7 7"/>');

export const settingsLink = (): Raw => html`<a class="icon" href="#preferences" aria-label="${t('settings')}">${SETTINGS}</a>`;
const backLink = (): Raw => html`<a class="icon back" href="#" aria-label="${t('back')}">${BACK}</a>`;

/** The header of an inner page: the way back, and the symbol, since the page has its own title. */
export const pageHeader = (tone: Tone = 'light'): Raw => html`<header class="top">${backLink()}${new Raw(logo('symbol', tone, { className: 'sign' }))}</header>`;

/** The main action of a section: a solid bar that ends in a ring. */
export const barLink = (address: string, label: string): Raw => html`<a class="bar" href="#${address}"><span>${label}</span><i aria-hidden="true"></i></a>`;

/** A lesser action: the same bar, in outline. */
export const quietLink = (address: string, label: string): Raw => html`<a class="bar quiet" href="#${address}"><span>${label}</span></a>`;

export function meter({ completed, total }: ProgressSummary): Raw {
  const share = total === 0 ? 0 : Math.round((completed / total) * 1000) / 10;
  return html`<div class="meter" aria-hidden="true"><i style="width:${share}%"></i></div>`;
}

export const playLabel = ({ completed, total, started }: ProgressSummary): string =>
  t(completed === total ? 'replay' : started ? 'resume' : 'start');
