import { read } from './notation';
import { applyMove, type Board, type Move, type Position, startOf } from './rules';
import { keyOf, solve } from './solver';

/**
 * The next move on a shortest way out, or null if there is none left to make. From any position on the
 * level's own solution it is that solution's next move. From anywhere else the solver finds a new way.
 */
export function hintFor(board: Board, solution: string, position: Position): Move | null {
  const here = keyOf(position);
  let at = startOf(board);
  for (const move of read(board, solution)) {
    if (keyOf(at) === here) return move;
    at = applyMove(at, move);
  }
  const found = solve(board, position);
  return found.status === 'solved' ? (found.moves[0] ?? null) : null;
}
