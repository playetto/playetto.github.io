import type { Stars } from '../../../shared/game/LevelProgress';
import { type LevelDefinition, minimumOf } from '../data/levels';

/** Moves over the minimum that still earn two stars, for a level that does not set its own. */
export const TWO_STARS_WITHIN = 3;

/** Three stars for the fewest moves there are, two for a little more, and one for any finish. */
export function starsFor(moves: number, level: Pick<LevelDefinition, 'solution' | 'twoStarsWithin'>): Stars {
  const over = moves - minimumOf(level);
  if (over <= 0) return 3;
  return over <= (level.twoStarsWithin ?? TWO_STARS_WITHIN) ? 2 : 1;
}
