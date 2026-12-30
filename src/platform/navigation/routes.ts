import type { GameModule, ReleasedGame } from '../../games/types';

export const PAGES = ['home', 'games', 'daily', 'progress', 'preferences'] as const;
export type PageName = (typeof PAGES)[number];

export type Route =
  | { readonly kind: 'page'; readonly page: PageName }
  | { readonly kind: 'game'; readonly game: ReleasedGame; readonly screen: string }
  /** Not a place. `instead` is where to go. */
  | { readonly kind: 'redirect'; readonly instead: string };

/** Addresses are plain words after the #, such as "one-line-level-7". The empty address is the homepage. */
export function parseAddress(address: string, games: readonly GameModule[]): Route {
  if (address === '') return { kind: 'page', page: 'home' };
  if (address === 'home') return { kind: 'redirect', instead: '' };
  if ((PAGES as readonly string[]).includes(address)) return { kind: 'page', page: address as PageName };

  const game = games
    .filter(({ id }) => address === id || address.startsWith(`${id}-`))
    .sort((a, b) => b.id.length - a.id.length)[0];
  if (!game) return { kind: 'redirect', instead: '' };
  // An announced game has nothing to open. Show where it stands in the library instead.
  if (game.status !== 'released') return { kind: 'redirect', instead: 'games' };
  return { kind: 'game', game, screen: address.slice(game.id.length + 1) };
}

export const gameAddress = (gameId: string, screen = ''): string => (screen ? `${gameId}-${screen}` : gameId);
