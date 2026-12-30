import type { DayKey } from '../../shared/daily/calendar';
import { Board } from './core/Board';
import { resolveLevel } from './data/puzzles';
import { BoardGeometry, drawPuzzle } from './render/boardArt';
import { SvgPen } from './render/SvgPen';

/** The unsolved board of a day, as an SVG. Loaded on its own, without the game engine. */
export function dailyPicture(day: DayKey): string {
  const board = Board.fromLevel(resolveLevel({ kind: 'daily', date: day }));
  const size = 600;
  const pen = new SvgPen();
  drawPuzzle(pen, new BoardGeometry(board, { x: 2, y: 2, w: size - 4, h: size - 4 }), 2);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${pen}</svg>`;
}
