import { describe, expect, it } from 'vitest';
import baseline from '../../fixtures/one-line-levels-v0.2.0.json';
import { Board } from '../../../src/games/one-line/core/Board';
import { dailyLevel } from '../../../src/games/one-line/core/daily';
import { dateFromKey, dateKey } from '../../../src/games/one-line/core/dates';
import { findHint } from '../../../src/games/one-line/core/hint';
import { PathManager } from '../../../src/games/one-line/core/PathManager';
import { validatePath } from '../../../src/games/one-line/core/PathValidator';
import { starsFor } from '../../../src/games/one-line/core/scoring';
import { analyseLevel, planningRate, solve } from '../../../src/games/one-line/core/solver';
import { CHAPTERS, LEVELS } from '../../../src/games/one-line/data/levels';

describe('level pack', () => {
  it('has 30 levels in six chapters with unique ids, starting on 5x5', () => {
    expect(CHAPTERS.map((chapter) => chapter.levels.length)).toEqual([5, 5, 5, 5, 5, 5]);
    expect(LEVELS).toHaveLength(30);
    expect(new Set(LEVELS.map((level) => level.id)).size).toBe(LEVELS.length);
    const first = Board.fromLevel(LEVELS[0]!);
    expect([first.rows, first.cols]).toEqual([5, 5]);
  });

  it.each(LEVELS.map((level, i) => [i + 1, level] as const))('level %i is solvable and its par is exact', (_, level) => {
    const board = Board.fromLevel(level);
    const solution = solve(board);
    expect(solution).not.toBeNull();
    expect(validatePath(board, solution!.path)).toEqual({ valid: true, errors: [] });
    expect(solution!.moves).toBe(level.par);
    expect(board.targets.length).toBeGreaterThan(0);
  });

  it.each(LEVELS.map((level, i) => [i + 1, level] as const))('level %i can be won through the game logic', (_, level) => {
    const manager = new PathManager(Board.fromLevel(level));
    const steps = solve(manager.board)!.path.slice(1).map((cell) => manager.step(cell));
    expect(steps.every((step) => step.kind === 'advanced')).toBe(true);
    expect(manager.status).toBe('complete');
    expect(starsFor(manager.moves, level.par)).toBe(3);
  });

  it('gets harder: every chapter asks for more planning than the last, and builds up inside it', () => {
    const rates = CHAPTERS.map((chapter) => chapter.levels.map((level) => planningRate(Board.fromLevel(level))));
    const average = rates.map((chapter) => chapter.reduce((sum, rate) => sum + rate, 0) / chapter.length);
    expect(average).toEqual([...average].sort((a, b) => a - b));
    for (const chapter of rates.slice(1)) expect(chapter).toEqual([...chapter].sort((a, b) => a - b));
  }, 30_000);

  it('is exactly the pack of version 0.2.0: same order, ids, maps, pars and tips', () => {
    const now = CHAPTERS.flatMap((chapter, i) => chapter.levels.map((level) => ({ chapter: i + 1, chapterName: chapter.name, ...level })));
    expect(now).toEqual(baseline);
  });

  it('never repeats a board', () => {
    expect(new Set(LEVELS.map((level) => level.map.join('/'))).size).toBe(LEVELS.length);
  });
});

describe('solver', () => {
  it('reports a level with no solution', () => {
    expect(solve(new Board(['S # E', '. # .', 'o # .']))).toBeNull();
    expect(solve(new Board(['o . .', '# . .', 'S . E']))).toBeNull();
    expect(analyseLevel(new Board(['S # E'])).par).toBeNull();
  });

  it('agrees with a plain exhaustive search on small boards', () => {
    const maps = [
      ['S . o', '. # .', 'o . E'],
      ['o . S', '. . .', 'E . o'],
      ['S o .', '. . .', '. E o'],
      ['. S .', 'o # o', '. E .'],
    ];
    for (const map of maps) {
      const board = new Board(map);
      let best = Infinity;
      const walk = (path: { row: number; col: number }[]): void => {
        if (validatePath(board, path).valid) best = Math.min(best, path.length - 1);
        for (const next of board.neighbours(path[path.length - 1]!)) {
          if (path.some((c) => c.row === next.row && c.col === next.col)) continue;
          walk([...path, next]);
        }
      };
      walk([board.start]);
      expect(solve(board)?.moves ?? Infinity).toBe(best);
    }
  });
});

describe('hints', () => {
  it('followed one after another, solve every level at par', () => {
    for (const level of LEVELS) {
      const manager = new PathManager(Board.fromLevel(level));
      for (let i = 0; i < 30 && manager.status !== 'complete'; i++) {
        const hint = findHint(manager.board, manager.cells)!;
        expect(hint.keep).toBe(manager.cells.length);
        hint.next.forEach((cell) => manager.step(cell));
      }
      expect(manager.status).toBe('complete');
      expect(manager.moves).toBe(level.par);
    }
  });

  it('back up to the last good cell when the line has gone wrong', () => {
    const board = new Board(['. . o', 'S . .', 'o . E']);
    const manager = new PathManager(board);
    [{ row: 1, col: 1 }, { row: 0, col: 1 }].forEach((cell) => manager.step(cell));
    const hint = findHint(board, manager.cells)!;
    expect(hint.keep).toBe(1);
    expect(hint.next[0]).toEqual({ row: 2, col: 0 });
  });
});

describe('scoring', () => {
  it.each([
    [10, 3],
    [9, 3],
    [11, 2],
    [12, 2],
    [13, 1],
    [30, 1],
  ])('%i moves at par 10 earns %i stars', (moves, stars) => {
    expect(starsFor(moves, 10)).toBe(stars);
  });

  it('follows whatever thresholds it is given', () => {
    const strict = { tiers: [{ stars: 3 as const, maxOverPar: 0 }], completed: 1 as const };
    expect(starsFor(12, 10, strict)).toBe(1);
  });
});

describe('daily challenge', () => {
  it('is the same puzzle all day and different the next', () => {
    const morning = dailyLevel(new Date(2026, 11, 24, 0, 1));
    const night = dailyLevel(new Date(2026, 11, 24, 23, 59));
    expect(night).toEqual(morning);
    expect(dailyLevel(new Date(2026, 11, 25)).map).not.toEqual(morning.map);
  });

  it('is solvable with an exact par on each of the next 366 days', () => {
    const slowest = { ms: 0 };
    for (let day = 0; day < 366; day++) {
      const began = performance.now();
      const level = dailyLevel(new Date(2026, 11, 24 + day));
      slowest.ms = Math.max(slowest.ms, performance.now() - began);
      const board = Board.fromLevel(level);
      const solution = solve(board)!;
      expect(validatePath(board, solution.path).valid).toBe(true);
      expect(solution.moves).toBe(level.par);
    }
    expect(slowest.ms).toBeLessThan(1000);
  }, 60_000);

  it('round-trips date keys in local time', () => {
    expect(dateKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    expect(dateKey(dateFromKey('2026-12-24'))).toBe('2026-12-24');
  });
});
