import { iconButton, starRow } from '../../../shared/game/icons';
import { COLORS } from '../config/palette';
import { t } from '../i18n';
import { WORDMARK } from '../render/wordmark';

export { ICONS, iconButton } from '../../../shared/game/icons';

/** A platform with a ball on it. Pressed, it tilts and the ball rolls. */
export const mainButton = (action: string, label: string, detail = ''): string => `<button type="button" class="main" data-do="${action}"><span>${label}</span>${detail ? `<small>${detail}</small>` : ''}<i aria-hidden="true"></i></button>`;
export const quietButton = (action: string, label: string): string => `<button type="button" class="quiet" data-do="${action}">${label}</button>`;

/** The top of an inner screen. */
export const topBar = (title: string, right = ''): string => `<header class="head">${iconButton('back', 'back', t('back'))}<h1 tabindex="-1">${title}</h1>${right}</header>`;

export const wordmark = (): string => `<svg class="wordmark" viewBox="${WORDMARK.viewBox}" role="img" aria-label="WOBBLETTO">${WORDMARK.inside}</svg>`;

export const stars = (count: number, label = ''): string => starRow(count, { fill: COLORS.butter, line: COLORS.butterDeep, empty: COLORS.stoneDeep }, label);

/** Five things on a beam. It leans to the left while the chapter is unfinished, and is level when all five are done. */
export const beam = (items: readonly string[], done: number, className: string): string => `<div class="beam ${className}" style="--lean:${((done - items.length) * 0.55).toFixed(2)}deg"><ol>${items.join('')}</ol></div>`;
