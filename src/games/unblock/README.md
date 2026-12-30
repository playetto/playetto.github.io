# NUDGETTO

**Make Room. Find the Way.** The fourth game on the platform. How to run and test it is in the [main README](../../../README.md).

Slide the blocks aside until the orange one can leave the board. 30 levels in six chapters, in English and Traditional Chinese.

## Rules

1. The board has 6 × 6 cells. Every block is a straight piece of 2 or 3 cells.
2. A wide block slides left and right, a tall one up and down. Blocks never turn, overlap or pass through each other.
3. Sliding one block to another place is one move, over any number of cells. Putting it back where it was, under the same finger, is none.
4. The level is finished when the orange block leaves through the exit, at the right end of its row. Once it touches the exit it slides out by itself, in the same move.

The solver, the counter and the stars all use the same meaning of a move.

## Controls

- **Touch or mouse:** drag a block. It follows the finger along its own line, stops at whatever is in the way, and snaps to the nearest cell when let go.
- **Keyboard:** Tab chooses a block, the arrow keys slide it, Enter puts it down, Esc puts it back. `U` undoes, `H` gives a hint, `R` restarts.
- **Undo** takes back one move at a time, all the way to the start.
- **Hint** marks one block and where it goes, never more. On the level's own solution it is that solution's next move. From anywhere else the solver finds a new shortest way, so a hint always helps. No board can be spoiled: every move can be taken back by sliding.

## Scoring

| Stars | Moves |
| --- | --- |
| 3 | the minimum |
| 2 | 1 to 3 more |
| 1 | any finish |

The allowance for two stars is `TWO_STARS_WITHIN` in `config/scoring.ts`. A level can set its own with `twoStarsWithin`.

## Solver

`core/solver.ts` is a breadth-first search over positions, so the first way out it finds is a shortest one. A position is written as one number with a digit for the place of each block. Blocks on one line can never swap, so no two numbers mean the same picture of the board and nothing is looked at twice. The largest level has about 50 000 positions, and a hint takes a few hundredths of a second.

## Levels

All levels are in `data/levels.ts`, drawn as they look: a letter for each block, `X` for the target, dots for empty cells.

```ts
{
  id: 'unblock-031',
  layout: ['....AA', '....B.', 'XX.CB.', '...CDD', '...C..', '......'],
  solution: 'A-2 B-1 C+1 X>',
  tip: { en: '…', zh: '…' },
}
```

"A-2" slides block A two cells left or up, "C+1" block C one cell right or down, and "X>" takes the target out. The length of the solution is the level's minimum.

`npm run levels:unblock` checks every level and writes the [validation report](../../../docs/NUDGETTO-LEVELS.md), in a few seconds. For a new level, write any solution, run it, and the report gives the true minimum. It fails if a board is not proper, a minimum is wrong, a block is not needed, or two levels are alike.

An `id` is what progress is saved under. Never change or reuse one. Levels can be reordered.

The first five levels were drawn by hand. The others came out of a search through random boards, which took each board's hardest position and removed every block that did not matter. They were chosen for a steady climb, from 6 moves to 39, and to differ from each other.

## Structure

```
index.ts     What the platform knows: title, cover, level ids, personal bests
game.ts      Launch and shut down
navigation   Which screen belongs to which address
core/        Rules, solver, notation, hints and one level being played. No screen, no DOM
data/        The levels
render/      Blocks as SVG, and the board that is dragged
screens/     Start, levels, play, result, records, settings
audio/       Ceramic sounds, synthesised
config/      Colors and stars
```

Best results, unlocking, screens and addresses come from `src/shared/game/`, as in SORTETTO and WOBBLETTO. `npm run art:unblock` redraws the wordmark and the cover.

Color tells how a block moves: lavender and blue go sideways, sand and sage up and down. Lavender and sand are two cells long, blue and sage three.

## Settings

Sound effects belong to this game. The language belongs to the whole platform. There is no music.
