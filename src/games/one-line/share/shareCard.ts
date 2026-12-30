import type { ResultCard } from '../../../shared/share/resultCard';
import { Board } from '../core/Board';
import type { Cell } from '../core/types';
import { FONT_FAMILY } from '../config/type';
import { dailyDate, puzzleTitle, resolveLevel, type PuzzleRef } from '../data/puzzles';
import { t } from '../i18n';
import { BoardGeometry, drawPuzzle, drawSolvedLine } from '../render/boardArt';
import { CanvasPen } from '../render/Pen';

export interface Finished {
  readonly puzzle: PuzzleRef;
  readonly path: readonly Cell[];
  readonly stars: number;
  /** Days in a row, for a daily puzzle. */
  readonly streak: number;
}

/** Describes a finished puzzle for the shared result card. */
export function shareCard({ puzzle, path, stars, streak }: Finished): ResultCard {
  const level = resolveLevel(puzzle);
  const board = Board.fromLevel(level);
  const moves = path.length - 1;
  const daily = puzzle.kind === 'daily';
  return {
    game: 'TRACETTO',
    puzzle: daily ? t('dailyShort', { date: dailyDate(puzzle) }) : puzzleTitle(puzzle),
    verdict: t(moves <= level.par ? 'perfect' : 'completed'),
    figures: t('cardFigures', { moves, par: level.par }),
    stars,
    maxStars: 3,
    ...(daily && streak > 1 ? { note: t('cardStreak', { n: streak }) } : {}),
    titleFont: FONT_FAMILY,
    draw: (context, area) => {
      const pen = new CanvasPen(context);
      // Daily puzzles are the same for everyone, so their card shows the board without the answer.
      if (daily) drawPuzzle(pen, new BoardGeometry(board, area, 'left'), 2);
      else drawSolvedLine(pen, new BoardGeometry(board, BoardGeometry.areaForPath(board, path, area, 190), 'left'), path);
    },
  };
}
