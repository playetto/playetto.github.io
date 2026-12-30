import { inCup, restOf, simulate } from './simulate';
import type { Rest, Run, Scene, Tilt } from './types';

const DEFAULT_MAX = 15;
const maxOf = (scene: Scene, platform: number): number => scene.platforms[platform]!.max ?? DEFAULT_MAX;

/** Boards that differ by less than anyone could see count as one. */
const near = (value: number, grid: number): number => Math.round(value / grid);
const ballsKey = (rest: Rest): string => `${rest.balls.map(({ x, y, lost }) => (lost ? '-' : `${near(x, 0.04)},${near(y, 0.04)}`)).join(';')}|${rest.seesaws.map((a) => near(a, 0.02)).join(',')}`;

/** Whether turning a platform can reach a ball. If not, it only prepares the board. */
export function reaches(scene: Scene, rest: Rest, platform: number): boolean {
  const { x, y, half } = scene.platforms[platform]!;
  return rest.balls.some((ball) => !ball.lost && Math.hypot(ball.x - x, ball.y - y) < half + 0.95);
}

/** Runs the board without the pictures, and remembers what it has seen. */
export class Lab {
  runs = 0;
  private readonly seen = new Map<string, Run[]>();

  constructor(readonly scene: Scene) {}

  /** Platforms that were not touched made no difference, so one run answers for all their positions. */
  run(rest: Rest, tilt: Tilt): Run {
    const key = `${ballsKey(rest)}#${tilt.platform}:${rest.platforms[tilt.platform]}>${tilt.to}`;
    const known = this.seen.get(key) ?? [];
    const match = known.find((run) => [...run.touched].every((p) => p === tilt.platform || run.rest.platforms[p] === rest.platforms[p]));
    if (match) return { ...match, rest: { ...match.rest, platforms: rest.platforms.map((n, p) => (p === tilt.platform ? tilt.to : n)) } };
    this.runs++;
    const run = simulate(this.scene, rest, tilt);
    known.push(run);
    this.seen.set(key, known);
    return run;
  }
}

export interface Found {
  readonly tilts: readonly Tilt[];
}

/**
 * All ways to solve a board with at most `limit` tilts, looking at every `grain`-th notch.
 *
 * A tilt that reaches no ball only matters once a ball touches that platform. So the search tries tilts
 * that move a ball, sees which platforms the ball touches on its way, and only then asks what if one of
 * those had been turned before. That covers every order of tilts without playing the ones that change nothing.
 */
export function search(scene: Scene, limit: number, { grain = 1, lab = new Lab(scene), most = Infinity, start = restOf(scene), stopAfter = Infinity } = {}): { found: Found[]; complete: boolean; lab: Lab } {
  const found: Found[] = [];
  const visited = new Map<string, number>();
  const notches = scene.platforms.map((_, p) => {
    const max = maxOf(scene, p);
    return Array.from({ length: 2 * max + 1 }, (__, i) => i - max).filter((n) => n % grain === 0 || Math.abs(n) === max);
  });
  let complete = true;
  let queue: { rest: Rest; tilts: Tilt[] }[] = [{ rest: start, tilts: [] }];

  while (queue.length > 0 && found.length < stopAfter) {
    const next: typeof queue = [];
    queue.sort((a, b) => a.tilts.length - b.tilts.length);
    for (const { rest, tilts } of queue) {
      const key = `${ballsKey(rest)}/${rest.platforms.join(',')}`;
      if ((visited.get(key) ?? Infinity) <= tilts.length) continue;
      visited.set(key, tilts.length);
      for (let platform = 0; platform < scene.platforms.length; platform++) {
        if (!reaches(scene, rest, platform)) continue;
        for (const to of notches[platform]!) {
          if (to !== rest.platforms[platform]) follow(rest, tilts, { platform, to }, [], new Set([platform]), next);
          if (lab.runs > most) return { found, complete: false, lab };
        }
      }
    }
    queue = next;
  }
  found.sort((a, b) => a.tilts.length - b.tilts.length);
  return { found, complete, lab };

  function follow(rest: Rest, before: Tilt[], tilt: Tilt, prepared: Tilt[], fixed: ReadonlySet<number>, next: typeof queue): void {
    if (before.length + prepared.length + 1 > limit) return;
    const board: Rest = prepared.length === 0 ? rest : { ...rest, platforms: rest.platforms.map((n, p) => prepared.find((t) => t.platform === p)?.to ?? n) };
    const run = lab.run(board, tilt);
    const tilts = [...before, ...prepared, tilt];
    if (run.solved) found.push({ tilts });
    else if (!run.lost && tilts.length < limit) next.push({ rest: run.rest, tilts });
    if (lab.runs > most) {
      complete = false;
      return;
    }
    // What if a platform the ball touched had stood differently?
    const open = [...run.touched].filter((p) => !fixed.has(p) && !reaches(scene, rest, p));
    for (const p of open) {
      const now = new Set([...fixed, ...open.slice(0, open.indexOf(p) + 1)]);
      for (const to of notches[p]!) if (to !== rest.platforms[p]) follow(rest, before, tilt, [...prepared, { platform: p, to }], now, next);
    }
  }
}

/** Plays tilts one after another, as the game does. */
export function play(scene: Scene, tilts: readonly Tilt[], start = restOf(scene), record = false): Run[] {
  const runs: Run[] = [];
  for (const tilt of tilts) runs.push(simulate(scene, runs.at(-1)?.rest ?? start, tilt, record));
  return runs;
}

export const wins = (scene: Scene, tilts: readonly Tilt[], start?: Rest): boolean => play(scene, tilts, start).at(-1)?.solved ?? false;

/** For each tilt, how many neighbouring notches still solve the level when the rest is played as given. */
export function leeway(scene: Scene, tilts: readonly Tilt[]): number[] {
  return tilts.map((tilt, i) => {
    let width = 1;
    for (const side of [-1, 1]) {
      for (let off = side; Math.abs(tilt.to + off) <= maxOf(scene, tilt.platform); off += side) {
        if (!wins(scene, tilts.map((t, k) => (k === i ? { ...t, to: t.to + off } : t)))) break;
        width++;
      }
    }
    return width;
  });
}

export { inCup };
