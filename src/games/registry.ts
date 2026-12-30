import oneLine from './one-line';
import sortIt from './sort-it';
import tilt from './tilt';
import type { GameModule, ReleasedGame } from './types';
import unblock from './unblock';

/**
 * Every game on the platform, in the order it appears. The first released game is the featured one.
 * To add a game, write its module and list it here. Nothing else on the platform changes.
 */
export const GAMES: readonly GameModule[] = [oneLine, sortIt, tilt, unblock];

export const isReleased = (game: GameModule): game is ReleasedGame => game.status === 'released';

export const RELEASED: readonly ReleasedGame[] = GAMES.filter(isReleased);
