import { applyMove, checkMove, isComplete, isSolved, usefulMoves, type Move, type MoveError, type Position } from './rules';

export type MoveResult =
  | { readonly ok: true; readonly move: Move; readonly completedTube: boolean; readonly solved: boolean }
  | { readonly ok: false; readonly move: Move; readonly reason: MoveError };

/** One level being played. Every change goes through here, so the position is always reachable by the rules. */
export class SortGame {
  private readonly past: { readonly position: Position; readonly move: Move }[] = [];
  private now: Position;

  constructor(readonly start: Position) {
    this.now = start;
  }

  get position(): Position {
    return this.now;
  }

  /** Balls moved so far. Undoing a move takes it off again. */
  get moves(): number {
    return this.past.length;
  }

  /** The moves that led here, oldest first. */
  get history(): readonly Move[] {
    return this.past.map(({ move }) => move);
  }

  get solved(): boolean {
    return isSolved(this.now);
  }

  /** Nothing left to do that would change anything. */
  get stuck(): boolean {
    return !this.solved && usefulMoves(this.now).length === 0;
  }

  move(from: number, to: number): MoveResult {
    const move = { from, to };
    const reason = this.solved ? 'no-tube' : checkMove(this.now, move);
    if (reason) return { ok: false, move, reason };
    this.past.push({ position: this.now, move });
    this.now = applyMove(this.now, move);
    return { ok: true, move, completedTube: isComplete(this.now[to]!), solved: this.solved };
  }

  /** Back to exactly the position before the last move. Returns that move, or null at the start. */
  undo(): Move | null {
    const last = this.past.pop();
    if (!last) return null;
    this.now = last.position;
    return last.move;
  }

  restart(): void {
    this.past.length = 0;
    this.now = this.start;
  }
}
