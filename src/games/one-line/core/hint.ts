import type { Board } from './Board';
import { solve } from './solver';
import type { Cell } from './types';

export interface Hint {
  /** How many cells of the current line can stay. Shorter than the line when it has gone wrong. */
  readonly keep: number;
  /** The cells to draw next, in order. */
  readonly next: Cell[];
}

/**
 * Finds the longest part of the current line that can still be finished, then
 * shows the way on from there: up to the next target, but at least `minimum` cells.
 */
export function findHint(board: Board, path: readonly Cell[], minimum = 3): Hint | null {
  for (let keep = path.length; keep >= 1; keep--) {
    const solution = solve(board, path.slice(0, keep));
    if (!solution) continue;
    const rest = solution.path.slice(keep);
    const nextTarget = rest.findIndex((cell) => board.isTarget(cell)) + 1;
    return { keep, next: rest.slice(0, Math.max(minimum, nextTarget)) };
  }
  return null;
}
