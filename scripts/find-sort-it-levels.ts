import { applyMove, isSolved, type Position } from '../src/games/sort-it/core/rules';
import { playtest } from '../src/games/sort-it/core/playtest';
import { faultsOf, shapeOf, solve } from '../src/games/sort-it/core/solver';

/**
 * Looks for new levels. Deals balls from a fixed seed and throws out everything that is faulty, cannot
 * be solved, or is a copy in disguise. Lists the rest from easy to hard.
 *
 *   npx tsx scripts/find-sort-it-levels.ts <colours> <shortest solution> [empty tubes] [seed] [seconds]
 */
const [colours = 4, wanted = 14, empty = 2, startSeed = 1, seconds = 20] = process.argv.slice(2).map(Number);
let seed = startSeed;
const random = (): number => (seed = (seed * 48271) % 2147483647) / 2147483647;

const found = new Map<string, Position>();
const tally = { dealt: 0, faulty: 0, unsolvable: 0, otherLength: 0 };
for (const until = Date.now() + seconds * 1000; Date.now() < until && found.size < 60; ) {
  tally.dealt++;
  const balls = Array.from({ length: colours * 4 }, (_, i) => i % colours);
  for (let i = balls.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [balls[i], balls[j]] = [balls[j]!, balls[i]!];
  }
  const position: Position = [...Array.from({ length: colours }, (_, i) => balls.slice(i * 4, i * 4 + 4)), ...Array.from({ length: empty }, () => [])];
  if (faultsOf(position).length > 0) tally.faulty++;
  else {
    const solution = solve(position);
    if (solution.status !== 'solved') tally.unsolvable++;
    else if (solution.moves.length !== wanted) tally.otherLength++;
    else if (!isSolved(solution.moves.reduce(applyMove, position))) throw new Error('the solver is wrong');
    else found.set(shapeOf(position), position);
  }
}
console.log(JSON.stringify({ colours, wanted, empty, ...tally, found: found.size }));
const rows = [...found.values()].map((position) => ({
  position,
  test: playtest(position, 120),
  pairs: position.reduce((sum, tube) => sum + tube.filter((ball, i) => i > 0 && ball === tube[i - 1]).length, 0),
}));
for (const { position, test, pairs } of rows.sort((a, b) => a.test.difficulty - b.test.difficulty)) {
  console.log(`difficulty ${test.difficulty.toFixed(1)}  dead ends ${test.deadEnds.toFixed(2)}  pairs ${pairs}  ${JSON.stringify(position)}`);
}
