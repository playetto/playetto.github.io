import { iconButton, starRow } from '../../../shared/game/icons';
import { COLORS } from '../config/palette';
import { t } from '../i18n';
import { WORDMARK } from '../render/wordmark';

export { ICONS, iconButton } from '../../../shared/game/icons';

const ARROW = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 5.5l6.5 6.5-6.5 6.5"/></svg>';

/** The target block in its lane, about to slide out. */
export const mainButton = (action: string, label: string, detail = ''): string => `<button type="button" class="main" data-do="${action}"><span class="slab">${label}${ARROW}</span><small>${detail}</small></button>`;
export const quietButton = (action: string, label: string): string => `<button type="button" class="quiet" data-do="${action}">${label}</button>`;

/** The top of an inner screen. */
export const topBar = (title: string, right = ''): string => `<header class="head">${iconButton('back', 'back', t('back'))}<h1 tabindex="-1">${title}</h1>${right}</header>`;

export const wordmark = (): string => `<svg class="wordmark" viewBox="${WORDMARK.viewBox}" role="img" aria-label="NUDGETTO">${WORDMARK.inside}</svg>`;

export const stars = (count: number, label = ''): string => starRow(count, { fill: COLORS.star, line: COLORS.starLine, empty: COLORS.starEmpty }, label);

/** How far something is: the target block on its way to the exit. */
export const lane = (done: number, total: number): string => `<div class="lane${done === total ? ' clear' : ''}" style="--way:${done / total}" aria-hidden="true"><i>${ARROW}</i></div>`;
