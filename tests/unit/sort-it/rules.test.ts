import { describe, expect, it } from 'vitest';
import { applyMove, checkMove, isSolved, usefulMoves, type Position } from '../../../src/games/sort-it/core/rules';
import { SortGame } from '../../../src/games/sort-it/core/SortGame';
import { faultsOf, keyOf, movesLeftAtLeast, solve } from '../../../src/games/sort-it/core/solver';

/** The last ball of a tube is the one on top. */
const START: Position = [[0, 1, 1, 0], [1, 0, 0, 1], [], [0]];

describe('a move', () => {
  it.each([
    ['onto its own colour', { from: 0, to: 3 }, null],
    ['into an empty tube', { from: 1, to: 2 }, null],
    ['onto another colour', { from: 1, to: 3 }, 'colour'],
    ['into a full tube', { from: 3, to: 0 }, 'full'],
    ['from an empty tube', { from: 2, to: 0 }, 'empty-source'],
    ['into the same tube', { from: 0, to: 0 }, 'same-tube'],
    ['to a tube that is not there', { from: 0, to: 9 }, 'no-tube'],
  ] as const)('%s', (_, move, expected) => {
    expect(checkMove(START, move)).toBe(expected);
  });

  it('refuses a full tube even when the colours match', () => {
    expect(checkMove([[0], [1, 1, 1, 0]], { from: 0, to: 1 })).toBe('full');
  });

  it('takes exactly one ball, the top one, and leaves the old position as it was', () => {
    const before = JSON.stringify(START);
    expect(applyMove(START, { from: 1, to: 2 })).toEqual([[0, 1, 1, 0], [1, 0, 0], [1], [0]]);
    expect(applyMove([[1, 0, 0], []], { from: 0, to: 1 }), 'even from a pair').toEqual([[1, 0], [0]]);
    expect(JSON.stringify(START)).toBe(before);
  });
});

describe('a solved position', () => {
  it.each([
    ['four of a kind in each tube, others empty', [[0, 0, 0, 0], [], [1, 1, 1, 1]], true],
    ['one colour each, but split over two tubes', [[0, 0, 0], [0], [1, 1, 1, 1]], false],
    ['one ball out of place', [[0, 0, 0, 1], [1, 1, 1, 0], []], false],
  ] as const)('%s', (_, position, expected) => {
    expect(isSolved(position)).toBe(expected);
  });
});

describe('SortGame', () => {
  it('counts moves, reports completed tubes and notices the end', () => {
    const game = new SortGame([[0, 0, 0, 1], [1, 1, 1, 0], [], []]);
    expect(game.move(0, 2)).toMatchObject({ ok: true, completedTube: false, solved: false });
    expect(game.move(1, 0)).toMatchObject({ ok: true, completedTube: true, solved: false });
    expect(game.move(2, 1)).toMatchObject({ ok: true, completedTube: true, solved: true });
    expect([game.moves, game.solved]).toEqual([3, true]);
    expect(game.move(0, 2).ok, 'nothing moves after the end').toBe(false);
  });

  it('is not changed by a refused move', () => {
    const game = new SortGame(START);
    for (const [from, to] of [[1, 3], [3, 0], [2, 0], [0, 0]] as const) expect(game.move(from, to).ok).toBe(false);
    expect(game.position).toBe(START);
    expect(game.moves).toBe(0);
  });

  it('undoes to exactly the position before, one move at a time, back to the start', () => {
    const game = new SortGame(START);
    const seen = [game.position];
    for (const [from, to] of [[0, 3], [1, 2], [0, 2], [0, 2]] as const) {
      expect(game.move(from, to).ok).toBe(true);
      seen.push(game.position);
    }
    while (seen.length > 1) {
      seen.pop();
      expect(game.undo()).not.toBeNull();
      expect(game.position).toEqual(seen.at(-1));
      expect(game.moves).toBe(seen.length - 1);
    }
    expect(game.undo()).toBeNull();
  });

  it('restarts from the original arrangement', () => {
    const game = new SortGame(START);
    game.move(0, 3);
    game.move(1, 2);
    game.restart();
    expect([game.position, game.moves, game.undo()]).toEqual([START, 0, null]);
  });

  it('knows when there is nothing left to try', () => {
    expect(new SortGame([[0, 1, 0, 1], [1, 0, 1, 0]]).stuck).toBe(true);
    expect(new SortGame(START).stuck).toBe(false);
  });
});

describe('solver', () => {
  /** Plain breadth-first search with every legal move, to check the clever one against. */
  function shortestByForce(start: Position): number | null {
    let edge: Position[] = [start];
    const seen = new Set([keyOf(start)]);
    for (let depth = 0; edge.length > 0; depth++) {
      if (edge.some(isSolved)) return depth;
      edge = edge.flatMap((position) =>
        position.flatMap((_, from) => position.map((__, to) => ({ from, to }))).flatMap((move) => {
          if (checkMove(position, move) !== null) return [];
          const next = applyMove(position, move);
          const key = keyOf(next);
          if (seen.has(key)) return [];
          seen.add(key);
          return [next];
        }),
      );
    }
    return null;
  }

  it('finds the true shortest solution: the same length as an exhaustive search', () => {
    let seed = 5;
    const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;
    let unsolvable = 0;
    for (let i = 0; i < 60; i++) {
      const colours = i % 2 ? 3 : 2;
      const balls = Array.from({ length: colours * 4 }, (_, k) => k % colours).map((ball) => ({ ball, at: random() })).sort((a, b) => a.at - b.at).map(({ ball }) => ball);
      const empty = i % 3 === 0 ? 1 : 2;
      const start = [...Array.from({ length: colours }, (_, k) => balls.slice(k * 4, k * 4 + 4)), ...Array.from({ length: empty }, () => [])];
      const solution = solve(start);
      const truth = shortestByForce(start);
      if (truth === null) {
        unsolvable++;
        expect(solution.status).toBe('unsolvable');
        continue;
      }
      expect(solution.status === 'solved' && solution.moves.length).toBe(truth);
      expect(movesLeftAtLeast(start)).toBeLessThanOrEqual(truth);
      const game = new SortGame(start);
      for (const { from, to } of solution.status === 'solved' ? solution.moves : []) expect(game.move(from, to).ok).toBe(true);
      expect(game.solved).toBe(true);
    }
    expect(unsolvable, 'the sample includes impossible puzzles').toBeGreaterThan(0);
  }, 60_000);

  it('says so when it gives up', () => {
    expect(solve([[0, 1, 2, 0], [1, 2, 0, 1], [2, 0, 1, 2], [], []], 3).status).toBe('unknown');
  });

  it('leaves out moves that only shuffle balls about', () => {
    expect(usefulMoves([[0, 0], [1, 1, 1, 1], [], []])).toEqual([]);
    expect(usefulMoves([[1, 0], [], []])).toEqual([{ from: 0, to: 1 }]);
  });
});

describe('faultsOf', () => {
  it.each([
    ['a sound level', [[0, 1, 0, 1], [1, 0, 1, 0], [], []], []],
    ['five of a colour', [[0, 0, 0, 1], [1, 1, 0, 0], [], []], ['colour 0 has 5 balls', 'colour 1 has 3 balls']],
    ['an overfull tube', [[0, 1, 0, 1, 1], [1, 0, 0], []], ['tube 1 is over capacity']],
    ['a solved level', [[0, 0, 0, 0], [1, 1, 1, 1], []], ['already solved', 'a tube is complete from the start']],
    ['a colour that does not exist', [[0, -1, 0, -1], [-1, 0, -1, 0], []], ['unknown colour']],
    ['nothing at all', [[], []], ['no balls', 'already solved']],
  ] as const)('%s', (_, position, expected) => {
    expect(faultsOf(position)).toEqual(expected);
  });
});
