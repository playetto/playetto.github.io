import type { Board } from './Board';
import { checkMove } from './PathValidator';
import type { Cell } from './types';

export interface Solution {
  readonly path: Cell[];
  readonly moves: number;
}

const UNREACHABLE = 1e6;

/** Depth-first search over cell indices with pruning. Shared by solving, counting and hints. */
class Search {
  readonly path: number[];
  private readonly next: number[][];
  private readonly visited: Uint8Array;
  private readonly isTarget: Uint8Array;
  private readonly targets: number[];
  private readonly end: number;
  private readonly fromEnd: Int32Array;
  private readonly fromTarget: Int32Array[];
  private readonly seen: Uint32Array;
  private readonly stack: Int32Array;
  private stamp = 0;
  private remaining = 0;

  constructor(private readonly board: Board, prefix: readonly Cell[]) {
    this.next = Array.from({ length: board.size }, (_, key) => {
      const cell = board.cellAt(key);
      return board.isObstacle(cell)
        ? []
        : board.neighbours(cell).filter((n) => !board.isObstacle(n)).map((n) => board.key(n));
    });
    this.visited = new Uint8Array(board.size);
    this.isTarget = new Uint8Array(board.size);
    this.seen = new Uint32Array(board.size);
    this.stack = new Int32Array(board.size);
    this.targets = board.targets.map((t) => board.key(t));
    this.targets.forEach((t) => (this.isTarget[t] = 1));
    this.end = board.key(board.end);
    this.fromEnd = this.distances(this.end);
    this.fromTarget = this.targets.map((t) => this.distances(t));
    this.path = prefix.map((cell) => board.key(cell));
    this.path.forEach((key) => (this.visited[key] = 1));
    this.remaining = this.targets.filter((t) => !this.visited[t]).length;
  }

  /** Iterative deepening: the first depth that yields a solution is the shortest one. */
  shortest(): Solution | null {
    // Path lengths between two fixed cells all share the same parity on a grid, so step by 2.
    for (let limit = this.lowerBound(); limit < this.board.size; limit += 2) {
      if (this.dfs(limit, () => true)) return this.result();
    }
    return null;
  }

  /** Could this cell follow the head without cutting off the end or a remaining target? */
  leavesRoom(cell: number): boolean {
    this.visited[cell] = 1;
    this.path.push(cell);
    this.remaining -= this.isTarget[cell]!;
    const possible = cell === this.end ? this.remaining === 0 : this.stillPossible(cell);
    this.remaining += this.isTarget[cell]!;
    this.path.pop();
    this.visited[cell] = 0;
    return possible;
  }

  /** Calls `visit` with the move count of every solution until it returns true. */
  every(limit: number, visit: (moves: number) => boolean): void {
    this.dfs(limit, () => visit(this.path.length - 1));
  }

  private dfs(budget: number, found: () => boolean): boolean {
    const head = this.path[this.path.length - 1]!;
    if (head === this.end) return this.remaining === 0 && found();
    if (this.lowerBound() > budget || !this.stillPossible(head)) return false;

    for (const cell of this.next[head]!) {
      if (this.visited[cell] || (cell === this.end && this.remaining > 0)) continue;
      this.visited[cell] = 1;
      this.path.push(cell);
      this.remaining -= this.isTarget[cell]!;
      if (this.dfs(budget - 1, found)) return true;
      this.remaining += this.isTarget[cell]!;
      this.path.pop();
      this.visited[cell] = 0;
    }
    return false;
  }

  /** No solution from here can be shorter than this. */
  private lowerBound(): number {
    const head = this.path[this.path.length - 1]!;
    let bound = this.fromEnd[head]!;
    for (let i = 0; i < this.targets.length; i++) {
      const target = this.targets[i]!;
      if (this.visited[target]) continue;
      bound = Math.max(bound, this.fromTarget[i]![head]! + this.fromEnd[target]!);
    }
    return bound;
  }

  /** The head must still reach the end and every remaining target through unvisited cells. */
  private stillPossible(head: number): boolean {
    const stamp = ++this.stamp;
    let top = 0;
    let targetsSeen = 0;
    this.stack[top++] = head;
    this.seen[head] = stamp;
    while (top > 0) {
      for (const cell of this.next[this.stack[--top]!]!) {
        if (this.visited[cell] || this.seen[cell] === stamp) continue;
        this.seen[cell] = stamp;
        targetsSeen += this.isTarget[cell]!;
        if (cell !== this.end) this.stack[top++] = cell;
      }
    }
    if (this.seen[this.end] !== stamp || targetsSeen !== this.remaining) return false;

    // A target needs one way in and another way out.
    return this.targets.every((target) => {
      if (this.visited[target]) return true;
      let ways = 0;
      for (const cell of this.next[target]!) if (!this.visited[cell] || cell === head) ways++;
      return ways >= 2;
    });
  }

  private distances(from: number): Int32Array {
    const distance = new Int32Array(this.board.size).fill(UNREACHABLE);
    const queue = [from];
    distance[from] = 0;
    for (const cell of queue) {
      for (const n of this.next[cell]!) {
        if (distance[n] !== UNREACHABLE) continue;
        distance[n] = distance[cell]! + 1;
        queue.push(n);
      }
    }
    return distance;
  }

  private result(): Solution {
    return { path: this.path.map((key) => this.board.cellAt(key)), moves: this.path.length - 1 };
  }
}

/** Shortest way to finish from `prefix` (the bare start cell by default), or null if there is none. */
export function solve(board: Board, prefix: readonly Cell[] = [board.start]): Solution | null {
  return new Search(board, prefix).shortest();
}

/** How many different lines finish in exactly `par` moves, counted up to `cap`. */
export function countShortest(board: Board, par: number, cap = 99): number {
  let count = 0;
  new Search(board, [board.start]).every(par, () => ++count >= cap);
  return count;
}

export interface LevelAnalysis {
  /** Fewest moves, or null when the level cannot be solved. */
  readonly par: number | null;
  /** Number of different solutions, counted up to `cap`. */
  readonly solutions: number;
  /** Number of different solutions that match par, counted up to `cap`. */
  readonly parSolutions: number;
  /** Share of plausible first attempts that dead-end, from 0 to 1. */
  readonly trapRate: number;
}

/** Measures a level for the designer: is it solvable, how open is it, how often does it trap a player? */
export function analyseLevel(board: Board, cap = 20000, attempts = 2000): LevelAnalysis {
  const best = solve(board);
  if (!best) return { par: null, solutions: 0, parSolutions: 0, trapRate: 1 };

  let solutions = 0;
  let parSolutions = 0;
  new Search(board, [board.start]).every(board.size, (moves) => {
    solutions++;
    if (moves === best.moves) parSolutions++;
    return solutions >= cap;
  });
  return { par: best.moves, solutions, parSolutions, trapRate: trapRate(board, attempts) };
}

/**
 * Simulates casual players who always head for some unvisited target, then for the end,
 * without planning ahead. The more often they get stuck, the more the level asks for thought.
 */
function trapRate(board: Board, attempts: number): number {
  let seed = 7;
  const random = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const distance = (a: Cell, b: Cell): number => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);

  let trapped = 0;
  for (let i = 0; i < attempts; i++) {
    const path: Cell[] = [board.start];
    let goal: Cell | null = null;
    for (;;) {
      const head = path[path.length - 1]!;
      if (board.isEnd(head)) break;
      const visited = new Set(path.map((cell) => board.key(cell)));
      if (!goal || visited.has(board.key(goal))) {
        const open = board.targets.filter((t) => !visited.has(board.key(t)));
        open.sort((a, b) => distance(head, a) - distance(head, b));
        goal = open.length === 0 ? board.end : open[random() < 0.7 ? 0 : Math.floor(random() * open.length)]!;
      }
      const moves = board.neighbours(head).filter((cell) => checkMove(board, path, cell) === null);
      if (moves.length === 0) {
        trapped++;
        break;
      }
      const target = goal;
      const closer = moves.filter((cell) => distance(cell, target) < distance(head, target));
      const options = closer.length > 0 ? closer : moves;
      path.push(options[Math.floor(random() * options.length)]!);
    }
  }
  return trapped / attempts;
}

/**
 * How much planning a level needs, from 0 to 1: the share of careful players who still get stuck.
 * They never step into a visible dead end, but they do go for the nearest target first.
 */
export function planningRate(board: Board, attempts = 1000): number {
  let seed = 11;
  const random = (): number => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const distance = (a: Cell, b: Cell): number => Math.abs(a.row - b.row) + Math.abs(a.col - b.col);

  let stuck = 0;
  for (let i = 0; i < attempts; i++) {
    const path: Cell[] = [board.start];
    let goal: Cell | null = null;
    while (!board.isEnd(path[path.length - 1]!)) {
      const head = path[path.length - 1]!;
      const visited = new Set(path.map((cell) => board.key(cell)));
      if (!goal || visited.has(board.key(goal))) {
        const open = board.targets.filter((t) => !visited.has(board.key(t)));
        open.sort((a, b) => distance(head, a) - distance(head, b));
        goal = open.length === 0 ? board.end : open[random() < 0.75 ? 0 : Math.floor(random() * open.length)]!;
      }
      const search = new Search(board, path);
      const moves = board
        .neighbours(head)
        .filter((cell) => checkMove(board, path, cell) === null && search.leavesRoom(board.key(cell)));
      if (moves.length === 0) {
        stuck++;
        break;
      }
      const target = goal;
      const closer = moves.filter((cell) => distance(cell, target) < distance(head, target));
      const options = closer.length > 0 ? closer : moves;
      path.push(options[Math.floor(random() * options.length)]!);
    }
  }
  return stuck / attempts;
}
