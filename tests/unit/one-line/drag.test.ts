import { describe, expect, it } from 'vitest';
import { Board } from '../../../src/games/one-line/core/Board';
import { DragTracer, type BoardPoint } from '../../../src/games/one-line/core/DragTracer';
import { PathManager } from '../../../src/games/one-line/core/PathManager';

const mid = (row: number, col: number, dx = 0, dy = 0): BoardPoint => ({ x: col + 0.5 + dx, y: row + 0.5 + dy });

function setup(map: string[]) {
  const board = new Board(map);
  const path = new PathManager(board);
  const tracer = new DragTracer(board, path);
  tracer.begin(mid(board.start.row, board.start.col));
  const trail = (): string => path.cells.map((c) => `${c.row}${c.col}`).join(' ');
  return { path, tracer, trail };
}

const OPEN = ['S . . . .', '. . . . .', '. . . . .', '. . . . .', '. . . o E'];

describe('DragTracer', () => {
  it('fills in every cell on a fast swipe reported as a single jump', () => {
    const { tracer, trail } = setup(OPEN);
    tracer.move(mid(0, 4));
    expect(trail()).toBe('00 01 02 03 04');
  });

  it('never makes a diagonal step: a clipped corner goes through one legal cell', () => {
    const { tracer, path } = setup(OPEN);
    tracer.move(mid(1, 1));
    expect(path.moves).toBe(2);
    expect(path.head).toEqual({ row: 1, col: 1 });
  });

  it('routes a clipped corner around an obstacle', () => {
    const { tracer, trail } = setup(['S # .', '. . .', 'o . E']);
    tracer.move(mid(1, 1));
    expect(trail()).toBe('00 10 11');
  });

  it('refuses a diagonal with no legal way around, once', () => {
    const { tracer, path } = setup(['S # .', '# . .', 'o . E']);
    const results = [...tracer.move(mid(1, 1)), ...tracer.move(mid(1, 1, 0.1, 0.1))];
    expect(results).toEqual([{ kind: 'rejected', cell: { row: 1, col: 1 }, reason: 'diagonal' }]);
    expect(path.moves).toBe(0);
  });

  it('reports an obstacle once while the finger rests on it, and again after it leaves', () => {
    const { tracer } = setup(['S # .', '. . .', 'o . E']);
    expect(tracer.move(mid(0, 1)).map((r) => r.kind)).toEqual(['rejected']);
    expect(tracer.move(mid(0, 1, 0.1))).toEqual([]);
    tracer.move(mid(0, 0));
    expect(tracer.move(mid(0, 1)).map((r) => r.kind)).toEqual(['rejected']);
  });

  it('retracts when the finger goes back the way it came', () => {
    const { tracer, trail } = setup(OPEN);
    tracer.move(mid(0, 3));
    tracer.move(mid(0, 1));
    expect(trail()).toBe('00 01');
  });

  it('ignores jitter near a cell border', () => {
    const { tracer, path } = setup(OPEN);
    for (const dx of [0.49, 0.51, 0.48, 0.53, 0.5]) tracer.move(mid(0, 0, dx));
    expect(path.moves).toBe(0);
  });

  it('holds the line still while the finger is off the board', () => {
    const { tracer, trail } = setup(OPEN);
    tracer.move(mid(0, 1));
    tracer.move(mid(-2, 1));
    tracer.move(mid(-2, 4));
    expect(trail()).toBe('00 01');
  });

  it('does not jump to a cell that is not beside the line', () => {
    const { tracer, trail } = setup(['S # . . .', '. # . . .', '. # . . .', '. # . . .', '. . o . E']);
    tracer.move(mid(0, 3));
    expect(trail()).toBe('00');
  });

  it('stops at END and ignores the rest of the swipe', () => {
    const { tracer, path } = setup(['S o E', '. . .', '. . .']);
    const results = tracer.move({ x: 2.5, y: 0.5 });
    expect(results.at(-1)).toMatchObject({ kind: 'advanced', completed: true });
    expect(tracer.move(mid(2, 2))).toEqual([]);
    expect(path.status).toBe('complete');
  });

  it('does nothing without a finger down', () => {
    const { tracer, path } = setup(OPEN);
    tracer.end();
    tracer.move(mid(0, 4));
    expect(path.moves).toBe(0);
  });
});
