import { logo } from '../../brand/logo';
import type { GameHost, ReleasedGame, RunningGame } from '../../games/types';
import { t } from '../i18n';

interface Session {
  readonly game: ReleasedGame;
  /** The screen to show, kept up to date while the game is still loading. */
  screen: string;
  running: RunningGame | null;
}

/** Longest time a game waits for records from the account, in milliseconds. */
const LONGEST_WAIT = 5_000;

/** Opens and closes games. There is one session at most, so there can never be two games at once. */
export class GameLauncher {
  private session: Session | null = null;

  constructor(private readonly container: HTMLElement, private readonly hostFor: (game: ReleasedGame, container: HTMLElement) => GameHost, private readonly saves: () => Promise<void>) {}

  get current(): ReleasedGame | null {
    return this.session?.game ?? null;
  }

  /** Shows a screen of a game, launching the game first if it is not the one that is open. */
  open(game: ReleasedGame, screen: string): void {
    if (this.session?.game.id === game.id) {
      this.session.screen = screen;
      this.session.running?.show(screen);
      return;
    }
    this.close();
    const session: Session = { game, screen, running: null };
    this.session = session;
    document.documentElement.classList.add('playing');
    void this.launch(session);
  }

  close(): void {
    const { session } = this;
    this.session = null;
    session?.running?.destroy();
    this.container.replaceChildren();
    document.documentElement.classList.remove('playing');
  }

  private async launch(session: Session): Promise<void> {
    const { game } = session;
    const waiting = document.createElement('div');
    waiting.className = 'waiting';
    waiting.setAttribute('role', 'status');
    waiting.innerHTML = logo('symbol', 'light', { label: false, className: 'building' });
    const message = document.createElement('p');
    message.textContent = t('loading', { game: game.title });
    waiting.append(message);
    const surface = document.createElement('div');
    this.container.replaceChildren(surface, waiting);

    try {
      // A game opened before its records are here would show locked levels. It does not wait forever for them.
      const [entry] = await Promise.all([game.load(), Promise.race([this.saves(), new Promise((resolve) => setTimeout(resolve, LONGEST_WAIT))])]);
      if (this.session !== session) return;
      const running = await entry.launch(this.hostFor(game, surface));
      // The player left while it was starting.
      if (this.session !== session) {
        running.destroy();
        return;
      }
      session.running = running;
      waiting.remove();
      running.show(session.screen);
    } catch (error) {
      if (this.session !== session) return;
      console.error(error);
      waiting.querySelector('.building')?.classList.remove('building');
      message.textContent = t('loadFailed', { game: game.title });
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.textContent = t('tryAgain');
      // Browsers may remember a failed download until the page is loaded again. The address brings the player back here.
      retry.addEventListener('click', () => location.reload());
      waiting.append(retry);
    }
  }
}
