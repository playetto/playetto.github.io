import { iconButton, starRow } from '../../../shared/game/icons';
import { BALLS, COLORS } from '../config/palette';
import { t } from '../i18n';
import { WORDMARK } from '../render/wordmark';

export { ICONS, iconButton } from '../../../shared/game/icons';

/** A tube lying on its side: flat at the mouth, round at the end, with a ball that rolls when pressed. */
export const mainButton = (action: string, label: string, detail = ''): string => `<button type="button" class="main" data-do="${action}"><span>${label}</span>${detail ? `<small>${detail}</small>` : ''}<i aria-hidden="true"></i></button>`;
export const quietButton = (action: string, label: string): string => `<button type="button" class="quiet" data-do="${action}"><span>${label}</span></button>`;

/** The top of an inner screen. */
export const topBar = (title: string, right = ''): string => `<header class="head">${iconButton('back', 'back', t('back'))}<h1 tabindex="-1">${title}</h1>${right}</header>`;

export const wordmark = (): string => `<svg class="wordmark" viewBox="${WORDMARK.viewBox}" role="img" aria-label="SORTETTO">${WORDMARK.inside}</svg>`;

export const stars = (count: number, label = ''): string => starRow(count, { fill: BALLS.B.base, line: BALLS.B.deep, empty: COLORS.glass }, label);
