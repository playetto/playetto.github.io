# WOBBLETTO

**Find Your Balance.** The third game on the platform. How to run and test it is in the [main README](../../../README.md).

Tilt platforms and let gravity bring a ball to every cup. 30 levels in six chapters, in English and Traditional Chinese.

## Rules

1. Drag one end of a yellow platform up or down. Let go, and it turns there.
2. Everything else is physics: balls roll, fall, bounce and push. Nobody can move a ball by hand.
3. The board comes to rest before the next tilt counts. A tilt made earlier skips to the end of the run.
4. A level is finished when every cup holds a ball. Any ball will do.
5. A ball that falls off the board is put back, and the tilt that lost it does not count.

| Piece | What it does | From level |
| --- | --- | --- |
| Yellow platform | Turns when you turn it, up to 30° to either side | 1 |
| Sand-coloured bar | Stands still | 2 |
| Rim on a platform | Holds a ball back | 4 |
| Post | Balls bounce off it | 11 |
| White seesaw | Swings under the weight on it | 21 |
| Dark ball | Three times as dense and wider than a cup: a helper. It may fall off | 24 |

## Controls

- **Touch or mouse:** drag a platform by either end. The outline shows where it will go, with the angle. Further from the pivot, the finger is more precise.
- **Keyboard:** Tab chooses a platform, the arrow keys turn it, Enter lets go, Esc cancels. `U` undoes, `H` gives a hint, `R` restarts.
- **Undo** goes back to exactly the board before, and gives the tilt back.
- **Hint** shows one tilt of the known solution, leaving out what is already right. If that solution cannot be reached from here, it says how many tilts to undo.

## Scoring

| Stars | Tilts |
| --- | --- |
| 3 | par or fewer |
| 2 | up to par + 2 |
| 1 | any finish |

`par` is the length of the level's solution. A search over every platform, every order and every notch found nothing shorter, so three stars mean the fewest tilts there are. Time, bounces and exact angles do not count.

## Physics

The simulation is [planck.js](https://github.com/piqnt/planck.js), a port of Box2D (MIT licence). Matter.js was the other candidate. planck has continuous collision, so a fast ball cannot pass through a thin plank, real joints for the seesaws, and stable stacking. Everything about it is in `physics/`:

- **Always the same result.** A tilt is simulated in full the moment it is made, about 10 ms for a few seconds of motion, in fixed steps of 1/120 second. The screen then plays the recording. A slow phone shows fewer frames of the same run and never a different one.
- **On every device.** Browsers may differ in the last digit of `Math.sin`, `cos` and `atan2`, and a bounce makes that grow. `exactMath.ts` replaces the three, for the engine only, with versions built from arithmetic that all browsers must do alike. A test compares every position in every frame of every solution.
- **Clean starts.** Platforms turn in notches of 2°, and every run starts from a board at rest, rounded. Undo and doing the same again gives the same.

`PHYSICS` in `simulate.ts` holds gravity, friction, bounce and sizes. Changing any of them changes every level.

## Levels

All levels are written out in `data/levels.ts`. The board is 10 wide and 13 high, y points down, and `at`, `to` and `max` count notches of 2°, positive with the right side down. The [validation report](../../../docs/WOBBLETTO-LEVELS.md) lists them all.

```ts
{
  id: 'tilt-031',
  scene: { balls: [{ x: 3, y: 2.43 }], platforms: [{ x: 3, y: 3, half: 1.8, rim: 'left' }], cups: [{ x: 7, y: 9 }] },
  solution: [{ platform: 0, to: 8 }],
  tip: { en: '…', zh: '…' },
}
```

- `npx tsx scripts/solve-tilt-level.ts 31` lists the shortest solutions, those with the most room for error first.
- `npm run levels:tilt` plays every solution, searches for shorter ones and writes the report. It takes about five minutes and fails if anything is wrong.
- An `id` is what progress is saved under. Never change or reuse one. Levels can be reordered.

## Structure

```
index.ts     What the platform knows: title, cover, level ids, personal bests
game.ts      Launch and shut down
navigation   Which screen belongs to which address
physics/     The engine, one run of the board, the search for solutions. No screen, no DOM
core/        One level being played, and hints
data/        The levels
render/      Pieces as SVG, the board that is dragged and plays runs
screens/     Start, levels, play, result, records, settings
audio/       Wood and felt sounds, synthesised
```

Best results, unlocking, screens and addresses work the same way as in SORTETTO and share their code with it, in `src/shared/game/`. `npm run art:tilt` redraws the wordmark.

## Settings

Sound effects belong to this game. The language belongs to the whole platform. There is no music.
