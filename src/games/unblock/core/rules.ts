/**
 * The rules of NUDGETTO, with no screen attached.
 *
 * A board has 6 x 6 cells. Every block lies along one line, a row or a column, and slides along it. So a
 * position is one number per block: how far along its line its first cell is. The target block leaves
 * through the exit, at the right end of its row.
 */
export const SIZE = 6;
/** The letter of the target block in a layout. */
export const TARGET = 'X';
const EMPTY = '.';

export interface Block {
  readonly id: string;
  readonly horizontal: boolean;
  /** The row of a horizontal block, the column of a vertical one. */
  readonly line: number;
  readonly length: number;
  /** Where its first cell is at the start. */
  readonly at: number;
}

/** What is fixed about a level: its blocks, the target first. The others go by where they start, so equal layouts give equal boards. */
export interface Board {
  readonly blocks: readonly Block[];
}

/** One number per block of the board, in the same order. */
export type Position = readonly number[];

/** Slides one block to another place on its line, over any number of cells. That is one move. */
export interface Move {
  readonly block: number;
  readonly from: number;
  readonly to: number;
}

/** Where the target block is once it has left: every one of its cells is outside. */
export const OUT = SIZE;

export const targetOf = ({ blocks }: Board): Block => blocks[0]!;

/** Everything wrong with a layout, in words. An empty list means it is a proper board. */
export function problemsOf(layout: readonly string[]): string[] {
  const problems: string[] = [];
  if (layout.length !== SIZE || layout.some((row) => row.length !== SIZE)) return [`the board is not ${SIZE} x ${SIZE}`];
  const cells = new Map<string, [row: number, column: number][]>();
  layout.forEach((row, r) => [...row].forEach((letter, c) => letter !== EMPTY && cells.set(letter, [...(cells.get(letter) ?? []), [r, c]])));
  for (const [letter, at] of cells) {
    const [[row, column]] = at as [[number, number]];
    const across = at.every(([r, c], i) => r === row && c === column + i);
    const down = at.every(([r, c], i) => c === column && r === row + i);
    if (at.length < 2 || at.length > 3) problems.push(`${letter} covers ${at.length} cells instead of 2 or 3`);
    else if (!across && !down) problems.push(`${letter} is not one straight block`);
  }
  const target = cells.get(TARGET);
  if (!target) return [...problems, 'there is no target block'];
  if (target.length !== 2 || target[0]![0] !== target[1]![0]) return [...problems, 'the target block does not lie in a row, two cells long'];
  const [row, end] = target[1]!;
  // A block lying in the target's row, beyond it, can never get out of the way.
  for (const [letter, at] of cells) if (letter !== TARGET && at.every(([r, c]) => r === row && c > end)) problems.push(`${letter} bars the exit for good`);
  return problems;
}

/** Reads a layout: six rows of six cells, a letter for each block and dots for empty cells. Throws if it is not a proper board. */
export function boardOf(layout: readonly string[]): Board {
  const problems = problemsOf(layout);
  if (problems.length > 0) throw new Error(`Not a proper board: ${problems.join('; ')}`);
  const blocks = new Map<string, Block>();
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      const id = layout[row]![column]!;
      if (id === EMPTY) continue;
      const known = blocks.get(id);
      if (known) blocks.set(id, { ...known, horizontal: known.line === row && known.horizontal, length: known.length + 1, ...(known.length === 1 && row !== known.line ? { horizontal: false, line: column, at: known.line } : {}) });
      else blocks.set(id, { id, horizontal: true, line: row, length: 1, at: column });
    }
  }
  const all = [...blocks.values()];
  return { blocks: [all.find(({ id }) => id === TARGET)!, ...all.filter(({ id }) => id !== TARGET)] };
}

export const startOf = ({ blocks }: Board): Position => blocks.map(({ at }) => at);

/** Which cells are taken, row by row: the number of the block, or -1. Cells of the target that are outside do not count. */
export function occupancy({ blocks }: Board, position: Position): Int8Array {
  const cells = new Int8Array(SIZE * SIZE).fill(-1);
  blocks.forEach(({ horizontal, line, length }, i) => {
    for (let k = 0; k < length; k++) {
      const along = position[i]! + k;
      if (along < SIZE) cells[horizontal ? line * SIZE + along : along * SIZE + line] = i;
    }
  });
  return cells;
}

/** How far a block can slide either way before it meets another block or the edge. The target may slide out. */
export function reachOf(board: Board, position: Position, block: number, cells = occupancy(board, position)): { readonly min: number; readonly max: number } {
  const { horizontal, line, length } = board.blocks[block]!;
  const free = (along: number): boolean => cells[horizontal ? line * SIZE + along : along * SIZE + line] === -1;
  let min = position[block]!;
  let max = min;
  while (min > 0 && free(min - 1)) min--;
  while (max + length < SIZE && free(max + length)) max++;
  return { min, max: block === 0 && max + length === SIZE ? OUT : max };
}

/** The target has reached the exit: nothing can stop it any more, so it leaves. */
export const isSolved = (position: Position): boolean => position[0]! >= OUT;

/**
 * Where a block comes to rest when it is let go near a place: on a whole cell, within reach. The target
 * does not stop in the doorway. Once it touches the exit it slides out, in the same move.
 */
export function settle(block: number, along: number, { min, max }: { readonly min: number; readonly max: number }): number {
  const to = Math.min(max, Math.max(min, Math.round(along)));
  return block === 0 && to >= SIZE - 2 ? OUT : to;
}

/** Why a move is not allowed, or null if it is. */
export function checkMove(board: Board, position: Position, { block, to }: Pick<Move, 'block' | 'to'>): 'no-block' | 'same-place' | 'blocked' | null {
  if (!Number.isInteger(block) || !board.blocks[block] || !Number.isInteger(to)) return 'no-block';
  if (to === position[block]) return 'same-place';
  const { min, max } = reachOf(board, position, block);
  return to < min || to > max || settle(block, to, { min, max }) !== to ? 'blocked' : null;
}

export const applyMove = (position: Position, { block, to }: Pick<Move, 'block' | 'to'>): Position => position.map((at, i) => (i === block ? to : at));

/** Every move there is. */
export function movesFrom(board: Board, position: Position): Move[] {
  const cells = occupancy(board, position);
  return position.flatMap((from, block) => {
    const reach = reachOf(board, position, block, cells);
    const places = new Set(Array.from({ length: reach.max - reach.min + 1 }, (_, i) => settle(block, reach.min + i, reach)));
    places.delete(from);
    return [...places].map((to) => ({ block, from, to }));
  });
}

/** The position as a layout again, for reports and tests. */
export function draw(board: Board, position: Position): string[] {
  const cells = occupancy(board, position);
  return Array.from({ length: SIZE }, (_, row) => Array.from(cells.subarray(row * SIZE, (row + 1) * SIZE), (i) => (i < 0 ? EMPTY : board.blocks[i]!.id)).join(''));
}
