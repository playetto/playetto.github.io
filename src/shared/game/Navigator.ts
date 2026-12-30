import type { LevelProgress } from './LevelProgress';
import type { Screen, ScreenServices } from './screen';

export const OPTIONS = 'options';

/** The position of the level in an address such as "level-7", or null. */
export function levelIn(address: string, levels: number): number | null {
  const n = Number(/^level-([1-9]\d*)$/.exec(address)?.[1] ?? 0);
  return n >= 1 && n <= levels ? n - 1 : null;
}

export interface Screens<S, Finished> {
  readonly levels: number;
  /** By address: '' is the start, `OPTIONS` the settings. */
  readonly pages: Readonly<Record<string, (services: S) => Screen>>;
  play(services: S, level: number, onFinished: (finished: Finished) => void): Screen;
  result(services: S, finished: Finished): Screen;
}

/**
 * Shows one screen of a game at a time. Screens ask to go somewhere, the platform updates the address and
 * the history, and answers through `show`. The browser's own buttons arrive the same way.
 */
export class Navigator<S extends ScreenServices & { readonly progress: LevelProgress }, Finished> {
  private address: string | null = null;
  /** The screen the settings were opened from. */
  private under = '';
  private screen: Screen | null = null;
  private readonly services: S;

  constructor(private readonly stage: HTMLElement, services: Omit<S, 'open' | 'up'>, private readonly screens: Screens<S, Finished>) {
    this.services = { ...services, open: (address: string) => this.open(address), up: () => this.up() } as unknown as S;
  }

  show(address: string): void {
    const { screens, services } = this;
    const level = this.levelOf(address);
    if (level !== null && services.progress.isUnlocked(level)) {
      this.address = address;
      this.mount(screens.play(services, level, (finished) => this.mount(screens.result(services, finished))));
      return;
    }
    const page = screens.pages[address];
    if (!page) {
      // A locked level leads to the list, and anything unknown to the start.
      services.host.navigate(level === null ? '' : 'levels', { replace: true });
      return;
    }
    this.address = address;
    this.mount(page(services));
  }

  destroy(): void {
    this.screen?.destroy?.();
    this.screen = null;
    this.stage.replaceChildren();
  }

  private levelOf(address: string | null): number | null {
    return address === null ? null : levelIn(address, this.screens.levels);
  }

  private open(address: string): void {
    const { host } = this.services;
    if (address === this.address) {
      // "Play again": the same address, from the beginning.
      host.draft.set(null);
      this.show(address);
      return;
    }
    if (address === OPTIONS) this.under = this.address ?? '';
    // A level that is done with is not worth going back to, so the next one takes its place.
    host.navigate(address, { replace: this.levelOf(this.address) !== null && address !== OPTIONS });
  }

  private up(): void {
    if (this.address === OPTIONS) {
      this.services.host.navigate(this.under);
      return;
    }
    this.open(this.levelOf(this.address) !== null ? 'levels' : '');
  }

  private mount(screen: Screen): void {
    this.screen?.destroy?.();
    this.screen = screen;
    this.stage.replaceChildren(screen.element);
    screen.element.querySelector<HTMLElement>('h1[tabindex]')?.focus({ preventScroll: true });
  }
}
