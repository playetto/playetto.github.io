import { applyMove, type Board, checkMove, isSolved, type Move, OUT, type Position, startOf } from './rules';

/**
 * Solutions are written down as words: "A+2" slides block A two cells right or down, "B-1" one cell left
 * or up, and "X>" takes the target out.
 */
export const write = (board: Board, moves: readonly Move[]): string => moves.map(({ block, from, to }) => `${board.blocks[block]!.id}${to === OUT ? '>' : `${to > from ? '+' : '-'}${Math.abs(to - from)}`}`).join(' ');

/** Reads a solution and plays it from the start. Throws at the first move that the rules do not allow. */
export function read(board: Board, solution: string): readonly Move[] {
  let position: Position = startOf(board);
  return solution.split(' ').map((word) => {
    const [, id, step] = /^([A-Z])(>|[+-]\d)$/.exec(word) ?? [];
    const block = board.blocks.findIndex((candidate) => candidate.id === id);
    const from = position[block]!;
    const move = { block, from, to: step === '>' ? OUT : from + Number(step) };
    const problem = isSolved(position) ? 'the level is over' : checkMove(board, position, move);
    if (problem) throw new Error(`"${word}": ${problem}`);
    position = applyMove(position, move);
    return move;
  });
}
