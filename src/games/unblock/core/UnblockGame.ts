import { applyMove, type Board, checkMove, isSolved, type Move, type Position, startOf } from './rules';

/** One level being played. Every change goes through here, so the position is always one the rules allow. */
export class UnblockGame {
  private readonly past: { readonly position: Position; readonly move: Move }[] = [];
  private now: Position;

  constructor(readonly board: Board) {
    this.now = startOf(board);
  }

  get position(): Position {
    return this.now;
  }

  /** Moves made so far. Undoing one takes it off again. */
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

  /** Slides a block to another place. Returns the move, or null if the rules do not allow it or nothing would change. */
  move(block: number, to: number): Move | null {
    if (this.solved || checkMove(this.board, this.now, { block, to })) return null;
    const move = { block, from: this.now[block]!, to };
    this.past.push({ position: this.now, move });
    this.now = applyMove(this.now, move);
    return move;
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
    this.now = startOf(this.board);
  }
}
