import { describe, expect, it } from 'vitest';
import { read, write } from '../../../src/games/unblock/core/notation';
import { applyMove, boardOf, checkMove, draw, isSolved, movesFrom, occupancy, OUT, problemsOf, reachOf, settle, startOf } from '../../../src/games/unblock/core/rules';
import { keyOf, solve } from '../../../src/games/unblock/core/solver';
import { UnblockGame } from '../../../src/games/unblock/core/UnblockGame';

const LAYOUT = ['....AA', '....B.', 'XX.CB.', '...CDD', '...C..', '......'];
const board = boardOf(LAYOUT);
const start = startOf(board);
const index = (id: string): number => board.blocks.findIndex((block) => block.id === id);
const [X, A, B, C, D] = ['X', 'A', 'B', 'C', 'D'].map(index) as [number, number, number, number, number];

describe('a layout', () => {
  it('becomes blocks, with the target first', () => {
    expect(board.blocks.map(({ id, horizontal, line, length, at }) => [id, horizontal ? 'row' : 'column', line, length, at])).toEqual([
      ['X', 'row', 2, 2, 0],
      ['A', 'row', 0, 2, 4],
      ['B', 'column', 4, 2, 1],
      ['C', 'column', 3, 3, 2],
      ['D', 'row', 3, 2, 4],
    ]);
    expect(draw(board, start)).toEqual(LAYOUT);
  });

  it.each([
    ['a missing row', ['......', 'XX....', '......', '......', '......']],
    ['a short row', ['......', 'XX...', '......', '......', '......', '......']],
    ['no target', ['AA....', '......', '......', '......', '......', '......']],
    ['a standing target', ['X.....', 'X.....', '......', '......', '......', '......']],
    ['a target of three', ['XXX...', '......', '......', '......', '......', '......']],
    ['a single cell', ['XX....', 'A.....', '......', '......', '......', '......']],
    ['four cells', ['XX....', 'AAAA..', '......', '......', '......', '......']],
    ['a bend', ['XX....', 'AA....', 'A.....', '......', '......', '......']],
    ['a block in two parts', ['XX....', 'A..A..', '......', '......', '......', '......']],
    ['a slant', ['XX....', 'A.....', '.A....', '......', '......', '......']],
    ['a wide block beyond the target', ['XX.AA.', '......', '......', '......', '......', '......']],
  ])('with %s is refused', (_, layout) => {
    expect(problemsOf(layout)).not.toEqual([]);
    expect(() => boardOf(layout)).toThrow();
  });
});

describe('movement', () => {
  it('is along the line of the block, as far as the next block or the edge', () => {
    expect(reachOf(board, start, X)).toEqual({ min: 0, max: 1 });
    expect(reachOf(board, start, A)).toEqual({ min: 0, max: 4 });
    expect(reachOf(board, start, B)).toEqual({ min: 1, max: 1 });
    expect(reachOf(board, start, C)).toEqual({ min: 0, max: 3 });
    expect(reachOf(board, start, D)).toEqual({ min: 4, max: 4 });
  });

  it('is refused through blocks, over the edge, on the spot, between cells and for blocks that are not there', () => {
    expect(checkMove(board, start, { block: X, to: 3 })).toBe('blocked');
    expect(checkMove(board, start, { block: B, to: 0 })).toBe('blocked');
    expect(checkMove(board, start, { block: C, to: 4 })).toBe('blocked');
    expect(checkMove(board, start, { block: A, to: -1 })).toBe('blocked');
    expect(checkMove(board, start, { block: X, to: OUT })).toBe('blocked');
    expect(checkMove(board, start, { block: A, to: 4 })).toBe('same-place');
    expect(checkMove(board, start, { block: A, to: 2.5 })).toBe('no-block');
    expect(checkMove(board, start, { block: 9, to: 1 })).toBe('no-block');
  });

  it('snaps to the nearest cell within reach', () => {
    const reach = { min: 1, max: 3 };
    expect([1.4, 1.6, 2.49, 0.2, 9, -9].map((along) => settle(A, along, reach))).toEqual([1, 2, 2, 1, 3, 1]);
  });

  it('takes the target out as soon as it touches the exit, in one move, wherever it starts', () => {
    const open = boardOf(['......', '......', 'XX....', '......', '......', '......']);
    expect(reachOf(open, startOf(open), 0).max).toBe(OUT);
    expect([3.4, 3.6, 4, 5.2, 6].map((along) => settle(0, along, { min: 0, max: OUT }))).toEqual([3, OUT, OUT, OUT, OUT]);
    expect(checkMove(open, startOf(open), { block: 0, to: 4 }), 'it never stops in the doorway').toBe('blocked');
    expect(movesFrom(open, startOf(open)).map(({ to }) => to)).toEqual([1, 2, 3, OUT]);
    expect(isSolved(applyMove(startOf(open), { block: 0, to: OUT }))).toBe(true);
  });

  it('never overlaps anything, in 20 000 random moves', () => {
    let seed = 7;
    const random = (n: number): number => (seed = (seed * 48271) % 2147483647) % n;
    let position = start;
    const cells = board.blocks.reduce((sum, { length }) => sum + length, 0);
    for (let i = 0; i < 20_000; i++) {
      const moves = movesFrom(board, position).filter(({ to }) => to !== OUT);
      const move = moves[random(moves.length)]!;
      expect(checkMove(board, position, move)).toBeNull();
      position = applyMove(position, move);
      expect(occupancy(board, position).filter((block) => block >= 0)).toHaveLength(cells);
    }
  });
});

describe('the solver', () => {
  it('finds the fewest moves, and counts a long slide as one', () => {
    const found = solve(board, start);
    expect(found.status === 'solved' && found.moves.length).toBe(4);
    const far = boardOf(['...A..', '...A..', 'XX.A..', '......', '......', '......']);
    const solution = solve(far, startOf(far));
    expect(solution.status === 'solved' && write(far, solution.moves)).toBe('A+3 X>');
  });

  it('says so when there is no way out', () => {
    const shut = boardOf(['...A..', '...A..', 'XX.A..', '...B..', '...B..', '...B..']);
    expect(solve(shut, startOf(shut)).status).toBe('unsolvable');
  });

  it('needs no move when the target is out', () => {
    expect(solve(board, applyMove(start, { block: X, to: OUT }))).toMatchObject({ status: 'solved', moves: [] });
  });

  it('gives every position a number of its own, whatever way led there', () => {
    const there = applyMove(applyMove(start, { block: A, to: 1 }), { block: C, to: 3 });
    const elsewhere = applyMove(applyMove(applyMove(start, { block: C, to: 3 }), { block: A, to: 0 }), { block: A, to: 1 });
    expect(keyOf(there)).toBe(keyOf(elsewhere));
    const keys = new Map<number, string>();
    let round = [start];
    for (let depth = 0; depth < 4; depth++) round = round.flatMap((position) => movesFrom(board, position).map((move) => applyMove(position, move)));
    for (const position of round) {
      const picture = draw(board, position).join('');
      expect(keys.get(keyOf(position)) ?? picture).toBe(picture);
      keys.set(keyOf(position), picture);
    }
    expect(new Set(keys.values()).size).toBe(keys.size);
  });
});

describe('written solutions', () => {
  it('read back as they were written', () => {
    const words = 'A-2 B-1 C+1 X>';
    expect(write(board, read(board, words))).toBe(words);
  });

  it.each(['A-9 X>', 'B-1 X>', 'X>', 'Q+1', 'A2', 'A-2 B-1 C+1 X> A+1', ''])('are refused if they break the rules: "%s"', (words) => {
    expect(() => read(board, words)).toThrow();
  });
});

describe('a game', () => {
  it('counts a slide of any length as one move, and refuses what is none', () => {
    const game = new UnblockGame(board);
    expect(game.move(A, 0)).toEqual({ block: A, from: 4, to: 0 });
    expect(game.moves).toBe(1);
    for (const [block, to] of [[A, 0], [X, 4], [B, -1], [7, 1], [C, 1.5], [C, NaN]] as const) expect(game.move(block, to)).toBeNull();
    expect(game.moves).toBe(1);
  });

  it('undoes to exactly the position before, and restarts from the first', () => {
    const game = new UnblockGame(board);
    const seen = [game.position];
    for (const { block, to } of read(board, 'A-2 B-1 C+1')) {
      game.move(block, to);
      seen.push(game.position);
    }
    while (seen.length > 1) {
      seen.pop();
      expect(game.undo()).not.toBeNull();
      expect(game.position).toEqual(seen.at(-1));
      expect(game.moves).toBe(seen.length - 1);
    }
    expect(game.undo()).toBeNull();
    game.move(A, 0);
    game.restart();
    expect([game.position, game.moves]).toEqual([start, 0]);
  });

  it('is over once the target is out', () => {
    const game = new UnblockGame(board);
    for (const { block, to } of read(board, 'A-2 B-1 C+1 X>')) game.move(block, to);
    expect(game.solved).toBe(true);
    expect(game.move(A, 0)).toBeNull();
    expect(game.moves).toBe(4);
  });
});
