import { sameCell, type Board } from './Board';
import { checkMove } from './PathValidator';
import type { PathManager, StepResult } from './PathManager';
import type { Cell } from './types';

/** A point in cell units: (0, 0) is the board's top-left corner, (0.5, 0.5) the middle of the first cell. */
export interface BoardPoint {
  readonly x: number;
  readonly y: number;
}

/** Half-width of the square around a cell's middle that counts as "in" the cell. Keeps borders forgiving. */
const REACH = 0.42;
/** Longest gap between samples along the finger's track, so fast swipes never skip a cell. */
const SAMPLE = 0.12;

/**
 * Turns a finger's track into steps on the board. Knows nothing about pixels or
 * events, so the same code runs under touch, mouse and the unit tests.
 */
export class DragTracer {
  private last: BoardPoint | null = null;
  private refused: number | null = null;

  constructor(private readonly board: Board, private readonly path: PathManager) {}

  get active(): boolean {
    return this.last !== null;
  }

  begin(point: BoardPoint): void {
    this.last = point;
    this.refused = null;
  }

  end(): void {
    this.last = null;
    this.refused = null;
  }

  move(point: BoardPoint): StepResult[] {
    const from = this.last;
    if (!from) return [];
    this.last = point;

    const results: StepResult[] = [];
    const distance = Math.hypot(point.x - from.x, point.y - from.y);
    const samples = Math.max(1, Math.ceil(distance / SAMPLE));
    for (let i = 1; i <= samples; i++) {
      const t = i / samples;
      const sample = { x: from.x + (point.x - from.x) * t, y: from.y + (point.y - from.y) * t };
      for (const result of this.visit(sample)) {
        results.push(result);
        if (result.kind === 'advanced' && result.completed) {
          this.end();
          return results;
        }
      }
    }
    return results;
  }

  private visit(point: BoardPoint): StepResult[] {
    const cell: Cell = { row: Math.floor(point.y), col: Math.floor(point.x) };
    const inside =
      Math.abs(point.x - cell.col - 0.5) <= REACH && Math.abs(point.y - cell.row - 0.5) <= REACH;
    if (!inside || !this.board.contains(cell)) return [];

    const key = this.board.key(cell);
    if (key === this.refused) return [];
    this.refused = null;

    const { head } = this.path;
    const rows = Math.abs(cell.row - head.row);
    const cols = Math.abs(cell.col - head.col);
    if (rows + cols === 0) return [];

    if (rows === 1 && cols === 1) return this.cutCorner(cell, point);
    // The finger strayed after a refused move. Wait for it to come back beside the line.
    if (rows + cols > 1) return [];

    const result = this.path.step(cell);
    if (result.kind === 'rejected') this.refused = key;
    return [result];
  }

  /**
   * A finger rounding a corner often clips straight to the diagonal cell. A diagonal
   * step is never made: the line goes through whichever corner cell is legal, preferring
   * the one nearer the finger's track. If neither works, nothing moves. Clipping the
   * corner on the way back lifts both cells.
   */
  private cutCorner(cell: Cell, point: BoardPoint): StepResult[] {
    const { head, cells } = this.path;
    const beforeLast = cells[cells.length - 3];
    if (beforeLast && sameCell(beforeLast, cell)) {
      return [this.path.step(cells[cells.length - 2]!), this.path.step(cell)];
    }

    const corners: Cell[] = [
      { row: head.row, col: cell.col },
      { row: cell.row, col: head.col },
    ];
    const gap = (corner: Cell): number =>
      Math.hypot(point.x - corner.col - 0.5, point.y - corner.row - 0.5);
    corners.sort((a, b) => gap(a) - gap(b));

    for (const corner of corners) {
      if (checkMove(this.board, this.path.cells, corner) !== null) continue;
      if (checkMove(this.board, [...this.path.cells, corner], cell) !== null) continue;
      return [this.path.step(corner), this.path.step(cell)];
    }
    this.refused = this.board.key(cell);
    // Resting a finger near the finished part of the line is not an attempt to move there.
    return this.path.indexOf(cell) >= 0 ? [] : [{ kind: 'rejected', cell, reason: 'diagonal' }];
  }
}
