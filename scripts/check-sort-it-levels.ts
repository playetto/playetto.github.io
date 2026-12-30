import { writeFile } from 'node:fs/promises';
import { applyMove, checkMove, isSolved, type Position } from '../src/games/sort-it/core/rules';
import { playtest } from '../src/games/sort-it/core/playtest';
import { faultsOf, shapeOf, solve } from '../src/games/sort-it/core/solver';
import { chapterOf, LEVELS } from '../src/games/sort-it/data/levels';
import { positionOf } from '../src/games/sort-it/data/position';

/**
 * Checks every level of SORTETTO and writes the validation report: `npm run levels:sort-it`.
 * Fails if any level has a fault, cannot be solved, is a copy, or states a wrong shortest solution.
 */
const shapes = new Map<string, string>();
let hardest = 0;
const rows = LEVELS.map((level) => {
  const start = positionOf(level);
  const problems = faultsOf(start);
  const solution = solve(start);
  let moves: number | null = null;
  if (solution.status !== 'solved') problems.push(`solution ${solution.status}`);
  else {
    moves = solution.moves.length;
    let position: Position = start;
    for (const move of solution.moves) {
      if (checkMove(position, move) !== null) problems.push('the solution breaks a rule');
      position = applyMove(position, move);
    }
    if (!isSolved(position)) problems.push('the solution does not finish');
    if (moves !== level.shortest) problems.push(`shortest should be ${moves}`);
    if (level.par < moves) problems.push('par cannot be reached');
  }
  const twin = shapes.get(shapeOf(start));
  if (twin) problems.push(`same puzzle as ${twin}`);
  shapes.set(shapeOf(start), level.id);
  const test = moves === null ? null : playtest(start);
  if (test && test.difficulty < hardest) problems.push('easier than the level before');
  hardest = Math.max(hardest, test?.difficulty ?? 0);
  return {
    level: level.id,
    chapter: chapterOf(LEVELS.indexOf(level)).name.en,
    colors: new Set(start.flat()).size,
    tubes: start.length,
    empty: start.filter((tube) => tube.length === 0).length,
    solution: moves === null ? 'none' : 'found',
    shortest: moves ?? '-',
    par: level.par,
    'dead ends': test ? `${Math.round(test.deadEnds * 100)}%` : '-',
    difficulty: test ? test.difficulty.toFixed(1) : '-',
    status: problems.length === 0 ? 'valid' : problems.join('; '),
  };
});

console.table(rows);
const columns = Object.keys(rows[0]!) as (keyof (typeof rows)[number])[];
const line = (cells: readonly unknown[]): string => `| ${cells.join(' | ')} |`;
const valid = rows.filter(({ status }) => status === 'valid').length;
await writeFile(
  'docs/SORTETTO-LEVELS.md',
  `# SORTETTO level validation report

Made by \`npm run levels:sort-it\`. ${valid} of ${rows.length} levels are valid.

A level is valid when it has exactly four balls of each color, no tube over four, no tube finished at the start, a proven solution that was played again move by move under the game's own rules, the right shortest length, and no twin elsewhere in the pack. It also has to be harder than the level before it.

- **Shortest** is proved: the solver is an exact search (A*), checked against an exhaustive one in the tests.
- **Par** is the most moves that earn three stars: the shortest solution, plus 1 in chapters 4 and 5, plus 2 in chapter 6. Two stars go up to par + 3.
- **Dead ends** is the share of 200 simulated hasty players who got into a position that cannot be finished.
- **Difficulty** is the shortest solution, plus 10 times the dead ends, plus the moves that simulated careful players waste on average.

${line(columns)}
${line(columns.map(() => '---'))}
${rows.map((row) => line(columns.map((column) => row[column]))).join('\n')}
`,
);
if (valid < rows.length) process.exitCode = 1;
