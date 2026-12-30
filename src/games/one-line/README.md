# TRACETTO

**One Move. Clear All.** The first game on the platform, built with Phaser 3. How to run and test it is in the [main README](../../../README.md).

Draw one continuous line from the dot to the ring. Visit every yellow node. Never cross your own line or a stone block. 30 levels in six chapters, a new puzzle every day, in English and Traditional Chinese.

## Controls

- **Draw:** drag from the dot. Lift and carry on from the end of the line at any time.
- **Correct:** slide back the way you came, tap an earlier part of the line, or use Undo (hold to repeat).
- **Step:** tap a cell next to the end of the line.
- **Keyboard:** arrow keys draw, `Z` undoes, `R` restarts, `H` gives a hint.

## Rules and scoring

A **move** is one cell entered. Undoing a cell gives its move back, so the count is always the length of the line.
**Par** is the fewest moves that solve the level, proven by the solver.

| Stars | Moves |
| --- | --- |
| 3 | par or fewer |
| 2 | up to par + 2 |
| 1 | any finish |

Thresholds live in `config/scoring.ts`.

The ring stays closed until every node is on the line. A line that runs out of legal cells is reported as a dead end; it is never counted as a win.

Hints are free and always lead to a finish. A hint keeps your line if it can still be finished, even if it is longer than par, and otherwise backs it up to the last good cell.

## Add a level

Append an entry to a chapter in `data/levels.ts`:

```ts
{
  id: 'level-031', // permanent: saved progress uses it
  par: 14,
  tip: { en: 'One short line under the board.', zh: '棋盤下方的一句提示。' }, // optional
  map: [
    'S . o . .',
    '. # # . .',
    '. . o . o',
    '. . # # .',
    '. . . . E',
  ],
}
```

`S` start, `E` end, `o` target, `#` obstacle, `.` empty. Any rectangular size works; on phones, seven columns is a comfortable maximum. Run `npm run levels`: it reports an unsolvable map or a wrong par. The level screen fits six chapters of five without scrolling, so a longer pack will need a second page there.

Levels can be reordered freely. An `id` does not have to match the position, but never reuse one.

`planning` in that report is how often a simulated careful player, who avoids visible dead ends but goes for the nearest node first, still gets stuck. From chapter 2 on, each chapter climbs, and every chapter is harder on average than the one before.

## Languages, music and sound

The settings button is at the top right of every screen, including mid-puzzle.

- **Language:** shared with the platform. TRACETTO's own text is in `i18n/messages.ts`, both languages side by side.
- **Music:** written bar by bar while it plays (`audio/score.ts`), so there is no audio file and no loop point. It shares a key with the sound effects.
- **Sound effects:** also switch vibration on Android.

Browsers allow sound only after the first touch, so music begins then. It pauses when the game goes to the background.

## Structure

```
index.ts     What the platform knows: title, cover, level ids, how to read an old save
game.ts      Launch and shut down
navigation   Which scene belongs to which address
core/        Rules, with no Phaser and no DOM: board, validator, path, drag, solver, hints, daily
data/        The 30 levels in six chapters
scenes/      Home, Levels, Game, Complete, Settings
render/ ui/  Board drawing, controls
audio/       Music and sound effects, synthesised
storage/     What a result is worth, on top of the platform's saved progress
```

## Notes

- **Daily challenge:** generated on the device from the date, so it needs no server and everyone gets the same puzzle on the same local date. Each is built around a route drawn first, then solved to set par. Weekends use a 6x6 board. Its share picture leaves out the answer.
- **Share link:** set `VITE_SHARE_URL=https://your.site` in a `.env` file to add a link to shared results.
