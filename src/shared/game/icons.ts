const icon = (paths: string): string => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

/** The controls that games have in common. */
export const ICONS = {
  back: icon('<path d="M14.5 5l-7 7 7 7"/>'),
  settings: icon('<path d="M3 8h9m6 0h3M3 16.5h3m6 0h9"/><circle cx="15" cy="8" r="3"/><circle cx="9" cy="16.5" r="3"/>'),
  undo: icon('<path d="M8.5 5L4 9.5 8.5 14M4.5 9.5H14a5.5 5.5 0 010 11h-3"/>'),
  hint: icon('<path d="M9 17.5h6M10 20.5h4M12 3.5a6 6 0 00-3.6 10.8c.5.4.8 1 .8 1.7h5.6c0-.7.3-1.3.8-1.7A6 6 0 0012 3.5z"/>'),
  restart: icon('<path d="M19.5 12a7.5 7.5 0 11-2.4-5.5M19.5 3.5v4h-4"/>'),
  lock: icon('<rect x="6" y="11" width="12" height="8.5" rx="2"/><path d="M8.5 11V8.2a3.5 3.5 0 017 0V11"/>'),
};

/** The class name is the game's to style. */
export const iconButton = (action: string, name: keyof typeof ICONS, label: string): string => `<button type="button" class="round" data-do="${action}" aria-label="${label}">${ICONS[name]}</button>`;

const STAR = 'M12 2.6l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6-5.9-3.2-5.9 3.2 1.2-6.6L2.5 9.6l6.6-.9z';

export interface StarPaint {
  readonly fill: string;
  readonly line: string;
  readonly empty: string;
}

/** Three stars, the earned ones filled. Without a label they are decoration. */
export const starRow = (count: number, { fill, line, empty }: StarPaint, label = ''): string =>
  `<span class="stars" ${label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"'}>${[0, 1, 2]
    .map((i) => `<svg viewBox="0 0 24 24" class="${i < count ? 'on' : ''}"><path d="${STAR}" fill="${i < count ? fill : 'none'}" stroke="${i < count ? line : empty}" stroke-width="1.4" stroke-linejoin="round"/></svg>`)
    .join('')}</span>`;
