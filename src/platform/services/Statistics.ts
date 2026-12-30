import { BRAND_NAME } from '../../brand/tokens';
import type { ReleasedGame } from '../../games/types';

/** Where the game is published. Copies elsewhere, on a computer or inside Claude, count nothing. */
const SITE = 'playetto.github.io';
const COUNTER = 'https://playetto.goatcounter.com/count';

/** What is counted: its name in the figures, a label that reads the same in every language, and whether it is an event or a page. */
export type Count = (path: string, title: string, event: boolean) => void;

/**
 * Tells GoatCounter that something was opened or won, and nothing else: not by whom, not how, no record, no screen size.
 * It is a plain request, so no code from outside runs here. No cookie goes with it. If it fails, nobody is troubled.
 */
const send: Count = (path, title, event) => {
  const query = new URLSearchParams({ p: path, t: title, ...(event && { e: 'true' }), rnd: String(Date.now()) });
  fetch(`${COUNTER}?${query}`, { mode: 'no-cors', credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true }).catch(() => undefined);
};

/** Null where nothing is counted. */
export const counterFor = (host: string): Count | null => (host === SITE ? send : null);

/** How often PLAYETTO and its games are opened, and which levels are won. */
export class Statistics {
  constructor(private readonly count: Count | null) {}

  /** Players are told only where it is true. */
  get counting(): boolean {
    return this.count !== null;
  }

  opened(): void {
    this.count?.('/', BRAND_NAME, false);
  }

  game({ title }: ReleasedGame): void {
    this.count?.(`/${title.toLowerCase()}`, title, false);
  }

  /** A level, or a puzzle of the day. */
  won({ title, levelIds }: ReleasedGame, recordId: string): void {
    const level = levelIds.indexOf(recordId) + 1;
    const [path, label] = level > 0 ? [`level-${String(level).padStart(2, '0')}`, String(level)] : ['daily', 'Daily'];
    this.count?.(`${title.toLowerCase()}-${path}`, `${title} ${label} ✓`, true);
  }
}
