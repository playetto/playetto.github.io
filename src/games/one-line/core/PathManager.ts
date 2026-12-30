import { sameCell, type Board } from './Board';
import { checkMove, isStuck, missingTargets, validatePath } from './PathValidator';
import type { Cell, MoveError } from './types';

export type StepResult =
  | { readonly kind: 'advanced'; readonly cell: Cell; readonly hitTarget: boolean; readonly completed: boolean }
  | { readonly kind: 'retracted'; readonly cell: Cell }
  | { readonly kind: 'rejected'; readonly cell: Cell; readonly reason: MoveError }
  | { readonly kind: 'none' };

export type PathStatus = 'drawing' | 'stuck' | 'complete';

/** Owns the line being drawn. Every change goes through here, so the line on screen is always legal. */
export class PathManager {
  private path: Cell[];

  constructor(readonly board: Board) {
    this.path = [board.start];
  }

  get cells(): readonly Cell[] {
    return this.path;
  }

  get head(): Cell {
    return this.path[this.path.length - 1]!;
  }

  /** One move is one cell entered. Undoing a cell gives its move back. */
  get moves(): number {
    return this.path.length - 1;
  }

  get missing(): Cell[] {
    return missingTargets(this.board, this.path);
  }

  get status(): PathStatus {
    if (validatePath(this.board, this.path).valid) return 'complete';
    return isStuck(this.board, this.path) ? 'stuck' : 'drawing';
  }

  indexOf(cell: Cell): number {
    return this.path.findIndex((visited) => sameCell(visited, cell));
  }

  /**
   * Moves the head to `cell`. Sliding back onto the previous cell lifts the last
   * segment instead of revisiting it, which is how a dragging finger corrects itself.
   */
  step(cell: Cell): StepResult {
    if (sameCell(cell, this.head)) return { kind: 'none' };

    const previous = this.path[this.path.length - 2];
    if (previous && sameCell(previous, cell) && this.status !== 'complete') {
      this.path.pop();
      return { kind: 'retracted', cell: this.head };
    }

    const reason = checkMove(this.board, this.path, cell);
    if (reason) return { kind: 'rejected', cell, reason };

    this.path.push(cell);
    return {
      kind: 'advanced',
      cell,
      hitTarget: this.board.isTarget(cell),
      completed: validatePath(this.board, this.path).valid,
    };
  }

  /** Takes back the last move. Returns false when there is nothing to undo. */
  undo(): boolean {
    if (this.moves === 0) return false;
    this.path.pop();
    return true;
  }

  /** Cuts the line back so `cell` is its head. Returns how many moves were removed. */
  rewindTo(cell: Cell): number {
    const index = this.indexOf(cell);
    if (index < 0) return 0;
    return this.truncate(index + 1);
  }

  /** Keeps the first `length` cells, never fewer than the start cell. */
  truncate(length: number): number {
    const kept = Math.max(1, Math.min(length, this.path.length));
    const removed = this.path.length - kept;
    this.path.length = kept;
    return removed;
  }

  restart(): void {
    this.path = [this.board.start];
  }
}
