import type { Cell, LevelDefinition } from './types';

export class LevelFormatError extends Error {}

export const sameCell = (a: Cell, b: Cell): boolean => a.row === b.row && a.col === b.col;

/** Immutable geometry of one level: size, start, end, targets and obstacles. */
export class Board {
  readonly rows: number;
  readonly cols: number;
  readonly start: Cell;
  readonly end: Cell;
  readonly targets: readonly Cell[];
  readonly obstacles: readonly Cell[];

  private readonly obstacleKeys = new Set<number>();
  private readonly targetKeys = new Set<number>();

  constructor(map: readonly string[]) {
    const grid = map.map((row) => [...row.replace(/\s+/g, '')]);
    if (grid.length === 0 || grid[0]!.length === 0) throw new LevelFormatError('The map is empty.');

    this.rows = grid.length;
    this.cols = grid[0]!.length;

    const starts: Cell[] = [];
    const ends: Cell[] = [];
    const targets: Cell[] = [];
    const obstacles: Cell[] = [];

    grid.forEach((symbols, row) => {
      if (symbols.length !== this.cols) {
        throw new LevelFormatError(`Row ${row + 1} has ${symbols.length} cells, expected ${this.cols}.`);
      }
      symbols.forEach((symbol, col) => {
        const cell: Cell = { row, col };
        switch (symbol) {
          case 'S': starts.push(cell); break;
          case 'E': ends.push(cell); break;
          case 'o': targets.push(cell); break;
          case '#': obstacles.push(cell); break;
          case '.': break;
          default:
            throw new LevelFormatError(`Unknown symbol "${symbol}" at row ${row + 1}, column ${col + 1}.`);
        }
      });
    });

    if (starts.length !== 1) throw new LevelFormatError(`Expected one S, found ${starts.length}.`);
    if (ends.length !== 1) throw new LevelFormatError(`Expected one E, found ${ends.length}.`);

    this.start = starts[0]!;
    this.end = ends[0]!;
    this.targets = targets;
    this.obstacles = obstacles;
    obstacles.forEach((cell) => this.obstacleKeys.add(this.key(cell)));
    targets.forEach((cell) => this.targetKeys.add(this.key(cell)));
  }

  static fromLevel(level: LevelDefinition): Board {
    return new Board(level.map);
  }

  get size(): number {
    return this.rows * this.cols;
  }

  key(cell: Cell): number {
    return cell.row * this.cols + cell.col;
  }

  cellAt(key: number): Cell {
    return { row: Math.floor(key / this.cols), col: key % this.cols };
  }

  contains(cell: Cell): boolean {
    return cell.row >= 0 && cell.col >= 0 && cell.row < this.rows && cell.col < this.cols;
  }

  isObstacle(cell: Cell): boolean {
    return this.contains(cell) && this.obstacleKeys.has(this.key(cell));
  }

  isTarget(cell: Cell): boolean {
    return this.contains(cell) && this.targetKeys.has(this.key(cell));
  }

  isEnd(cell: Cell): boolean {
    return sameCell(cell, this.end);
  }

  neighbours(cell: Cell): Cell[] {
    const { row, col } = cell;
    return [
      { row: row - 1, col },
      { row, col: col + 1 },
      { row: row + 1, col },
      { row, col: col - 1 },
    ].filter((next) => this.contains(next));
  }
}
