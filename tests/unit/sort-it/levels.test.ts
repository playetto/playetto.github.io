import { describe, expect, it } from 'vitest';
import { starsFor } from '../../../src/games/sort-it/config/scoring';
import { SortGame } from '../../../src/games/sort-it/core/SortGame';
import { applyMove, usefulMoves } from '../../../src/games/sort-it/core/rules';
import { playtest } from '../../../src/games/sort-it/core/playtest';
import { faultsOf, shapeOf, solve } from '../../../src/games/sort-it/core/solver';
import { CHAPTERS, chapterOf, firstLevelOf, LEVELS } from '../../../src/games/sort-it/data/levels';
import { positionOf } from '../../../src/games/sort-it/data/position';
import { layoutBoard, TUBE, GLASS_HEIGHT } from '../../../src/games/sort-it/render/layout';
import { stepsBackToSolvable } from '../../../src/games/sort-it/screens/play';

const all = LEVELS.map((level, i) => [i + 1, level] as const);

describe('the level pack', () => {
  it('has 30 levels in six chapters of five, each with a permanent id of its own', () => {
    expect(CHAPTERS.map(({ levels }) => levels.length)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(new Set(LEVELS.map(({ id }) => id)).size).toBe(30);
    expect([firstLevelOf(0), firstLevelOf(5), chapterOf(0).name.en, chapterOf(29).name.en]).toEqual([0, 25, 'First Order', 'Master Sort']);
  });

  /** Colours and tubes allowed in each chapter, from the brief. */
  it.each([
    [1, [2, 3], [4, 5]],
    [2, [3], [5]],
    [3, [3, 4], [5, 6]],
    [4, [4], [6]],
    [5, [5], [7]],
    [6, [5, 6], [7, 8]],
  ])('chapter %i keeps to its colours and tubes', (chapter, colours, tubes) => {
    const starts = CHAPTERS[chapter - 1]!.levels.map(positionOf);
    expect([...new Set(starts.map((start) => new Set(start.flat()).size))].sort()).toEqual(colours);
    expect([...new Set(starts.map((start) => start.length))].sort()).toEqual(tubes);
  });

  it('leaves two tubes empty, except in the last level, which is made for one', () => {
    expect(LEVELS.map((level) => positionOf(level).filter((tube) => tube.length === 0).length)).toEqual([...Array.from({ length: 29 }, () => 2), 1]);
  });

  it.each(all)('level %i is sound, and its shortest solution is proved and can be played', (_, level) => {
    const start = positionOf(level);
    expect(faultsOf(start)).toEqual([]);
    const solution = solve(start);
    if (solution.status !== 'solved') throw new Error(solution.status);
    expect(solution.moves).toHaveLength(level.shortest);
    const game = new SortGame(start);
    for (const { from, to } of solution.moves) expect(game.move(from, to).ok).toBe(true);
    expect([game.solved, starsFor(game.moves, level)]).toEqual([true, 3]);
    expect(positionOf(level), 'the same arrangement every time').toEqual(start);
  });

  it('has no two levels that are the same puzzle in disguise', () => {
    expect(new Set(LEVELS.map((level) => shapeOf(positionOf(level)))).size).toBe(30);
    expect(shapeOf([[0, 1], [1, 0], []])).toBe(shapeOf([[], [3, 2], [2, 3]]));
  });

  it('gets harder with every level, and never shorter', () => {
    const difficulty = LEVELS.map((level) => playtest(positionOf(level)).difficulty);
    expect(difficulty).toEqual([...difficulty].sort((a, b) => a - b));
    const pars = LEVELS.map(({ par }) => par);
    expect(pars).toEqual([...pars].sort((a, b) => a - b));
  }, 120_000);

  it('allows a little over the shortest solution in the long levels', () => {
    expect(CHAPTERS.map(({ levels }) => [...new Set(levels.map(({ par, shortest }) => par - shortest))])).toEqual([[0], [0], [0], [1], [1], [2]]);
  });
});

describe('stars', () => {
  it.each([[14, 3], [13, 3], [15, 2], [17, 2], [18, 1], [90, 1]])('%i moves at par 14 earn %i', (moves, stars) => {
    expect(starsFor(moves, { par: 14 })).toBe(stars);
  });

  it('follow the allowance in the level data where there is one', () => {
    expect([starsFor(16, { par: 14, twoStarsWithin: 1 }), starsFor(20, { par: 14, twoStarsWithin: 6 })]).toEqual([1, 2]);
  });
});

describe('hints', () => {
  it('always have an answer: a next move that leads to the end, or how far to go back', () => {
    let seed = 21;
    const random = (n: number): number => Math.floor(((seed = (seed * 48271) % 2147483647) / 2147483647) * n);
    let deadEnds = 0;
    for (const level of LEVELS) {
      for (let player = 0; player < 12; player++) {
        const game = new SortGame(positionOf(level));
        for (let i = random(30) + 1; i > 0 && !game.solved; i--) {
          const options = usefulMoves(game.position);
          if (options.length === 0) break;
          const { from, to } = options[random(options.length)]!;
          game.move(from, to);
        }
        if (game.solved) continue;
        const now = solve(game.position);
        expect(now.status, level.id).not.toBe('unknown');
        if (now.status === 'solved') {
          const after = solve(applyMove(game.position, now.moves[0]!));
          expect(after.status === 'solved' && after.moves.length).toBe(now.moves.length - 1);
        } else {
          deadEnds++;
          const steps = stepsBackToSolvable(game);
          expect(steps).toBeGreaterThan(0);
          for (let i = 0; i < steps - 1; i++) game.undo();
          expect(solve(game.position).status).toBe('unsolvable');
          game.undo();
          expect(solve(game.position).status).toBe('solved');
        }
      }
    }
    expect(deadEnds).toBeGreaterThan(10);
  }, 120_000);
});

describe('the board', () => {
  // Rooms left for the tubes on a small phone, a phone in a browser, tall phones, a tablet and a desktop.
  const rooms = [[288, 376], [343, 361], [358, 650], [398, 740], [728, 830], [728, 610]] as const;

  it.each(rooms)('stands every number of tubes inside %i x %i, apart from each other and wide enough to touch', (width, height) => {
    for (const count of [4, 5, 6, 7, 8]) {
      const { ball, column, places } = layoutBoard(count, width, height);
      expect(places).toHaveLength(count);
      expect(ball, 'large enough to tell colours apart').toBeGreaterThanOrEqual(28);
      expect(column, 'finger-sized').toBeGreaterThanOrEqual(44);
      expect(column).toBeGreaterThanOrEqual(ball * (TUBE.bore + 0.2));
      for (const { x, y } of places) {
        expect(x - column / 2).toBeGreaterThanOrEqual(-0.01);
        expect(x + column / 2).toBeLessThanOrEqual(width + 0.01);
        expect(y - TUBE.above * ball).toBeGreaterThanOrEqual(-0.01);
        expect(y + GLASS_HEIGHT * ball).toBeLessThanOrEqual(height);
      }
    }
  });
});
