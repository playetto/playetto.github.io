import { writeFile } from 'node:fs/promises';
import { read } from '../src/games/unblock/core/notation';
import { applyMove, boardOf, draw, isSolved, movesFrom, type Board, OUT, problemsOf, reachOf, SIZE, startOf, targetOf } from '../src/games/unblock/core/rules';
import { keyOf, solve } from '../src/games/unblock/core/solver';
import { chapterOf, LEVELS, minimumOf } from '../src/games/unblock/data/levels';

/**
 * Checks every level of NUDGETTO and writes the report: `npm run levels:unblock`. The minimum is worked out
 * twice, by the solver the game uses and by a plain search written here on nothing but the rules.
 */

/** The fewest moves, one round of moves after another. Slower than the game's solver, and shares no search code with it. */
function fewest(board: Board): number | null {
  let round = [startOf(board)];
  const seen = new Set(round.map((position) => draw(board, position).join('')));
  for (let moves = 1; round.length > 0; moves++) {
    const next: typeof round = [];
    for (const position of round) {
      for (const move of movesFrom(board, position)) {
        const after = applyMove(position, move);
        if (isSolved(after)) return moves;
        const picture = draw(board, after).join('');
        if (!seen.has(picture)) {
          seen.add(picture);
          next.push(after);
        }
      }
    }
    round = next;
  }
  return null;
}

const rows = [];
const layouts = new Map<string, string>();
for (const [i, level] of LEVELS.entries()) {
  const problems = problemsOf(level.layout);
  const row = { level: level.id, chapter: chapterOf(i).name.en, board: `${level.layout.length} x ${level.layout[0]!.length}`, blocks: 0, 'empty cells': 0, 'exit row': 0, minimum: 0, 'blocks moved': 0, positions: 0, solution: level.solution, status: '' };
  if (problems.length === 0) {
    const board = boardOf(level.layout);
    const start = startOf(board);
    const minimum = minimumOf(level);
    // Drawn from the blocks, the board must look like the layout. Overlaps or lost cells would show.
    if (draw(board, start).join('') !== level.layout.join('')) problems.push('blocks overlap or are cut off');
    if (isSolved(start) || reachOf(board, start, 0).max === OUT) problems.push('the way is already clear at the start');
    const solution = solve(board, start);
    if (solution.status !== 'solved') problems.push('no solution');
    else if (solution.moves.length !== minimum) problems.push(`the minimum is ${solution.moves.length}, not ${minimum}`);
    const checked = fewest(board);
    if (checked !== minimum) problems.push(`the second search says ${checked}`);
    let position = start;
    const moves = read(board, level.solution);
    for (const [k, move] of moves.entries()) {
      position = applyMove(position, move);
      if (isSolved(position) !== (k === moves.length - 1)) problems.push('the saved solution does not end at the exit');
    }
    // A block that could be left out without making the level easier is only in the way of the eye.
    for (const { id } of board.blocks.slice(1)) {
      const without = boardOf(level.layout.map((line) => line.replace(new RegExp(id, 'g'), '.')));
      const easier = solve(without, startOf(without));
      if (easier.status !== 'solved' || easier.moves.length >= minimum) problems.push(`block ${id} is not needed`);
    }
    const twin = layouts.get(level.layout.join('')) ?? layouts.get([...level.layout].reverse().join(''));
    if (twin) problems.push(`the same as ${twin}`);
    layouts.set(level.layout.join(''), level.id);
    Object.assign(row, { blocks: board.blocks.length, 'empty cells': SIZE * SIZE - board.blocks.reduce((sum, { length }) => sum + length, 0), 'exit row': targetOf(board).line + 1, minimum, 'blocks moved': new Set(moves.map(({ block }) => block)).size, positions: reachable(board) });
  }
  row.status = problems.length === 0 ? 'valid' : problems.join('; ');
  rows.push(row);
  console.log(Object.values(row).join(' | '));
}

/** How many different positions the level has. */
function reachable(board: Board): number {
  const seen = new Set([keyOf(startOf(board))]);
  const queue = [startOf(board)];
  for (const position of queue) {
    for (const move of movesFrom(board, position)) {
      const after = applyMove(position, move);
      if (isSolved(after) || seen.has(keyOf(after))) continue;
      seen.add(keyOf(after));
      queue.push(after);
    }
  }
  return seen.size;
}

const valid = rows.filter(({ status }) => status === 'valid').length;
const columns = Object.keys(rows[0]!) as (keyof (typeof rows)[number])[];
const line = (cells: readonly unknown[]): string => `| ${cells.join(' | ')} |`;
await writeFile(
  'docs/NUDGETTO-LEVELS.md',
  `# NUDGETTO level validation report

Made by \`npm run levels:unblock\`. ${valid} of ${rows.length} levels are valid.

For a level to be valid:

1. The board is 6 x 6, every block is one straight piece of 2 or 3 cells inside it, and none overlap.
2. The target lies in a row, and nothing that can never leave that row stands between it and the exit.
3. The way is not already clear at the start.
4. A solution exists. Its fewest moves were worked out twice, by the game's solver and by a separate, plainer search, and both agree with the level's minimum.
5. The saved solution, played move by move by the rules, takes the target out with its last move.
6. Every block is needed: leave any one out, and the level takes fewer moves.
7. No two levels are the same, or mirror images of each other.

A **move** is one block sliding to another place, over any number of cells. The way out is a move too. "A+2" slides block A two cells right or down, "B-1" one cell left or up, and "X>" takes the target out. **Positions** is how many different pictures of the board can be reached.

${line(columns)}
${line(columns.map(() => '---'))}
${rows.map((row) => line(columns.map((column) => row[column]))).join('\n')}

## The boards

\`\`\`
${Array.from({ length: Math.ceil(LEVELS.length / 5) }, (_, k) => {
  const five = LEVELS.slice(k * 5, k * 5 + 5);
  return [five.map(({ id }) => id.slice(-3).padEnd(8)).join(''), ...Array.from({ length: SIZE }, (_, r) => five.map(({ layout }) => layout[r]!.padEnd(8)).join(''))].map((text) => text.trimEnd()).join('\n');
}).join('\n\n')}
\`\`\`
`,
);
console.log(`${valid} of ${rows.length} valid`);
if (valid < rows.length) process.exitCode = 1;
