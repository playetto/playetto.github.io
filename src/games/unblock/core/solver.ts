import { type Board, isSolved, type Move, OUT, type Position, SIZE } from './rules';

/**
 * The shortest way out, by breadth-first search. A move is one block sliding any distance, exactly as the
 * rules, the counter and the stars have it.
 *
 * A position is stored as one number: the place of every block, as digits to the base 7. Blocks on the
 * same line can never swap, and the order of the blocks is fixed by the layout, so one number means one
 * picture of the board and no picture has two.
 */
const BASE = OUT + 1;

export const keyOf = (position: Position): number => position.reduce((key, at) => key * BASE + at, 0);

export type Solution =
  | { readonly status: 'solved'; readonly moves: readonly Move[]; /** Positions looked at. */ readonly explored: number }
  | { readonly status: 'unsolvable'; readonly explored: number };

export function solve(board: Board, start: Position): Solution {
  if (isSolved(start)) return { status: 'solved', moves: [], explored: 1 };
  const { blocks } = board;
  const count = blocks.length;
  /** Every position reached, one after another, and which one it was reached from. */
  const queue: number[] = [...start];
  const parents: number[] = [-1];
  const seen = new Set<number>([keyOf(start)]);
  const weights = blocks.map((_, i) => BASE ** (count - 1 - i));
  const cells = new Uint8Array(SIZE * SIZE);
  // For each block, the first cell of its line and the step from one cell to the next.
  const origin = blocks.map(({ horizontal, line }) => (horizontal ? line * SIZE : line));
  const step = blocks.map(({ horizontal }) => (horizontal ? 1 : SIZE));

  for (let head = 0; head * count < queue.length; head++) {
    const base = head * count;
    cells.fill(0);
    let key = 0;
    for (let i = 0; i < count; i++) {
      const at = queue[base + i]!;
      key += at * weights[i]!;
      for (let k = 0; k < blocks[i]!.length; k++) cells[origin[i]! + (at + k) * step[i]!] = 1;
    }
    for (let i = 0; i < count; i++) {
      const from = queue[base + i]!;
      const { length } = blocks[i]!;
      for (const direction of [-1, 1]) {
        for (let to = from + direction; ; to += direction) {
          const edge = direction < 0 ? to : to + length - 1;
          if (edge < 0 || edge >= SIZE || cells[origin[i]! + edge * step[i]!] !== 0) break;
          const out = i === 0 && edge === SIZE - 1;
          const next = key + ((out ? OUT : to) - from) * weights[i]!;
          if (seen.has(next)) continue;
          seen.add(next);
          parents.push(head);
          for (let k = 0; k < count; k++) queue.push(k === i ? (out ? OUT : to) : queue[base + k]!);
          if (out) return { status: 'solved', moves: trace(queue, parents, count), explored: parents.length };
        }
      }
    }
  }
  return { status: 'unsolvable', explored: parents.length };
}

/** The moves that led to the last position in the queue. */
function trace(queue: readonly number[], parents: readonly number[], count: number): Move[] {
  const moves: Move[] = [];
  for (let at = parents.length - 1; parents[at]! >= 0; at = parents[at]!) {
    const before = parents[at]!;
    for (let i = 0; i < count; i++) {
      const [from, to] = [queue[before * count + i]!, queue[at * count + i]!];
      if (from !== to) moves.unshift({ block: i, from, to });
    }
  }
  return moves;
}
