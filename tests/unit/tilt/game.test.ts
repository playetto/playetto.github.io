import { describe, expect, it } from 'vitest';
import oneLine from '../../../src/games/one-line';
import { RELEASED } from '../../../src/games/registry';
import tilt from '../../../src/games/tilt';
import { starsFor } from '../../../src/games/tilt/config/scoring';
import { hintFor } from '../../../src/games/tilt/core/hint';
import { TiltGame } from '../../../src/games/tilt/core/TiltGame';
import { chapterOf, CHAPTERS, LEVEL_IDS, LEVELS, parOf } from '../../../src/games/tilt/data/levels';
import { Lab, search } from '../../../src/games/tilt/physics/search';
import { restOf, simulate } from '../../../src/games/tilt/physics/simulate';
import { BOARD } from '../../../src/games/tilt/physics/types';
import { LevelProgress } from '../../../src/shared/game/LevelProgress';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import { MemoryStorage } from '../memoryStorage';

const all = LEVELS.map((level, i) => [i + 1, level] as const);

describe('the level pack', () => {
  it('has 30 levels in the six chapters of the brief, each with a permanent id', () => {
    expect(CHAPTERS.map(({ name, levels }) => [name.en, levels.length])).toEqual([['First Move', 5], ['Find the Angle', 5], ['Obstacles', 5], ['Multiple Platforms', 5], ['Control & Balance', 5], ['Master of Gravity', 5]]);
    expect(LEVEL_IDS).toEqual(Array.from({ length: 30 }, (_, i) => `tilt-${String(i + 1).padStart(3, '0')}`));
    expect(chapterOf(29).name.en).toBe('Master of Gravity');
  });

  it.each(all)('level %i stands still, and its solution wins, not before its last tilt', (_, { scene, solution }) => {
    const start = simulate(scene, restOf(scene), null);
    start.rest.balls.forEach((ball, i) => expect(Math.hypot(ball.x - scene.balls[i]!.x, ball.y - scene.balls[i]!.y)).toBeLessThan(0.12));
    const game = new TiltGame(scene);
    solution.forEach(({ platform, to }, i) => {
      const run = game.tilt(platform, to);
      expect([run?.lost, run?.solved]).toEqual([false, i === solution.length - 1]);
    });
  });

  it.each(all)('level %i keeps everything on the board', (_, { scene }) => {
    for (const { x, y } of [...scene.balls, ...scene.platforms, ...(scene.seesaws ?? []), ...scene.cups]) {
      expect(x).toBeGreaterThan(0.4);
      expect(x).toBeLessThan(BOARD.width - 0.4);
      expect(y).toBeGreaterThan(0.6);
      expect(y).toBeLessThan(BOARD.height - 0.2);
    }
    expect(scene.cups).toHaveLength(scene.balls.filter(({ kind }) => kind !== 'heavy').length);
  });

  it('brings in every mechanic in its own chapter, with a word about it', () => {
    const first = (has: (level: (typeof LEVELS)[number]) => unknown) => LEVELS.findIndex((level) => has(level)) + 1;
    const introduced = { rim: first(({ scene }) => scene.platforms.some(({ rim }) => rim)), 'two tilts': first(({ solution }) => solution.length > 1), posts: first(({ scene }) => scene.pegs?.length), platforms: first(({ scene }) => scene.platforms.length > 1), seesaw: first(({ scene }) => scene.seesaws?.length), balls: first(({ scene }) => scene.balls.length > 1), heavy: first(({ scene }) => scene.balls.some(({ kind }) => kind === 'heavy')) };
    expect(introduced).toEqual({ rim: 4, 'two tilts': 9, posts: 11, platforms: 16, seesaw: 21, balls: 22, heavy: 24 });
    for (const level of [1, ...Object.values(introduced)]) expect(LEVELS[level - 1]!.tip, `level ${level}`).toBeDefined();
  });

  it('cannot be won with a single tilt where par is more', () => {
    for (const { scene, solution, id } of LEVELS) if (solution.length > 1) expect(search(scene, 1, { lab: new Lab(scene) }).found, id).toEqual([]);
  }, 120_000);
});

describe('a game', () => {
  const [level] = LEVELS;

  it('undoes to exactly the board before, and restarts from the first', () => {
    const { scene, solution } = LEVELS[19]!;
    const game = new TiltGame(scene);
    const boards = [game.rest];
    for (const { platform, to } of solution.slice(0, 3)) {
      game.tilt(platform, to);
      boards.push(game.rest);
    }
    while (boards.length > 1) {
      boards.pop();
      expect(game.undo()).toBe(true);
      expect(game.rest).toEqual(boards.at(-1));
      expect(game.tilts).toBe(boards.length - 1);
    }
    expect(game.undo()).toBe(false);
    game.tilt(1, 5);
    game.restart();
    expect([game.rest, game.tilts]).toEqual([restOf(scene), 0]);
  });

  it('gives the same result when a tilt is undone and made again', () => {
    const { scene, solution } = LEVELS[28]!;
    const game = new TiltGame(scene);
    game.tilt(solution[0]!.platform, solution[0]!.to);
    const once = game.rest;
    game.undo();
    game.tilt(solution[0]!.platform, solution[0]!.to);
    expect(game.rest).toEqual(once);
  });

  it('refuses what is no tilt: the same notch, past the limit, no such platform, or after the end', () => {
    const game = new TiltGame(level!.scene);
    expect([game.tilt(0, 0), game.tilt(0, 16), game.tilt(0, -16), game.tilt(3, 1), game.tilt(0, 1.5), game.tilt(0, NaN)]).toEqual([null, null, null, null, null, null]);
    expect(game.tilts).toBe(0);
    game.tilt(0, level!.solution[0]!.to);
    expect(game.solved).toBe(true);
    expect(game.tilt(0, 3)).toBeNull();
  });

  it('knows a lost ball, and waits for an undo', () => {
    const game = new TiltGame(level!.scene);
    game.tilt(0, -8);
    expect([game.lost, game.solved, game.tilt(0, 8)]).toEqual([true, false, null]);
    game.undo();
    expect([game.lost, game.tilts]).toEqual([false, 0]);
  });

  it('says when no platform can reach the ball any more', () => {
    const game = new TiltGame({ balls: [{ x: 3, y: 2.43 }], platforms: [{ x: 3, y: 3, half: 1.5 }], bars: [[4, 9, 9.5, 9], [4, 9, 4, 7], [9.5, 9, 9.5, 5]], cups: [{ x: 1, y: 12 }] });
    expect(game.stuck).toBe(false);
    game.tilt(0, 8);
    expect([game.lost, game.stuck]).toEqual([false, true]);
  });
});

describe('stars', () => {
  it('go by the tilts over par', () => {
    const three = LEVELS[25]!;
    expect(parOf(three)).toBe(3);
    expect([1, 3, 4, 5, 6, 40].map((tilts) => starsFor(tilts, three))).toEqual([3, 3, 2, 2, 1, 1]);
    expect(starsFor(5, { ...three, twoStarsWithin: 1 })).toBe(1);
  });
});

describe('hints', () => {
  it.each(all)('lead level %i to the end in par', (_, { scene, solution }) => {
    const game = new TiltGame(scene);
    while (!game.solved) {
      const hint = hintFor(scene, solution, game.history);
      if (hint.kind !== 'tilt') throw new Error(`back ${hint.steps}`);
      expect(game.tilt(hint.tilt.platform, hint.tilt.to)).not.toBeNull();
      expect(game.tilts).toBeLessThanOrEqual(solution.length);
    }
    expect(game.tilts).toBe(solution.length);
  });

  it('take what the player has already done into account, in any order', () => {
    // Level 26: two platforms to set before the ball goes. The second one is already right.
    const { scene, solution } = LEVELS[25]!;
    expect(hintFor(scene, solution, [solution[1]!])).toEqual({ kind: 'tilt', tilt: solution[0] });
    expect(hintFor(scene, solution, [solution[1]!, solution[0]!])).toEqual({ kind: 'tilt', tilt: solution[2] });
  });

  it('say how far to go back when the known way is out of reach', () => {
    // On level 17 the lower platform has to wait as it is. Moved twice, that is two tilts back.
    const { scene, solution } = LEVELS[16]!;
    const [once, twice] = [{ platform: 1, to: 3 }, { platform: 1, to: 1 }];
    expect(hintFor(scene, solution, [once])).toEqual({ kind: 'back', steps: 1 });
    expect(hintFor(scene, solution, [once, twice])).toEqual({ kind: 'back', steps: 2 });
    expect(hintFor(scene, solution, []).kind).toBe('tilt');
  });
});

describe('progress', () => {
  it('is WOBBLETTO’s own, and leaves the other games alone', () => {
    const storage = new MemoryStorage();
    const service = new ProgressService(storage, RELEASED);
    service.for('one-line').saveRecord(oneLine.levelIds[0]!, () => ({ stars: 3, bestMoves: 7, completions: 1 }));
    service.for('sort-it').saveRecord('sort-001', () => ({ stars: 2, bestMoves: 5, completions: 1 }));
    const others = ['one-line', 'sort-it'].map((id) => storage.getItem(`puzzles:game:${id}`));
    const store = new LevelProgress(service.for('tilt'), LEVEL_IDS);
    store.record(0, 2, 2);
    expect(store.record(0, 1, 3)).toMatchObject({ newBest: true, record: { stars: 3, bestMoves: 1, completions: 2 } });
    store.opened(1);
    store.sound = false;
    expect(['one-line', 'sort-it'].map((id) => storage.getItem(`puzzles:game:${id}`))).toEqual(others);
    expect(storage.json('puzzles:game:tilt')).toMatchObject({ schema: 1, game: 'tilt', records: { 'tilt-001': { stars: 3, bestMoves: 1 } }, settings: { sound: false, lastLevel: 'tilt-002' } });
    expect([store.isUnlocked(1), store.isUnlocked(2), store.next]).toEqual([true, false, 1]);
    expect(service.overview()).toMatchObject({ releasedGames: 4, completedLevels: 3, playableLevels: 120 });
  });

  it('marks a best as perfect when it is at par', () => {
    const at = (bestMoves: number) => tilt.bests.list((id) => (id === 'tilt-030' ? { stars: 3, bestMoves } : null))[29];
    expect([at(4)?.perfect, at(5)?.perfect]).toEqual([true, false]);
  });
});
