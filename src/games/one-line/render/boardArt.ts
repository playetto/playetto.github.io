import { BOARD_STYLE, COLORS, mix } from '../config/theme';
import type { Board } from '../core/Board';
import type { Cell } from '../core/types';
import type { Pen, Point } from './Pen';

export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Where cells sit on screen. */
export class BoardGeometry {
  readonly cell: number;
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;

  /** Fits the board into `area`, centred, or against its left edge when `align` is "left". */
  constructor(readonly board: Board, area: Rect, align: 'left' | 'center' = 'center') {
    this.cell = Math.min(area.w / board.cols, area.h / board.rows);
    this.w = this.cell * board.cols;
    this.h = this.cell * board.rows;
    this.x = align === 'left' ? area.x : area.x + (area.w - this.w) / 2;
    this.y = area.y + (area.h - this.h) / 2;
  }

  /**
   * The board area that makes `path` itself fill `area`, starting at its left edge.
   * Used where only the finished line is shown and the empty cells around it don't matter.
   */
  static areaForPath(board: Board, path: readonly Cell[], area: Rect, maxCell: number): Rect {
    const rows = path.map((c) => c.row);
    const cols = path.map((c) => c.col);
    const [top, left] = [Math.min(...rows), Math.min(...cols)];
    const node = BOARD_STYLE.end + 0.03;
    const wide = Math.max(...cols) - left + node * 2;
    const tall = Math.max(...rows) - top + node * 2;
    const cell = Math.min(area.w / wide, area.h / tall, maxCell);
    return {
      x: area.x - (left + 0.5 - node) * cell,
      y: area.y + (area.h - tall * cell) / 2 - (top + 0.5 - node) * cell,
      w: board.cols * cell,
      h: board.rows * cell,
    };
  }

  center(cell: Cell): Point {
    return { x: this.x + (cell.col + 0.5) * this.cell, y: this.y + (cell.row + 0.5) * this.cell };
  }

  /** Screen position in cell units, as the drag tracer wants it. */
  toBoard(point: Point): Point {
    return { x: (point.x - this.x) / this.cell, y: (point.y - this.y) / this.cell };
  }
}

/** Hairline grid. Obstacles are solid stone with a single diagonal, the drafting sign for a void. */
export function drawFloor(pen: Pen, geometry: BoardGeometry, hairline = 1): void {
  const { board, cell, x, y, w, h } = geometry;
  for (const obstacle of board.obstacles) {
    const left = x + obstacle.col * cell;
    const top = y + obstacle.row * cell;
    pen.rect(left, top, cell, cell, COLORS.stone);
    pen.line(
      [{ x: left, y: top + cell }, { x: left + cell, y: top }],
      hairline,
      mix(COLORS.stone, COLORS.charcoal, 0.45),
    );
  }
  for (let col = 0; col <= board.cols; col++) {
    pen.rect(x + col * cell - hairline / 2, y - hairline / 2, hairline, h + hairline, COLORS.stone);
  }
  for (let row = 0; row <= board.rows; row++) {
    pen.rect(x - hairline / 2, y + row * cell - hairline / 2, w + hairline, hairline, COLORS.stone);
  }
}

/** The filled dot where the line begins. */
export function drawStart(pen: Pen, at: Point, cell: number, color: number = COLORS.charcoal, scale = 1): void {
  pen.disc(at.x, at.y, cell * BOARD_STYLE.start * scale, color);
}

/** Yellow while it waits, sage once it is on the line. */
export function drawTarget(pen: Pen, at: Point, cell: number, visited: boolean, scale = 1): void {
  const radius = cell * BOARD_STYLE.target * scale;
  const outline = Math.max(1, cell * BOARD_STYLE.outline);
  pen.disc(at.x, at.y, radius, visited ? COLORS.sage : COLORS.butter);
  pen.ring(at.x, at.y, radius, outline, COLORS.charcoal);
}

/** An open ring. It gains a centre dot when every target is on the line and the way is clear. */
export function drawEnd(pen: Pen, at: Point, cell: number, open: boolean, color: number = COLORS.charcoal, scale = 1): void {
  const radius = cell * BOARD_STYLE.end * scale;
  pen.disc(at.x, at.y, radius, COLORS.ivory);
  pen.ring(at.x, at.y, radius, Math.max(1.25, cell * BOARD_STYLE.outline * (open ? 2.2 : 1.6)), color);
  if (open) pen.disc(at.x, at.y, radius * 0.4, color);
}

/** The unsolved board, for thumbnails and spoiler-free share cards. */
export function drawPuzzle(pen: Pen, geometry: BoardGeometry, hairline = 1): void {
  const { board, cell } = geometry;
  drawFloor(pen, geometry, hairline);
  board.targets.forEach((target) => drawTarget(pen, geometry.center(target), cell, false));
  drawStart(pen, geometry.center(board.start), cell);
  drawEnd(pen, geometry.center(board.end), cell, false);
}

/** The finished line on its own, once the board has fallen away. */
export function drawSolvedLine(pen: Pen, geometry: BoardGeometry, path: readonly Cell[]): void {
  const { board, cell } = geometry;
  pen.line(path.map((c) => geometry.center(c)), cell * BOARD_STYLE.line, COLORS.sage);
  board.targets.forEach((target) => {
    const { x, y } = geometry.center(target);
    pen.disc(x, y, cell * BOARD_STYLE.target, COLORS.sage);
  });
  drawStart(pen, geometry.center(board.start), cell);
  drawEnd(pen, geometry.center(board.end), cell, true);
}
