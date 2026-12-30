# SORTETTO

**Everything in Its Place.** The second game on the platform. How to run and test it is in the [main README](../../../README.md).

Move balls between glass tubes until every tube holds four of one color or nothing. 30 levels in six chapters, in English and Traditional Chinese.

## Rules

1. A tube holds four balls.
2. Tap a tube to lift its top ball, tap another to drop it in. Every move takes exactly one ball.
3. A ball goes into an empty tube, or onto a ball of its own color, if there is room.
4. A level is finished when every tube is either empty or holds four balls of one color.

In the code a tube is an array from the bottom up, so its last element is the top ball.

## Controls

- **Touch or mouse:** tap a tube, then another. Tap the lifted tube again to put the ball back.
- **Keyboard:** `1` to `8` choose a tube, `U` undoes, `H` gives a hint, `R` restarts, `Esc` puts the ball back. Tab and Enter work too.
- **Undo** goes back one move at a time to exactly the position before, and gives the move back.
- **Hint** marks one ball and the place it goes to. It is the first move of a shortest solution from where you are. If the level can no longer be finished, it says how many moves to undo.
- **Quick fingers:** taps are never queued. A tap while a ball is in the air lands that ball at once and then counts. The second half of a double tap is ignored.

## Scoring

| Stars | Moves |
| --- | --- |
| 3 | par or fewer |
| 2 | up to par + 3 |
| 1 | any finish |

`par` is written in each level. It is the shortest solution, proved by the solver, plus an allowance for length: none in chapters 1 to 3, one move in 4 and 5, two in 6. The allowance comes from simulated players who think two moves ahead: with it, at least a third of them reach par in every level. A level can set its own limit for two stars with `twoStarsWithin`; the usual one is in `config/scoring.ts`.

## Levels

All levels are written out in `data/levels.ts`, so each one is the same every time. The [validation report](../../../docs/SORTETTO-LEVELS.md) lists them all.

```ts
{ id: 'sort-031', shortest: 14, par: 15, tubes: ['TBSM', 'MSBT', 'BTMS', 'SMTB', '', ''], tip: { en: '…', zh: '…' } }
```

Letters are balls from the bottom up: `T` terracotta, `G` sage, `B` butter, `S` sand, `M` mist blue, `R` dusty rose.

- `npx tsx scripts/find-sort-it-levels.ts 5 19` looks for levels with 5 colors and a shortest solution of 19 moves, and lists them from easy to hard.
- `npm run levels:sort-it` checks every level, proves the shortest solutions and writes the report. It fails if anything is wrong.
- An `id` is what progress is saved under. Never change or reuse one. Levels can be reordered.

## Structure

```
index.ts     What the platform knows: title, cover, level ids, personal bests
game.ts      Launch and shut down
navigation   Which screen belongs to which address
core/        Rules, game state, solver, simulated players. No screen, no DOM
data/        The levels
render/      Tubes and balls as SVG, the layout, the animated board
screens/     Start, levels, play, result, records, settings
audio/       Glass sounds, synthesised
storage/     Best results and unlocking, on top of the platform's saved progress
```

It is drawn with SVG and the browser's own animation, without Phaser, so it opens quickly and each tube is a real button for the keyboard and for screen readers. Every picture of a tube, on the board, the cover or a shared card, comes from `render/art.ts`. `npm run art:sort-it` redraws the wordmark and the cover.

## Settings

Sound effects and symbols on the balls belong to this game. The language belongs to the whole platform. Symbols give each color its own shape, for players who cannot tell all six apart. There is no music.
