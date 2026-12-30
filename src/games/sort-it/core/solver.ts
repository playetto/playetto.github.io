import { applyMove, isComplete, isSolved, usefulMoves, type Move, type Position, type Tube } from './rules';

export type Solution =
  /** `moves` is a shortest way to finish. */
  | { readonly status: 'solved'; readonly moves: readonly Move[] }
  /** Every position that can be reached was looked at, and none is solved. */
  | { readonly status: 'unsolvable' }
  /** The search reached its limit without an answer. */
  | { readonly status: 'unknown' };

/**
 * Fewest moves that could possibly be left. Every ball above the single-coloured foot of its tube
 * has to move at least once. If a colour is the foot of several tubes, all but one of those feet
 * have to move as well. It never asks for too much, which is what makes the search exact.
 */
export function movesLeftAtLeast(position: Position): number {
  let count = 0;
  const feet = new Map<number, { sum: number; largest: number }>();
  for (const tube of position) {
    if (tube.length === 0) continue;
    let foot = 1;
    while (foot < tube.length && tube[foot] === tube[0]) foot++;
    count += tube.length - foot;
    const seen = feet.get(tube[0]!) ?? { sum: 0, largest: 0 };
    feet.set(tube[0]!, { sum: seen.sum + foot, largest: Math.max(seen.largest, foot) });
  }
  for (const { sum, largest } of feet.values()) count += sum - largest;
  return count;
}

/** Positions that differ only in the order of the tubes are the same puzzle. */
export const keyOf = (position: Position): string =>
  position
    .map((tube) => tube.join(''))
    .sort()
    .join('|');

/**
 * The puzzle itself, whatever order the tubes stand in and whichever colour is called what.
 * Two levels with the same shape are the same level in disguise.
 */
export function shapeOf(position: Position): string {
  const tubes = position.filter((tube) => tube.length > 0);
  let first = '~';
  const visit = (order: readonly Tube[], rest: readonly Tube[]): void => {
    if (rest.length > 0) return rest.forEach((tube, i) => visit([...order, tube], [...rest.slice(0, i), ...rest.slice(i + 1)]));
    const names = new Map<number, number>();
    const text = order.map((tube) => tube.map((ball) => names.get(ball) ?? (names.set(ball, names.size), names.size - 1)).join('')).join('|');
    if (text < first) first = text;
  };
  visit([], tubes);
  return `${first} +${position.length - tubes.length}`;
}

interface Node {
  readonly position: Position;
  readonly cost: number;
  readonly parent: Node | null;
  readonly move: Move | null;
}

/**
 * A* search for a shortest solution, which makes its length the level's par.
 * Positions wait in buckets by estimated length, always a small whole number.
 */
export function solve(start: Position, limit = 500_000): Solution {
  const buckets: Node[][] = [];
  const cheapest = new Map<string, number>([[keyOf(start), 0]]);
  const add = (node: Node): void => void (buckets[node.cost + movesLeftAtLeast(node.position)] ??= []).push(node);
  add({ position: start, cost: 0, parent: null, move: null });

  let explored = 0;
  for (let estimate = 0; estimate < buckets.length; estimate++) {
    for (let node = buckets[estimate]?.pop(); node; node = buckets[estimate]!.pop()) {
      if (cheapest.get(keyOf(node.position))! < node.cost) continue;
      if (isSolved(node.position)) return { status: 'solved', moves: pathTo(node) };
      if (++explored > limit) return { status: 'unknown' };

      for (const move of usefulMoves(node.position)) {
        const position = applyMove(node.position, move);
        const cost = node.cost + 1;
        const key = keyOf(position);
        if ((cheapest.get(key) ?? Infinity) <= cost) continue;
        cheapest.set(key, cost);
        add({ position, cost, parent: node, move });
      }
    }
  }
  return { status: 'unsolvable' };
}

function pathTo(node: Node): Move[] {
  const moves: Move[] = [];
  for (let at: Node | null = node; at?.move; at = at.parent) moves.push(at.move);
  return moves.reverse();
}

/** Everything that must be true of a level before anyone plays it. Returns what is wrong, or nothing. */
export function faultsOf(position: Position, capacity = 4): string[] {
  const faults: string[] = [];
  const count = new Map<number, number>();
  for (const ball of position.flat()) count.set(ball, (count.get(ball) ?? 0) + 1);

  for (const [ball, n] of count) if (n !== capacity) faults.push(`colour ${ball} has ${n} balls`);
  if ([...count.keys()].some((ball) => !Number.isInteger(ball) || ball < 0)) faults.push('unknown colour');
  position.forEach((tube, i) => tube.length > capacity && faults.push(`tube ${i + 1} is over capacity`));
  if (position.flat().length !== count.size * capacity) faults.push('wrong number of balls');
  if (count.size === 0) faults.push('no balls');
  if (isSolved(position)) faults.push('already solved');
  if (position.some(isComplete)) faults.push('a tube is complete from the start');
  return faults;
}
