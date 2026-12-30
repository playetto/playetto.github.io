import { restOf } from '../physics/simulate';
import { play, wins } from '../physics/search';
import type { Rest, Scene, Tilt } from '../physics/types';

export type Hint = { readonly kind: 'tilt'; readonly tilt: Tilt } | { readonly kind: 'back'; readonly steps: number };

/** What is left of the known solution from here, if it still leads to the end. */
function remaining(scene: Scene, solution: readonly Tilt[], rest: Rest): readonly Tilt[] | null {
  for (let done = solution.length - 1; done >= 0; done--) {
    const ahead = solution.slice(done);
    // Leaves out platforms that already stand as they should.
    const needed = ahead.filter((tilt, i) => i === ahead.length - 1 || tilt.to !== rest.platforms[tilt.platform] || ahead.slice(0, i).some((earlier) => earlier.platform === tilt.platform));
    for (const way of [needed, ahead]) if (way[0]!.to !== rest.platforms[way[0]!.platform] && wins(scene, way, rest)) return way;
  }
  return null;
}

/** The next tilt, or how many tilts to undo to get back to a board the solution works from. */
export function hintFor(scene: Scene, solution: readonly Tilt[], history: readonly Tilt[]): Hint {
  const boards = [restOf(scene), ...play(scene, history).map((run) => run.rest)];
  for (let steps = 0; steps < boards.length; steps++) {
    const way = remaining(scene, solution, boards[boards.length - 1 - steps]!);
    if (way) return steps === 0 ? { kind: 'tilt', tilt: way[0]! } : { kind: 'back', steps };
  }
  return { kind: 'back', steps: history.length };
}
