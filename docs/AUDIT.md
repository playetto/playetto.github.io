# Technical audit: TRACETTO v0.2.0

Made before any change. The audited source is tagged `one-line-v0.2.0` and is byte-for-byte what the live build was made from.

## What is there

| Area | Finding |
| --- | --- |
| Framework | Phaser 3.90 (canvas renderer), TypeScript 5.9, Vite 7. No UI framework |
| Tests | Vitest (218), Playwright touch tests (76 on five screen sizes) |
| Entry point | `src/main.ts` creates one full-window `Phaser.Game` as soon as the page loads |
| Screens | Five Phaser scenes: Home, Levels, Game, Complete, Settings (an overlay) |
| Rules | `src/core/`, free of Phaser and the DOM: board, validator, path, drag tracer, solver, hints, daily |
| Levels | 30 in six chapters, `src/data/levels.ts`. All solvable, every par exact |
| Saving | `localStorage`, one key `one-line:save`, version 1: `levels` (stars, best moves, completions, by permanent level id), `sound`, `music`, `language`. Daily results are in `levels` too, as `daily-YYYY-MM-DD` |
| Design system | Six-colour palette, Schibsted Grotesk and Noto Sans TC, `config/theme.ts`, canvas controls in `ui/` |
| Languages | English and Traditional Chinese, `src/i18n/` |
| Routing | None |

Level ids do not follow level order: `level-005` is level 15 and `level-015` is level 5. Records are filed by id, so ids must never change.

## What stands in the way of a platform

| # | Limitation | Risk | Decision |
| --- | --- | --- | --- |
| 1 | The page is the game: it starts on load, and the page body is locked for touch | No room for a homepage | The platform owns the page. A game gets a container when launched |
| 2 | No way to stop the game. Window listeners for resize and audio are never removed | Leaks, or two games at once | Add a proper shutdown. One launcher that allows one game at a time |
| 3 | No routing. The browser's back button leaves the page | Lost puzzles | Hash routes for every screen |
| 4 | One save key mixes records, sound settings and language | Games would share state | One document per game, plus one for the platform |
| 5 | **A damaged save is read as empty, and the next win overwrites it** | Data loss | Keep a copy of anything unreadable before writing |
| 6 | Language, fonts and the audio connection live inside the game | Every game would copy them | Move to `shared/` |
| 7 | Phaser (1.2 MB, 330 KB compressed) loads before anything shows | Slow homepage | Load a game only when it is opened |
| 8 | The level screen fits 30 levels | Growth of TRACETTO only | Out of scope, unchanged |

## What will not change

The rules, all 30 level maps, par, star thresholds, hints, the daily generator, drawing and sound. `tests/fixtures/one-line-levels-v0.2.0.json` is a copy of the levels taken from the baseline, and a test compares against it.

Phaser 4 is available. It is a breaking upgrade with no benefit here, so the project stays on 3.90.
