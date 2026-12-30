import type { Stars } from '../../../shared/game/LevelProgress';
import type { LevelDefinition } from '../data/types';

export type { Stars };

/** Moves over par that still earn two stars, for a level that does not set its own. */
export const TWO_STARS_WITHIN = 3;

/** Three stars up to par, two a little over it, and one for any finish. */
export function starsFor(moves: number, level: Pick<LevelDefinition, 'par' | 'twoStarsWithin'>): Stars {
  if (moves <= level.par) return 3;
  return moves <= level.par + (level.twoStarsWithin ?? TWO_STARS_WITHIN) ? 2 : 1;
}
