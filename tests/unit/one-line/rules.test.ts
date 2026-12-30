import { describe, expect, it } from 'vitest';
import { Board, LevelFormatError } from '../../../src/games/one-line/core/Board';
import { PathManager } from '../../../src/games/one-line/core/PathManager';
import { checkMove, isStuck, validatePath } from '../../../src/games/one-line/core/PathValidator';
import type { Cell } from '../../../src/games/one-line/core/types';

const at = (row: number, col: number): Cell => ({ row, col });
const cells = (...pairs: [number, number][]): Cell[] => pairs.map(([row, col]) => at(row, col));

/** S . o
 *  # . .
 *  E o . */
const board = new Board(['S . o', '# . .', 'E o .']);
const SOLUTION = cells([0, 0], [0, 1], [0, 2], [1, 2], [2, 2], [2, 1], [2, 0]);

const codes = (path: Cell[]): string[] => validatePath(board, path).errors.map((error) => error.code);

describe('validatePath', () => {
  it('accepts a valid path', () => {
    expect(validatePath(board, SOLUTION)).toEqual({ valid: true, errors: [] });
  });

  it('rejects an empty path', () => {
    expect(codes([])).toEqual(['empty']);
  });

  it('rejects a path that does not begin at START', () => {
    expect(codes(SOLUTION.slice(1))).toContain('wrong-start');
  });

  it('rejects a jump between cells that do not touch', () => {
    expect(codes(cells([0, 0], [0, 2]))).toContain('not-adjacent');
  });

  it('rejects diagonal movement', () => {
    expect(codes(cells([0, 0], [1, 1], [2, 0]))).toContain('diagonal');
  });

  it('rejects revisited cells', () => {
    expect(codes(cells([0, 0], [0, 1], [0, 2], [0, 1], [1, 1], [2, 1], [2, 0]))).toContain('revisited');
  });

  it('rejects a path through an obstacle', () => {
    expect(codes(cells([0, 0], [1, 0], [2, 0]))).toContain('obstacle');
  });

  it('rejects cells outside the board', () => {
    expect(codes(cells([0, 0], [-1, 0]))).toContain('out-of-bounds');
  });

  it('rejects a path that misses a target', () => {
    const skipsTopRight = cells([0, 0], [0, 1], [1, 1], [2, 1], [2, 0]);
    expect(codes(skipsTopRight)).toEqual(['missing-targets']);
  });

  it('rejects a path that stops on the wrong cell', () => {
    expect(codes(SOLUTION.slice(0, -1))).toEqual(['wrong-end']);
  });

  it('rejects a path that runs through END and carries on', () => {
    const open = new Board(['S E o']);
    expect(validatePath(open, cells([0, 0], [0, 1], [0, 2])).errors.map((e) => e.code)).toContain('passed-end');
  });
});

describe('checkMove', () => {
  const start = [board.start];

  it.each([
    ['right', at(0, 1), null],
    ['diagonal', at(1, 1), 'diagonal'],
    ['two cells away', at(0, 2), 'not-adjacent'],
    ['obstacle', at(1, 0), 'obstacle'],
    ['off the top', at(-1, 0), 'out-of-bounds'],
    ['off the side', at(0, -1), 'out-of-bounds'],
  ] as const)('from START, %s', (_, to, expected) => {
    expect(checkMove(board, start, to)).toBe(expected);
  });

  it('refuses a cell already on the line', () => {
    expect(checkMove(board, cells([0, 0], [0, 1], [1, 1]), at(0, 1))).toBe('revisited');
  });

  it('keeps END closed while targets are missing', () => {
    expect(checkMove(board, cells([0, 0], [0, 1], [1, 1], [2, 1]), at(2, 0))).toBe('end-locked');
  });

  it('opens END once every target is on the line', () => {
    expect(checkMove(board, SOLUTION.slice(0, -1), at(2, 0))).toBeNull();
  });

  it('allows nothing after the level is complete', () => {
    expect(checkMove(board, SOLUTION, at(2, 1))).toBe('already-complete');
  });
});

describe('PathManager', () => {
  const draw = (manager: PathManager, path: readonly Cell[]) => path.map((cell) => manager.step(cell));

  it('completes the level only on the last move', () => {
    const manager = new PathManager(board);
    const results = draw(manager, SOLUTION.slice(1));
    expect(results.map((r) => r.kind === 'advanced' && r.completed)).toEqual([false, false, false, false, false, true]);
    expect(manager.status).toBe('complete');
    expect(manager.moves).toBe(6);
  });

  it('reports each target as it is reached', () => {
    const manager = new PathManager(board);
    const hits = draw(manager, SOLUTION.slice(1)).map((r) => r.kind === 'advanced' && r.hitTarget);
    expect(hits).toEqual([false, true, false, false, true, false]);
    expect(manager.missing).toEqual([]);
  });

  it('leaves the line untouched when a move is refused', () => {
    const manager = new PathManager(board);
    for (const cell of [at(1, 1), at(1, 0), at(-1, 0), at(2, 2)]) {
      expect(manager.step(cell).kind).toBe('rejected');
    }
    expect(manager.cells).toEqual([board.start]);
  });

  it('does not complete at END when a target is missing', () => {
    const manager = new PathManager(board);
    draw(manager, cells([0, 1], [1, 1], [2, 1]));
    expect(manager.step(at(2, 0))).toEqual({ kind: 'rejected', cell: at(2, 0), reason: 'end-locked' });
    expect(manager.status).not.toBe('complete');
  });

  it('retracts when the finger slides back to the previous cell', () => {
    const manager = new PathManager(board);
    draw(manager, cells([0, 1], [0, 2]));
    expect(manager.step(at(0, 1)).kind).toBe('retracted');
    expect(manager.moves).toBe(1);
    expect(manager.missing).toHaveLength(2);
  });

  it('undoes one move at a time and stops at START', () => {
    const manager = new PathManager(board);
    draw(manager, cells([0, 1], [0, 2]));
    expect([manager.undo(), manager.undo(), manager.undo()]).toEqual([true, true, false]);
    expect(manager.cells).toEqual([board.start]);
  });

  it('restarts from START', () => {
    const manager = new PathManager(board);
    draw(manager, SOLUTION.slice(1));
    manager.restart();
    expect(manager.cells).toEqual([board.start]);
    expect(manager.status).toBe('drawing');
  });

  it('rewinds to a cell already on the line', () => {
    const manager = new PathManager(board);
    draw(manager, SOLUTION.slice(1, 5));
    expect(manager.rewindTo(at(0, 1))).toBe(3);
    expect(manager.head).toEqual(at(0, 1));
    expect(manager.rewindTo(at(2, 1))).toBe(0);
  });

  it('recognises a dead end', () => {
    const closed = new PathManager(new Board(['. . o', 'S . .', 'o . E']));
    draw(closed, cells([1, 1], [0, 1], [0, 0]));
    expect(closed.status).toBe('stuck');
    expect(isStuck(closed.board, closed.cells)).toBe(true);
  });
});

describe('level format', () => {
  it.each([
    ['no start', ['. E']],
    ['two ends', ['S E E']],
    ['uneven rows', ['S .', 'E']],
    ['unknown symbol', ['S x E']],
    ['empty map', []],
  ])('refuses a map with %s', (_, map) => {
    expect(() => new Board(map)).toThrow(LevelFormatError);
  });
});
