import type { Stars } from '../../../shared/game/LevelProgress';
import { parOf, type LevelDefinition } from '../data/levels';

/** Tilts over par that still earn two stars, for a level that does not set its own. */
export const TWO_STARS_WITHIN = 2;

/** Three stars for the fewest tilts there are, two a little over, one for any finish. */
export function starsFor(tilts: number, level: LevelDefinition): Stars {
  const par = parOf(level);
  if (tilts <= par) return 3;
  return tilts <= par + (level.twoStarsWithin ?? TWO_STARS_WITHIN) ? 2 : 1;
}
