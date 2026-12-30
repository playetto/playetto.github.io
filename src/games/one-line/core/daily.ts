import { Board } from './Board';
import { dateKey } from './dates';
import { hashText, seededRandom, shuffled } from './random';
import { analyseLevel } from './solver';
import type { LevelDefinition } from './types';

/** Change this only on purpose: it changes every daily puzzle, past and future. */
const GENERATOR = 'one-line-daily-1';

interface DailyShape {
  readonly size: number;
  readonly length: readonly [number, number];
  readonly targets: number;
  readonly obstacles: number;
}

/** Weekdays are 5x5. Saturday and Sunday are 6x6 and longer. */
function shapeFor(date: Date): DailyShape {
  const weekend = date.getDay() === 0 || date.getDay() === 6;
  return weekend
    ? { size: 6, length: [18, 24], targets: 6, obstacles: 6 }
    : { size: 5, length: [12, 17], targets: 4, obstacles: 4 };
}

/**
 * Builds the puzzle for a day. Each candidate is laid out around a route that is
 * drawn first, so it always has a solution. The solver then sets par, and the
 * candidate that needs the most planning is kept.
 */
export function dailyLevel(date: Date): LevelDefinition {
  const key = dateKey(date);
  const random = seededRandom(hashText(`${GENERATOR}:${key}`));
  const shape = shapeFor(date);

  let best: { map: string[]; par: number; score: number } | null = null;
  for (let i = 0; i < 14; i++) {
    const map = candidate(shape, random);
    const { par, parSolutions, trapRate } = analyseLevel(new Board(map), 400, 60);
    if (par === null) continue;
    const score = Math.min(trapRate, 0.9) - Math.min(parSolutions, 8) * 0.04 + par * 0.01;
    if (!best || score > best.score) best = { map, par, score };
  }
  if (!best) throw new Error(`No daily puzzle for ${key}`);
  return { id: `daily-${key}`, map: best.map, par: best.par };
}

function candidate(shape: DailyShape, random: () => number): string[] {
  const route = randomRoute(shape, random);
  const grid = Array.from({ length: shape.size }, () => Array<string>(shape.size).fill('.'));
  const put = (key: number, symbol: string): void => {
    grid[Math.floor(key / shape.size)]![key % shape.size] = symbol;
  };

  put(route[0]!, 'S');
  put(route[route.length - 1]!, 'E');
  shuffled(route.slice(2, -1), random).slice(0, shape.targets).forEach((key) => put(key, 'o'));

  const onRoute = new Set(route);
  const free = Array.from({ length: shape.size ** 2 }, (_, key) => key).filter((key) => !onRoute.has(key));
  shuffled(free, random).slice(0, shape.obstacles).forEach((key) => put(key, '#'));
  return grid.map((row) => row.join(' '));
}

/** A random walk that never crosses itself, restarted until it is long enough. */
function randomRoute({ size, length: [shortest, longest] }: DailyShape, random: () => number): number[] {
  for (;;) {
    const wanted = shortest + Math.floor(random() * (longest - shortest + 1));
    const route = [Math.floor(random() * size * size)];
    const used = new Set(route);
    while (route.length <= wanted) {
      const head = route[route.length - 1]!;
      const row = Math.floor(head / size);
      const col = head % size;
      const next = shuffled([[row - 1, col], [row + 1, col], [row, col - 1], [row, col + 1]], random).find(
        ([r, c]) => r! >= 0 && c! >= 0 && r! < size && c! < size && !used.has(r! * size + c!),
      );
      if (!next) break;
      const key = next[0]! * size + next[1]!;
      route.push(key);
      used.add(key);
    }
    if (route.length > wanted) return route;
  }
}
