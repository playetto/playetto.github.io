# Architecture

## Who does what

The **platform** owns the page, the address bar and the saved data. A **game** owns everything inside the container it is given. They meet in `src/games/types.ts` and nowhere else.

```
address  ->  Router  ->  App  ->  a platform page (plain HTML)
                              ->  GameLauncher  ->  game.load()  ->  launch(host)  ->  show(screen)
```

- The homepage is HTML and CSS. A game's code, Phaser included, is downloaded when the game is opened. The other games do not use Phaser and do not load it.
- `GameLauncher` keeps one session. Opening the open game changes its screen, opening another closes the first.
- Leaving a game destroys it: scenes, canvas, listeners and sound.

## Adding a game

1. Create `src/games/<id>/index.ts` and a square `cover.svg`. Export a `ComingSoonGame` to announce it.
2. Add it to the list in `src/games/registry.ts`.
3. When it is ready, change it to a `ReleasedGame`: `status: 'released'`, its `levelIds`, `starsPerLevel`, `isRecord`, `bests`, and `load`, which imports a file exporting `launch(host)`.

The homepage, totals, addresses and saved data follow from that. A game that is not released has no `load`, so the compiler rejects any attempt to open it.

`launch` receives a `GameHost`: the container, this game's own progress, `navigate` for its screens, `exit`, and a draft that belongs to the current history entry. It returns `show` and `destroy`. A game can use any technology and look, and uses the brand's colours and fonts only if it wants to. It writes its name on the platform in `titleFont`, if it has one.

### Shared parts for games

`src/shared/game/` holds what SORTETTO, WOBBLETTO and NUDGETTO would otherwise each write: best results with unlocking (`LevelProgress`), the change of screens and their addresses (`Navigator`), and a few building blocks for screens. A game is free to use none of it, as TRACETTO does.

## Addresses

| Address | Shows |
| --- | --- |
| (none) | Homepage |
| `#games` | Homepage, at the library |
| `#daily`, `#progress`, `#preferences` | Daily challenge, My progress, settings |
| `#one-line` | TRACETTO's start screen |
| `#one-line-levels`, `#one-line-level-7`, `#one-line-daily`, `#one-line-options` | Its screens |
| `#sort-it`, `#sort-it-levels`, `#sort-it-level-7`, `#sort-it-records`, `#sort-it-options` | SORTETTO |
| `#tilt`, `#tilt-levels`, `#tilt-level-7`, `#tilt-records`, `#tilt-options` | WOBBLETTO |
| `#unblock`, `#unblock-levels`, `#unblock-level-7`, `#unblock-records`, `#unblock-options` | NUDGETTO |

Unknown addresses go to the homepage, announced games to the library, and locked levels to the level list.

Each history entry remembers the steps behind it. Going to a screen that is already behind goes back to it, and a finished puzzle is replaced by the next, so the back button never walks through a pile of old levels. A half-drawn line, a half-sorted rack, or the tilts or moves made so far are kept with the history entry: back, forward and reload return to them, while opening the level from the menu starts fresh.

## Daily challenge

Everything about days is in `src/shared/daily/`.

- **What a day is.** The calendar day where the player is, from local midnight to local midnight, written as `YYYY-MM-DD`. Days are counted on that text and never in hours, so daylight saving cannot skip or repeat one.
- **Which puzzle.** The date alone decides. It picks a game from those with a `daily` entry, and the game builds its puzzle from the same date. The same date gives the same board on every device and in every time zone. A test holds two released days fixed, so the generator cannot change by accident.
- **A new game with a daily puzzle** states the day it joins, in `since`. Days before that keep the challenge they had.
- **Stamps.** One for each day solved. No counter is stored: a stamp is the existence of that day's record, filed under `daily-<date>`. Solving a day again can improve the record, and there is no second record to add. Streaks are worked out from the same records.
- **Midnight.** `dayClock` notices the change while the page is open, and again when it returns from the background. Pages redraw. In a game, an untouched daily board becomes the new day's, and one already started can be finished and counts for its own day.

There is no server, so the date is the device's own. Changing the device's clock changes the puzzle.

## Platform figures

`ProgressService.overview()` gives released games, levels completed, and the completion rate, which is levels completed out of the levels in released games. Announced games are never passed to the service, so they cannot enter any of them. Daily puzzles are counted as stamps, not as levels.

## Sharing

A game describes its result as a `ResultCard`: game, puzzle, verdict, figures, stars and a function that draws its picture. `src/shared/share/` lays out the card, signs it with the PLAYETTO logo, and offers the phone's share sheet with the picture, or with the words where pictures are not taken. Copying the words is always there as the fallback. Set `VITE_SHARE_URL` to add a link.

## Saved data

`localStorage`, one document per game, so no game can overwrite another:

| Key | Contents |
| --- | --- |
| `puzzles:game:one-line` | `{ schema, game, lastPlayed, records, settings }`, daily results included |
| `puzzles:game:sort-it` | The same for SORTETTO. Its settings also hold the level opened last |
| `puzzles:game:tilt` | The same for WOBBLETTO. `bestMoves` counts tilts |
| `puzzles:game:unblock` | The same for NUDGETTO |
| `puzzles:preferences` | `{ schema, language }` |
| `one-line:save` | TRACETTO's save from before the platform. Read once, never written |

`records` holds one entry per cleared level, filed by level id. Totals such as "30 of 30" are always counted from the records, never stored, so they cannot disagree. Announced games have no document until they are released.

**Migration.** The first visit copies every record, the sound settings and the language from `one-line:save`, writes the new document and reads it back. The old save is left as it is. If anything could not be brought over, the player sees a notice under My progress. If the write failed, it is tried again next time.

**Safety.** `shared/storage/VersionedDocument.ts` applies to every document:

- Unreadable data is copied to `<key>:damaged` before anything is written.
- Good records in a partly damaged document are kept.
- A document from a newer version is never overwritten.
- Each save starts from the newest stored copy, so two tabs do not undo each other.
- Where storage is blocked or full, progress lasts for the session and the player is told.

**Changing the format.** Raise `schema` and add a step to `upgrades` that turns the previous version into the new one.

## Statistics

`src/platform/services/Statistics.ts` is the only file that speaks to another server. On `playetto.github.io`, and nowhere else, it tells GoatCounter when PLAYETTO is opened (`/`), when a game is opened (`/sortetto`) and when a level is won (`sortetto-level-07`, numbered as players see them, or `tracetto-daily`). It is a plain request without cookies, so no code from outside runs in the page. A copy published elsewhere needs its own address and counter there, or none.

## Not built yet

- Achievements. There is no empty folder for them.

## Where records are kept

The browser's storage is the first copy. Inside Claude it is thrown away whenever the app starts over ([DATA-LOSS.md](DATA-LOSS.md)), so `AccountSync` keeps a second copy in the artifact's database, under `data/users/<player>/<game>`. It reads first and joins, and never replaces: the best stars, the fewest moves, for every level. Games know nothing about it.

The artifact must declare the `db` and `user` capabilities. Anywhere else there is no account, and the browser is used alone. The settings page shows where records are, and offers a backup as text.
