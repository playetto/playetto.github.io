import { BRAND_NAME } from '../brand/tokens';
import { GAMES, RELEASED } from '../games/registry';
import type { GameHost, ReleasedGame } from '../games/types';
import { DailyService } from '../shared/daily/DailyService';
import { dayClock } from '../shared/daily/dayClock';
import { onLanguageChange, setLanguage } from '../shared/i18n';
import type { ProgressService } from '../shared/progress/ProgressService';
import { t } from './i18n';
import { Router, type Arrival, type Entry } from './navigation/Router';
import { gameAddress, parseAddress, type PageName } from './navigation/routes';
import { dailyPage } from './pages/daily';
import { homePage } from './pages/home';
import { preferencesPage } from './pages/preferences';
import { progressPage } from './pages/progress';
import type { Page, PageData } from './pages/types';
import type { Drafts } from './services/drafts';
import { GameLauncher } from './services/GameLauncher';
import type { Statistics } from './services/Statistics';

const CONTENT: Readonly<Record<PageName, Page>> = { home: homePage, games: homePage, daily: dailyPage, progress: progressPage, preferences: preferencesPage };

/** Puts the page, the open game and the address together. */
export class App {
  private readonly router = new Router((entry, how) => this.arrive(entry, how));
  private readonly launcher: GameLauncher;
  private readonly data: PageData;
  private page: PageName | null = null;
  /** Stops whatever the current page keeps running. */
  private unbind: (() => void) | void = undefined;
  /** How far each platform page was scrolled, by history entry. */
  private readonly scrolled = new Map<string, number>();
  private shownEntry = '';

  constructor(private readonly root: HTMLElement, gameContainer: HTMLElement, private readonly progress: ProgressService, private readonly drafts: Drafts, private readonly statistics: Statistics) {
    this.data = { progress, daily: new DailyService(RELEASED, progress), counting: statistics.counting };
    this.launcher = new GameLauncher(gameContainer, (game, container) => this.hostFor(game, container), () => progress.ready);
    setLanguage(progress.language(navigator.languages ?? [navigator.language]));
    onLanguageChange((language) => {
      progress.saveLanguage(language);
      this.label();
      if (this.page) this.render(this.page, window.scrollY);
    });
    // Records from the account can arrive after the page is up.
    progress.onChange(() => {
      setLanguage(progress.language(navigator.languages ?? [navigator.language]));
      // The settings show it themselves, so nothing the player is typing there is lost.
      if (this.page && this.page !== 'preferences') this.render(this.page, window.scrollY);
    });
    // At midnight the date, the challenge and the streak are all out of date.
    dayClock.onChange(() => {
      if (this.page) this.render(this.page, window.scrollY);
      // On phones the page can stay open for days.
      statistics.opened();
    });
    for (const game of RELEASED) progress.for(game.id).onResult = (levelId) => statistics.won(game, levelId);
    root.addEventListener('click', (event) => this.followLink(event));
  }

  start(): void {
    this.statistics.opened();
    this.router.start();
  }

  private arrive(entry: Entry, how: Arrival): void {
    const route = parseAddress(entry.address, GAMES);
    if (this.page && !this.launcher.current) this.scrolled.set(this.shownEntry, window.scrollY);

    if (route.kind === 'redirect') {
      this.router.go(route.instead, { replace: true });
      return;
    }
    this.shownEntry = entry.id;
    if (route.kind === 'game') {
      this.page = null;
      this.stopPage();
      if (this.launcher.current !== route.game) this.statistics.game(route.game);
      this.launcher.open(route.game, route.screen);
      this.label(route.game);
      return;
    }
    this.launcher.close();
    const back = how === 'traverse' ? this.scrolled.get(entry.id) : undefined;
    this.render(route.page, back ?? 0, back === undefined && how !== 'load');
    this.label();
  }

  private render(page: PageName, scroll: number, moveFocus = false): void {
    this.stopPage();
    this.page = page;
    const { content, bind } = CONTENT[page];
    this.root.innerHTML = content(this.data).markup;
    this.root.dataset.page = page;
    this.unbind = bind?.(this.root, this.data);

    const heading = this.root.querySelector<HTMLElement>(page === 'games' ? '#games' : 'h1[tabindex]');
    window.scrollTo(0, scroll);
    if (page === 'games' && scroll === 0) heading?.scrollIntoView();
    // Screen readers and the keyboard carry on from the top of the new page.
    if (moveFocus) heading?.focus({ preventScroll: true });
  }

  private stopPage(): void {
    this.unbind?.();
    this.unbind = undefined;
  }

  /** Names the window and the notice for sideways phones. */
  private label(game: ReleasedGame | null = this.launcher.current): void {
    // The game first, then the house it belongs to.
    document.title = game ? `${game.title}, ${BRAND_NAME}` : BRAND_NAME;
    document.getElementById('rotate')!.textContent = t('rotate');
  }

  private followLink(event: MouseEvent): void {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link) return;
    event.preventDefault();
    this.router.go(link.getAttribute('href')!.slice(1));
  }

  private hostFor(game: ReleasedGame, container: HTMLElement): GameHost {
    const { router, drafts } = this;
    return {
      container,
      progress: this.progress.for(game.id),
      navigate: (screen, options) => router.go(gameAddress(game.id, screen), options),
      streak: () => this.data.daily.streak(dayClock.today).current,
      exit: () => {
        const outside = router.behind((address) => {
          const route = parseAddress(address, GAMES);
          return route.kind !== 'game' || route.game.id !== game.id;
        });
        router.go(outside ?? '', { replace: true });
      },
      draft: {
        get: () => drafts.get(router.current.id),
        set: (value) => drafts.set(router.current.id, value),
      },
    };
  }
}
