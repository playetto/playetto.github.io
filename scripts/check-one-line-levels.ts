import { Board } from '../src/games/one-line/core/Board';
import { analyseLevel, countShortest, planningRate } from '../src/games/one-line/core/solver';
import { LEVELS } from '../src/games/one-line/data/levels';

let failed = false;
const rows = LEVELS.map((level, index) => {
  const board = Board.fromLevel(level);
  const result = analyseLevel(board, 1, 1);
  const status = result.par === null ? 'UNSOLVABLE' : result.par === level.par ? 'ok' : `par should be ${result.par}`;
  if (status !== 'ok') failed = true;
  return {
    level: index + 1,
    grid: `${board.cols}x${board.rows}`,
    targets: board.targets.length,
    obstacles: board.obstacles.length,
    par: level.par,
    'par solutions': result.par === null ? 0 : countShortest(board, result.par),
    planning: result.par === null ? '-' : `${Math.round(planningRate(board) * 100)}%`,
    status,
  };
});

console.table(rows);
if (failed) process.exitCode = 1;
