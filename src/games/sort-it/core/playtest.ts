import { applyMove, isSolved, topOf, usefulMoves, type Move, type Position } from './rules';
import { keyOf, movesLeftAtLeast, solve } from './solver';

/**
 * Simulated players, for putting levels in order and setting par. Used by the level tools and the tests,
 * never by the game. Seeds are fixed, so a level always gets the same figures.
 */
export interface Playtest {
  readonly shortest: number;
  /** Share of hasty players who end in a position that can no longer be solved. 0 to 1. */
  readonly deadEnds: number;
  /** For each careful player, the moves used over the shortest solution. Fewest first. */
  readonly extra: readonly number[];
  /** One figure to compare levels by: length, risk of a dead end, and how easily moves are wasted. */
  readonly difficulty: number;
}

export function playtest(start: Position, players = 200): Playtest {
  const solution = solve(start);
  if (solution.status !== 'solved') throw new Error('This level cannot be solved');
  const shortest = solution.moves.length;
  const crowd = new Crowd();
  const deadEnds = 1 - Array.from({ length: players }, () => crowd.hasty(start)).filter(Boolean).length / players;
  const extra = Array.from({ length: players }, () => crowd.careful(start) - shortest).sort((a, b) => a - b);
  const wasted = extra.reduce((sum, n) => sum + n, 0) / players;
  return { shortest, deadEnds, extra, difficulty: shortest + deadEnds * 10 + wasted };
}

class Crowd {
  private seed = 11;
  private readonly verdicts = new Map<string, boolean>();

  /** Likes to put a ball on its own colour and never takes a move straight back, but does not look ahead. Returns whether they finish. */
  hasty(position: Position): boolean {
    let last: Move | null = null;
    while (!isSolved(position)) {
      if (!this.solvable(position)) return false;
      const all = usefulMoves(position);
      const onward = all.filter(({ from, to }) => !(last && from === last.to && to === last.from));
      const options = onward.length > 0 ? onward : all;
      const onColour = options.filter(({ from, to }) => topOf(position[to]!) === topOf(position[from]!));
      last = this.any(onColour.length > 0 && this.random() < 0.8 ? onColour : options);
      position = applyMove(position, last);
    }
    return true;
  }

  /** Thinks two moves ahead, undoes a dead end, and slips now and then. Returns the moves used. */
  careful(position: Position): number {
    const seen = new Set<string>();
    let moves = 0;
    while (!isSolved(position)) {
      seen.add(keyOf(position));
      const safe = usefulMoves(position).map((move) => applyMove(position, move)).filter((next) => this.solvable(next));
      const fresh = safe.filter((next) => !seen.has(keyOf(next)));
      // Going round in circles: they stop, think it through and finish the shortest way.
      if (fresh.length === 0) return moves + (solve(position) as { moves: readonly Move[] }).moves.length;
      const rated = fresh.map((next) => {
        const after = isSolved(next) ? 0 : Math.min(...usefulMoves(next).map((move) => movesLeftAtLeast(applyMove(next, move))));
        return { next, left: movesLeftAtLeast(next) + after + (this.random() < 0.12 ? this.random() * 3 : 0) };
      });
      const least = Math.min(...rated.map(({ left }) => left));
      position = this.any(rated.filter(({ left }) => left <= least)).next;
      moves++;
    }
    return moves;
  }

  private solvable(position: Position): boolean {
    const key = keyOf(position);
    let verdict = this.verdicts.get(key);
    if (verdict === undefined) this.verdicts.set(key, (verdict = solve(position).status === 'solved'));
    return verdict;
  }

  private random(): number {
    this.seed = (this.seed * 48271) % 2147483647;
    return this.seed / 2147483647;
  }

  private any<T>(list: readonly T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }
}
