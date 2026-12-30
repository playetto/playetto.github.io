import { sameCell, type Board } from './Board';
import type { Cell, MoveError, PathError } from './types';

/** Targets the path has not reached yet. */
export function missingTargets(board: Board, path: readonly Cell[]): Cell[] {
  const visited = new Set(path.map((cell) => board.key(cell)));
  return board.targets.filter((target) => !visited.has(board.key(target)));
}

/** Rules 2 and 3: one cell at a time, horizontally or vertically. */
function stepShapeError(from: Cell, to: Cell): 'diagonal' | 'not-adjacent' | null {
  const rows = Math.abs(from.row - to.row);
  const cols = Math.abs(from.col - to.col);
  if (rows + cols === 1) return null;
  return rows === 1 && cols === 1 ? 'diagonal' : 'not-adjacent';
}

/** Can the line be extended to `to`? Returns the broken rule, or null when the move is legal. */
export function checkMove(board: Board, path: readonly Cell[], to: Cell): MoveError | null {
  const head = path[path.length - 1];
  if (!head) return 'not-adjacent';
  if (board.isEnd(head)) return 'already-complete';
  if (!board.contains(to)) return 'out-of-bounds';
  if (path.some((cell) => sameCell(cell, to))) return 'revisited';
  const shape = stepShapeError(head, to);
  if (shape) return shape;
  if (board.isObstacle(to)) return 'obstacle';
  if (board.isEnd(to) && missingTargets(board, path).length > 0) return 'end-locked';
  return null;
}

/** True when the line is unfinished and has no legal next cell. */
export function isStuck(board: Board, path: readonly Cell[]): boolean {
  const head = path[path.length - 1];
  if (!head || board.isEnd(head)) return false;
  return board.neighbours(head).every((cell) => checkMove(board, path, cell) !== null);
}

/**
 * Checks a finished path against every rule, independently of how it was drawn.
 * This is the only place that decides whether a level is solved.
 */
export function validatePath(board: Board, path: readonly Cell[]): { valid: boolean; errors: PathError[] } {
  if (path.length === 0) return { valid: false, errors: [{ code: 'empty' }] };

  const errors: PathError[] = [];
  const seen = new Set<number>();

  if (!sameCell(path[0]!, board.start)) errors.push({ code: 'wrong-start', index: 0 });

  path.forEach((cell, index) => {
    if (!board.contains(cell)) {
      errors.push({ code: 'out-of-bounds', index });
      return;
    }
    if (index > 0) {
      const shape = stepShapeError(path[index - 1]!, cell);
      if (shape) errors.push({ code: shape, index });
    }
    if (board.isObstacle(cell)) errors.push({ code: 'obstacle', index });
    if (seen.has(board.key(cell))) errors.push({ code: 'revisited', index });
    seen.add(board.key(cell));
    if (board.isEnd(cell) && index < path.length - 1) errors.push({ code: 'passed-end', index });
  });

  if (board.targets.some((target) => !seen.has(board.key(target)))) errors.push({ code: 'missing-targets' });
  if (!sameCell(path[path.length - 1]!, board.end)) errors.push({ code: 'wrong-end', index: path.length - 1 });

  return { valid: errors.length === 0, errors };
}
