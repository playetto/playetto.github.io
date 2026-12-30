import { describe, expect, it } from 'vitest';
import { RELEASED } from '../../../src/games/registry';
import unblock from '../../../src/games/unblock';
import { starsFor } from '../../../src/games/unblock/config/scoring';
import { hintFor } from '../../../src/games/unblock/core/hint';
import { read } from '../../../src/games/unblock/core/notation';
import { applyMove, boardOf, draw, isSolved, movesFrom, OUT, problemsOf, reachOf, startOf } from '../../../src/games/unblock/core/rules';
import { solve } from '../../../src/games/unblock/core/solver';
import { UnblockGame } from '../../../src/games/unblock/core/UnblockGame';
import { chapterOf, CHAPTERS, LEVEL_IDS, LEVELS, minimumOf } from '../../../src/games/unblock/data/levels';
import { LevelProgress } from '../../../src/shared/game/LevelProgress';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import { MemoryStorage } from '../memoryStorage';

const all = LEVELS.map((level, i) => [i + 1, level] as const);

describe('the level pack', () => {
  it('has 30 levels in the six chapters of the specification, each with a permanent id', () => {
    expect(CHAPTERS.map(({ name, levels }) => [name.en, levels.length])).toEqual([['First Move', 5], ['Clear the Path', 5], ['Think Ahead', 5], ['Make Space', 5], ['The Strategist', 5], ['Master Mover', 5]]);
    expect(LEVEL_IDS).toEqual(Array.from({ length: 30 }, (_, i) => `unblock-${String(i + 1).padStart(3, '0')}`));
    expect(chapterOf(29).name.en).toBe('Master Mover');
  });

  it.each(all)('level %i is a proper board, not solved yet, and its saved solution is a shortest one', (_, { layout, solution }) => {
    expect(problemsOf(layout)).toEqual([]);
    const board = boardOf(layout);
    let position = startOf(board);
    expect(draw(board, position)).toEqual(layout);
    expect(reachOf(board, position, 0).max, 'something is in the way').not.toBe(OUT);
    const found = solve(board, position);
    expect(found.status === 'solved' && found.moves.length).toBe(minimumOf({ solution }));
    const moves = read(board, solution);
    moves.forEach((move, i) => {
      position = applyMove(position, move);
      expect(isSolved(position)).toBe(i === moves.length - 1);
    });
  });

  it('asks for more moves from level to level, and never the same board twice', () => {
    const minimums = LEVELS.map(minimumOf);
    expect(minimums).toEqual([2, 3, 3, 4, 5, 6, 7, 7, 8, 9, 10, 11, 12, 13, 14, 14, 15, 16, 17, 18, 19, 20, 21, 22, 24, 26, 28, 30, 33, 39]);
    expect(new Set(LEVELS.map(({ layout }) => layout.join(''))).size).toBe(30);
  });

  it('starts small, and is crowded from chapter four on', () => {
    const empty = LEVELS.map(({ layout }) => [...layout.join('')].filter((cell) => cell === '.').length);
    expect(Math.min(...empty.slice(0, 5))).toBeGreaterThan(22);
    expect(Math.max(...empty.slice(15, 20))).toBeLessThan(8);
    expect(Math.max(...empty.slice(25))).toBeLessThan(11);
  });

  it('tells the player to step back on the first level where the target has to', () => {
    const canGoStraight = (layout: readonly string[]): boolean => {
      const board = boardOf(layout);
      const queue = [startOf(board)];
      const seen = new Set([String(queue[0])]);
      for (const position of queue) {
        for (const move of movesFrom(board, position)) {
          if (move.block === 0 && move.to < move.from) continue;
          const after = applyMove(position, move);
          if (isSolved(after)) return true;
          if (!seen.has(String(after))) {
            seen.add(String(after));
            queue.push(after);
          }
        }
      }
      return false;
    };
    expect(LEVELS.slice(0, 10).map(({ layout }) => canGoStraight(layout))).toEqual([...Array(9).fill(true), false]);
    expect(LEVELS[9]!.tip!.en).toContain('step back');
  });
});

describe('stars', () => {
  it('are three at the minimum, two for one to three more, and one for any finish', () => {
    const level = LEVELS[4]!;
    expect(minimumOf(level)).toBe(5);
    expect([5, 6, 8, 9, 100].map((moves) => starsFor(moves, level))).toEqual([3, 2, 2, 1, 1]);
    expect(starsFor(8, { ...level, twoStarsWithin: 2 })).toBe(1);
  });
});

describe('hints', () => {
  it.each(all)('lead level %i out in the fewest moves', (_, { layout, solution }) => {
    const game = new UnblockGame(boardOf(layout));
    while (!game.solved) {
      const { block, to } = hintFor(game.board, solution, game.position)!;
      expect(game.move(block, to)).not.toBeNull();
      expect(game.moves).toBeLessThanOrEqual(minimumOf({ solution }));
    }
    expect(hintFor(game.board, solution, game.position)).toBeNull();
  });

  it('find a shortest way from wherever the player has got to', () => {
    let seed = 11;
    for (const { layout, solution } of [LEVELS[7]!, LEVELS[18]!, LEVELS[29]!]) {
      const board = boardOf(layout);
      const game = new UnblockGame(board);
      for (let i = 0; i < 25; i++) {
        const moves = movesFrom(board, game.position).filter(({ to }) => to !== OUT);
        seed = (seed * 48271) % 2147483647;
        const { block, to } = moves[seed % moves.length]!;
        game.move(block, to);
      }
      const best = solve(board, game.position);
      const before = game.moves;
      while (!game.solved) {
        const { block, to } = hintFor(board, solution, game.position)!;
        game.move(block, to);
      }
      expect(game.moves - before).toBe(best.status === 'solved' && best.moves.length);
    }
  });
});

describe('progress', () => {
  it('is NUDGETTO’s own, and leaves the other games alone', () => {
    const storage = new MemoryStorage();
    const service = new ProgressService(storage, RELEASED);
    const others = ['one-line', 'sort-it', 'tilt'];
    for (const id of others) service.for(id).saveRecord(RELEASED.find((game) => game.id === id)!.levelIds[0]!, () => ({ stars: 2, bestMoves: 7, completions: 1 }));
    const before = others.map((id) => storage.getItem(`puzzles:game:${id}`));
    const store = new LevelProgress(service.for('unblock'), LEVEL_IDS);
    store.record(0, 4, 2);
    expect(store.record(0, 2, 3)).toMatchObject({ newBest: true, record: { stars: 3, bestMoves: 2, completions: 2 } });
    store.opened(1);
    store.sound = false;
    expect(others.map((id) => storage.getItem(`puzzles:game:${id}`))).toEqual(before);
    expect(storage.json('puzzles:game:unblock')).toMatchObject({ schema: 1, game: 'unblock', records: { 'unblock-001': { stars: 3, bestMoves: 2 } }, settings: { sound: false, lastLevel: 'unblock-002' } });
    expect([store.isUnlocked(1), store.isUnlocked(2), store.next]).toEqual([true, false, 1]);
    expect(service.overview()).toMatchObject({ releasedGames: 4, completedLevels: 4, playableLevels: 120 });
  });

  it('marks a best as perfect when it is the minimum', () => {
    const at = (bestMoves: number) => unblock.bests.list((id) => (id === 'unblock-030' ? { stars: 3, bestMoves } : null))[29];
    expect([at(39)?.perfect, at(40)?.perfect]).toEqual([true, false]);
  });
});
