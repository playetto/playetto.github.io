import { writeFile } from 'node:fs/promises';
import { chapterOf, LEVELS, parOf } from '../src/games/tilt/data/levels';
import { Lab, leeway, search, wins } from '../src/games/tilt/physics/search';
import { restOf, simulate } from '../src/games/tilt/physics/simulate';
import { NOTCH } from '../src/games/tilt/physics/types';

/**
 * Plays every solution of WOBBLETTO, looks for shorter ones and writes the report: `npm run levels:tilt`.
 * Takes a few minutes. Fails if a level cannot be won, can be won with fewer tilts, or starts to move by itself.
 */
const only = process.argv[2]?.split(',').map(Number);
const rows = [];
for (const [i, level] of LEVELS.entries()) {
  if (only && !only.includes(i + 1)) continue;
  const { scene, solution } = level;
  const problems: string[] = [];
  const par = parOf(level);
  const quiet = simulate(scene, restOf(scene), null).rest;
  if (quiet.balls.some((ball, b) => ball.lost || Math.hypot(ball.x - scene.balls[b]!.x, ball.y - scene.balls[b]!.y) > 0.12)) problems.push('moves by itself');
  if (!wins(scene, solution)) problems.push('the solution does not win');
  for (let k = 1; k < par; k++) if (wins(scene, solution.slice(0, k))) problems.push('the solution is longer than it needs to be');
  // Every order of tilts, at every notch.
  const lab = new Lab(scene);
  const shorter = par > 1 ? search(scene, par - 1, { lab, grain: 1, stopAfter: 1 }) : { found: [], complete: true };
  if (shorter.found.length > 0) problems.push(`can be won with ${shorter.found[0]!.tilts.length}: ${JSON.stringify(shorter.found[0]!.tilts)}`);
  const room = leeway(scene, solution);
  rows.push({
    level: level.id,
    chapter: chapterOf(i).name.en,
    platforms: scene.platforms.length,
    balls: `${scene.balls.filter(({ kind }) => kind !== 'heavy').length}${scene.balls.some(({ kind }) => kind === 'heavy') ? ' + 1 heavy' : ''}`,
    'seesaws, posts, bars': [scene.seesaws, scene.pegs, scene.bars].map((list) => list?.length ?? 0).join(', '),
    solution: solution.map(({ platform, to }) => `P${platform + 1} to ${to * NOTCH}°`).join(', '),
    par,
    'room for error': room.map((notches) => `${notches * NOTCH}°`).join(', '),
    'shorter ways': par === 1 ? '-' : `none in ${lab.runs} runs`,
    status: problems.length === 0 ? 'valid' : problems.join('; '),
  });
  console.log(Object.values(rows.at(-1)!).join(' | '));
}
const valid = rows.filter(({ status }) => status === 'valid').length;
if (!only) {
  const columns = Object.keys(rows[0]!) as (keyof (typeof rows)[number])[];
  const line = (cells: readonly unknown[]): string => `| ${cells.join(' | ')} |`;
  await writeFile(
    'docs/WOBBLETTO-LEVELS.md',
    `# WOBBLETTO level validation report

Made by \`npm run levels:tilt\`. ${valid} of ${rows.length} levels are valid.

A level is valid when it stands still at the start, its solution wins in the game's own simulation, and no shorter solution was found. The simulation gives the same result in every browser engine tested (V8, Chromium, WebKit), to the last bit, so a solution that wins here wins there.

- **Par** is the number of tilts in the solution, and the most that earn three stars. Two more still earn two.
- **Room for error** is how far each tilt may be off, all in all, when the others are played as given.
- **Shorter ways** is the search for a solution with fewer tilts: every order, every platform, every ${NOTCH}°. Runs that could not differ are counted once.
- Platforms are numbered from 1 in the order of \`data/levels.ts\`. Positive angles have the right side down.

${line(columns)}
${line(columns.map(() => '---'))}
${rows.map((row) => line(columns.map((column) => row[column]))).join('\n')}
`,
  );
}
console.log(`${valid} of ${rows.length} valid`);
if (valid < rows.length) process.exitCode = 1;
