import type { GameHost } from '../../games/types';

export interface Screen {
  readonly element: HTMLElement;
  destroy?(): void;
}

/** What every screen of a game may use. A game adds its own progress and sound. */
export interface ScreenServices {
  readonly host: GameHost;
  /** Opens a screen by its address: '', 'levels', 'level-7', 'records', 'options'. */
  open(screen: string): void;
  /** One step back: from a level to the levels, from there to the start. */
  up(): void;
}

/** Builds a screen from markup. Texts come from the locale files, never from the player. */
export function build(className: string, markup: string): HTMLElement {
  const element = document.createElement('section');
  element.className = className;
  element.innerHTML = markup;
  return element;
}

/** Runs `actions[name]` when something marked data-do="name" is pressed. */
export function onPress(element: HTMLElement, actions: Readonly<Record<string, (pressed: HTMLElement) => unknown>>): void {
  element.addEventListener('click', (event) => {
    const pressed = (event.target as Element).closest<HTMLElement>('[data-do]');
    if (pressed) actions[pressed.dataset.do!]?.(pressed);
  });
}
