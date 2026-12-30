import { describe, expect, it } from 'vitest';
import { LEVELS } from '../../../src/games/tilt/data/levels';
import * as exact from '../../../src/games/tilt/physics/exactMath';
import { play } from '../../../src/games/tilt/physics/search';
import { angleOf, inCup, PHYSICS, restOf, simulate } from '../../../src/games/tilt/physics/simulate';
import type { Run, Scene } from '../../../src/games/tilt/physics/types';

const onPlank = (y: number, r: number = PHYSICS.radius.light) => y - PHYSICS.thickness / 2 - r;
/** One platform and one ball, and a floor far below. */
const PLAIN: Scene = { balls: [{ x: 5, y: onPlank(4) }], platforms: [{ x: 5, y: 4, half: 1.8 }], cups: [{ x: 1, y: 12 }] };
const run = (scene: Scene, to: number, platform = 0): Run => simulate(scene, restOf(scene), { platform, to }, true);
const path = ({ frames }: Run, ball = 0) => frames.map((f) => ({ x: f[ball * 3]!, y: f[ball * 3 + 1]! })).filter(({ x }) => !Number.isNaN(x));

describe('exact mathematics', () => {
  it('agrees with the built-in functions to fifteen digits', () => {
    for (let x = -20; x < 20; x += 0.0137) {
      expect(Math.abs(exact.sin(x) - Math.sin(x))).toBeLessThan(2e-15);
      expect(Math.abs(exact.cos(x) - Math.cos(x))).toBeLessThan(2e-15);
      expect(Math.abs(exact.atan2(exact.sin(x), exact.cos(x)) - Math.atan2(Math.sin(x), Math.cos(x)))).toBeLessThan(2e-15);
    }
    expect([exact.atan2(0, 0), exact.atan2(0, -1), exact.atan2(1, 0), exact.atan2(-1, 0)]).toEqual([0, Math.PI, Math.PI / 2, -Math.PI / 2]);
  });

  it('is what the engine uses, and is not left behind in Math', () => {
    const before = exact.used.count;
    run(PLAIN, 5);
    expect(exact.used.count).toBeGreaterThan(before + 1000);
    expect(Math.sin).not.toBe(exact.sin);
  });
});

describe('gravity and motion', () => {
  it('leaves a ball on a level platform where it is', () => {
    const { rest, time } = simulate(PLAIN, restOf(PLAIN), null);
    expect(rest.balls[0]!.x).toBeCloseTo(5, 3);
    expect(time).toBeLessThan(1);
  });

  it('rolls a ball to the side that goes down, faster the steeper it is', () => {
    const until = (notch: number) => path(run(PLAIN, notch)).findIndex(({ x }) => Math.abs(x - 5) > 1.5);
    expect(path(run(PLAIN, 6)).at(-1)!.x).toBeGreaterThan(7);
    expect(path(run(PLAIN, -6)).at(-1)!.x).toBeLessThan(3);
    expect(until(12)).toBeLessThan(until(6));
    expect(until(6)).toBeLessThan(until(2));
  });

  it('speeds up a falling ball by the pull of gravity', () => {
    const free: Scene = { ...PLAIN, balls: [{ x: 9, y: 1 }] };
    const y = path(simulate(free, restOf(free), null, true)).map((p) => p.y);
    const fall = (t: number) => y[Math.round(t * 60)]! - 1;
    expect(fall(1)).toBeCloseTo(0.5 * PHYSICS.gravity, 0);
    expect(fall(1) / fall(0.5)).toBeCloseTo(4, 0);
  });

  it('turns a rolling ball: friction makes it spin', () => {
    const { frames } = run(PLAIN, 6);
    const off = frames.findIndex((f) => f[0]! > 6.3);
    // Rolling without slipping turns it by the distance over the radius.
    expect(frames[off]![2]!).toBeCloseTo((frames[off]![0]! - 5) / PHYSICS.radius.light, 0);
  });

  it('carries momentum: a longer run flies further', () => {
    const at = (x: number) => { const scene: Scene = { ...PLAIN, balls: [{ x, y: onPlank(4) }] }; return path(run(scene, 6)).find(({ y }) => y > 10)!.x; };
    expect(at(3.6)).toBeGreaterThan(at(6) + 0.4);
  });

  it('turns a platform to its notch, within its time, without jerks', () => {
    const { frames, rest } = run(PLAIN, 10);
    const angles = frames.map((f) => f[3]!);
    expect(angles.at(-1)).toBeCloseTo(angleOf(10), 5);
    expect(rest.platforms).toEqual([10]);
    for (let i = 1; i < angles.length; i++) expect(angles[i]!).toBeGreaterThanOrEqual(angles[i - 1]! - 1e-6);
    expect(Math.max(...angles.slice(1).map((a, i) => a - angles[i]!))).toBeLessThan(0.06);
  });
});

describe('collisions', () => {
  it('bounces a little and never passes through, however fast', () => {
    const scene: Scene = { balls: [{ x: 5, y: -30 }], platforms: [{ x: 1.5, y: 2, half: 1 }], bars: [[2, 9, 8, 9]], cups: [] };
    const y = path(simulate(scene, restOf(scene), null, true)).map((p) => p.y);
    expect(Math.max(...y)).toBeLessThan(9.05);
    const landing = y.findIndex((v) => v > 8.3);
    expect(Math.min(...y.slice(landing + 3)), 'it comes back up, but not far').toBeGreaterThan(-1);
    expect(Math.min(...y.slice(landing + 3))).toBeLessThan(8);
  });

  it('is stopped by a rim', () => {
    const scene: Scene = { ...PLAIN, platforms: [{ x: 5, y: 4, half: 1.8, rim: 'right' }] };
    const right = run(scene, 8);
    expect([right.lost, right.rest.balls[0]!.x > 5.8]).toEqual([false, true]);
    expect(run(scene, -8).lost).toBe(true);
  });

  it('is turned aside by a post', () => {
    const drop: Scene = { balls: [{ x: 5.1, y: 2 }], platforms: [{ x: 1.5, y: 2, half: 1 }], pegs: [[4.9, 6, 0.5]], cups: [] };
    const result = simulate(drop, restOf(drop), null, true);
    expect(path(result).at(-1)!.x).toBeGreaterThan(5.6);
    expect(result.hits.some(({ on }) => on === 'peg')).toBe(true);
  });

  it('tips a free plank to the side of the ball, up to its limit', () => {
    for (const side of [-1, 1]) {
      const scene: Scene = { balls: [{ x: 5 + side, y: 4 }], platforms: [{ x: 1.5, y: 1, half: 1 }], seesaws: [{ x: 5, y: 7, half: 1.8, at: -side * 8, max: 8 }], cups: [] };
      const { frames } = simulate(scene, restOf(scene), null, true);
      const angles = frames.map((f) => f[4]!);
      expect(side * Math.max(...angles.map((a) => a * side))).toBeCloseTo(side * angleOf(8), 1);
      expect(Math.max(...angles.map(Math.abs))).toBeLessThan(angleOf(8) + 0.03);
    }
  });

  it('gives the heavy ball more weight than the light one', () => {
    // Both lie on a level seesaw, equally far out. The heavy side goes down.
    const scene: Scene = { balls: [{ x: 3.8, y: onPlank(7) }, { x: 6.2, y: onPlank(7, PHYSICS.radius.heavy), kind: 'heavy' }], platforms: [{ x: 1.5, y: 1, half: 1 }], seesaws: [{ x: 5, y: 7, half: 1.8, max: 8 }], cups: [] };
    expect(Math.max(...simulate(scene, restOf(scene), null, true).frames.map((f) => f[7]!))).toBeGreaterThan(angleOf(7));
  });
});

describe('cups', () => {
  const over = (x: number, kind?: 'heavy'): Scene => ({ balls: [{ x, y: 6, ...(kind ? { kind } : {}) }], platforms: [{ x: 1.5, y: 2, half: 1 }], cups: [{ x: 5, y: 11 }] });

  it('hold a ball that falls in, and the board is solved', () => {
    const { solved, rest, lost } = simulate(over(5.2), restOf(over(5.2)), null);
    expect([solved, lost, inCup(rest.balls[0]!, { x: 5, y: 11 })]).toEqual([true, false, true]);
  });

  it('are missed by a ball beside them, and it is lost', () => {
    const { solved, lost } = simulate(over(7), restOf(over(7)), null);
    expect([solved, lost]).toEqual([false, true]);
  });

  it('are too narrow for a heavy ball, which may fall off without harm', () => {
    expect(PHYSICS.radius.heavy * 2).toBeGreaterThan(PHYSICS.cup.inside);
    const on = simulate(over(5, 'heavy'), restOf(over(5, 'heavy')), null);
    expect([on.solved, on.lost]).toEqual([false, false]);
    expect(simulate(over(8, 'heavy'), restOf(over(8, 'heavy')), null).lost).toBe(false);
  });

  it('each need a ball of their own', () => {
    const two: Scene = { ...over(5), cups: [{ x: 5, y: 11 }, { x: 8, y: 11 }] };
    expect(simulate(two, restOf(two), null).solved).toBe(false);
  });
});

describe('the same tilt', () => {
  /** Every position in every frame of every solution, boiled down to one number. */
  function fingerprint(): string {
    let hash = 2166136261;
    for (const level of LEVELS) {
      for (const { frames, rest } of play(level.scene, level.solution, undefined, true)) {
        for (const part of [...frames, new Float64Array(rest.balls.flatMap(({ x, y, angle }) => [x, y, angle]))]) {
          for (const byte of new Uint8Array(part.buffer)) hash = Math.imul(hash ^ byte, 16777619);
        }
      }
    }
    return (hash >>> 0).toString(16);
  }

  it('gives the same result every time, to the last bit', () => {
    expect(fingerprint()).toBe(fingerprint());
  });

  it('gives the result it gave when the levels were made', () => {
    // The browser tests compare the same number. If it changes, every level has to be checked again: npm run levels:tilt
    expect(fingerprint()).toBe('225473ed');
  });
});
