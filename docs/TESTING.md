# Testing report: statistics (versions 1.4.2 and 1.4.3)

30 December 2026. 650 unit tests pass, and 228 browser tests of the platform, records, brand, daily challenge, desktop and statistics on every screen size. The tests of the four games' own rules in the browser were last run for 1.4.1. No game's code has changed since.

| Area | What was checked | Result |
| --- | --- | --- |
| Counting | On the public address, one count for opening PLAYETTO, one for the game, one for the win, numbered as players see the levels | Pass |
| Privacy | A count holds the name of what happened and nothing else. No cookie goes with it. No other file speaks to another server | Pass |
| Elsewhere | On any other address, nothing is sent | Pass |
| Blocked | With the counter blocked, the game plays and saves as before, without an error | Pass |
| Told (1.4.3) | The settings say in both languages that openings and wins are counted, on every screen size, and only where they are | Pass |

# Earlier: ready for the public (version 1.4.1)

30 December 2026. Everything passes: 646 unit tests and 598 browser tests. 20 browser tests are skipped on purpose, as before: runs through all 30 levels of a game play on one of the five phone and tablet sizes.

The games, their levels, rules and scores are unchanged.

| Area | What was checked | Result |
| --- | --- | --- |
| Texts | Every text a player can see, in both languages, with all level names and tips: suitable for children and parents | Pass |
| Privacy | No advertising, analytics, cookies or sign-up. The finished build, with every game opened, asks its own folder for files and nobody else. A test keeps it so | Pass |
| Files | No keys, accounts, private links, personal details or picture metadata in any file | Pass |
| Licences | Everything by others is listed with its full licence, in a file published with the game and inside the single-file version. A test compares the list with the packages in use | Pass |
| From a sub-folder | The finished build at `/playetto/`, as GitHub Pages serves it: every address opens, no file is missing | Pass |
| Records there | A level won by touch in each game is still there after the page is loaded again, for TRACETTO also after the browser was closed | Pass |
| Backups | Every backup made so far is accepted | Pass |
| Publishing | The workflow was checked for mistakes with actionlint. It has not run on GitHub yet | Open |

# Earlier: NUDGETTO (version 1.3.0)

29 December 2026. Everything passes: 640 unit tests and 598 browser tests. 20 browser tests are skipped on purpose: the runs through all 30 levels of a game, and the comparison of WOBBLETTO's physics, play on one of the five phone and tablet sizes.

## NUDGETTO

| Area | What was checked | Result |
| --- | --- | --- |
| Levels | All 30: 6 x 6, blocks straight, inside and apart, exit possible, not clear at the start, solution plays by the rules and ends at the exit, every block needed, no copies. See [NUDGETTO-LEVELS.md](NUDGETTO-LEVELS.md) | Pass |
| Minimum moves | Worked out twice for every level, by the game's solver and by a separate search that shares no search code with it. Both agree | Pass |
| All 30 by touch | Won one after another from level 1, three stars each, ending at 30 of 30. Level 30, 39 moves, on all five sizes | Pass |
| WebKit | The finished page in WebKitGTK, the engine family of the iPhone: all 30 levels, 456 moves, three stars each | Pass |
| Direction | Wide blocks only sideways, tall ones only up and down, a slanting finger moves a block along its line only | Pass |
| Collisions | A block stops at its neighbour however far or fast the finger goes. 20 000 random moves never overlap anything | Pass |
| Snapping | To the nearest cell. Less than half a cell, there and back, and taps are no moves. Any distance is one move | Pass |
| Exit | Out as soon as it touches the exit, in the same move. Not before | Pass |
| Undo and restart | Exactly the board before, one move at a time, also while a block is still sliding or held | Pass |
| Quick hands | Moves without any pause, two fingers on two blocks, a cancelled touch: counter and board always agree | Pass |
| Hints | One move at a time, moving nothing. Alone they win every level in the minimum. After 25 random moves they still find a shortest way | Pass |
| Stars and records | 3, 2 and 1 star at the edges, better results replace worse ones, worse ones change nothing | Pass |
| Saving | After closing the page, with browser storage emptied at every load, and the moment a level is won. A level half done survives settings, back, forward and reload | Pass |
| Locked levels | Closed to taps and to typed addresses | Pass |
| Screens | All six on five sizes in both languages: nothing cut off, all buttons and blocks at least 44 px | Pass |
| Also | Share picture and text, sound setting, reduced motion, mouse, keyboard | Pass |
| Independence | Playing it touches no other game's save. Only one game runs at a time | Pass |

## Platform, TRACETTO, SORTETTO and WOBBLETTO, run again

No file of the other games, the shared code or the brand was changed. The platform has one new style rule: on phones under 353 px wide, the category line on the cards is set a little smaller, so that "Sliding block puzzle" stays on one line. The Chinese font has a few more characters. Tests that counted three games and 90 levels now count four and 120.

Three tests of SORTETTO and WOBBLETTO failed at first. The test's finger came down within 5 milliseconds of a new level, before the board was laid out, which no person can do. The helpers now wait for the board, and the tests pass. The games themselves needed no change.

## Found and fixed

- A block that was still sliding could only be picked up where it was going, not where it was seen.
- The arrows at the exit showed through behind the target on the result picture.

## Not tested

- Real phones, by me.
- How the sounds sound.
- Real players. The minimum is proved, how hard a level feels is not.

# Earlier: WOBBLETTO (version 1.2.0)

25 December 2026. Everything passes: 527 unit tests and 481 browser tests. 16 browser tests are skipped on purpose: the runs through all 30 levels of a game, and the comparison of the physics, play on one of the five phone and tablet sizes.

## WOBBLETTO

| Area | What was checked | Result |
| --- | --- | --- |
| Levels | All 30: nothing moves before the first tilt, the solution wins and only with its last tilt, every piece is on the board, each mechanic appears first in its own chapter with a word about it. See [WOBBLETTO-LEVELS.md](WOBBLETTO-LEVELS.md) | Pass |
| Fewest tilts | A search over every platform, every order and every notch of 2° finds nothing shorter than par in any level | Pass |
| Room for error | The narrowest window in any level is 6°, three notches | Pass |
| Same physics everywhere | 204 runs, 767 seconds of motion, every position in every frame: identical to the last bit in Node, Chromium and WebKitGTK, the engine family of the iPhone. All 30 solutions win in each | Pass |
| Gravity and motion | Free fall, rolling with spin, faster when steeper, further with a longer run, smooth turning of platforms | Pass |
| Collisions | Bounce, posts, rims, bars, seesaws up to their limit, no passing through a thin bar after a fall of three board heights | Pass |
| Cups | Hold a ball, are missed by one beside them, are too narrow for the dark ball, need one ball each | Pass |
| All 30 by touch | Won one after another from level 1, three stars each, ending at 30 of 30. Level 30 on all five sizes | Pass |
| Turning | By either end, outline and angle under the finger, limit of each platform, back to where it was is no tilt, a cancelled touch is no tilt, the ball cannot be dragged | Pass |
| Undo and restart | Exactly the board before, after every tilt and in mid-air | Pass |
| Lost ball | Put back, tilt given back | Pass |
| Hints | Alone they win every level in par. They move nothing. From a board off the known way they say how many tilts to undo | Pass |
| Stars and records | 3, 2 and 1 star at the edges of par, better results replace worse ones, worse ones change nothing | Pass |
| Saving | After closing the page, with browser storage emptied at every load, and the moment a level is won. Tilts made so far survive settings, back, forward and reload | Pass |
| Locked levels | Closed to taps and to typed addresses | Pass |
| Screens | Start, levels, play, result, records, settings on five sizes in both languages: nothing cut off, all buttons at least 44 px | Pass |
| Also | Share picture and text, sound setting, reduced motion, mouse, keyboard | Pass |
| Independence | Playing it touches neither TRACETTO's save nor SORTETTO's. Only one game runs at a time | Pass |

## Platform, TRACETTO and SORTETTO, run again

No file of TRACETTO, the platform or the brand was changed, apart from the texts for WOBBLETTO. SORTETTO's levels, rules and look are unchanged. Its code for best results and for moving between screens went to `src/shared/game/`, where WOBBLETTO uses it too, and all its tests pass as they were. Tests that counted two released games and 60 levels now count three and 90.

## Found and fixed

- Levels 19 and 20 could be won with fewer tilts than their par: two instead of three, three instead of four. Both were moved around slightly, and searched again.
- A tap on Undo within a tenth of a second after a quick turn was ignored, because the browser took the turn for a flick.
- A platform touched while it was still turning jumped back to its old angle.
- The picture on the result and on the shared card was tiny in small levels.
- A Chinese message broke in the middle of a word.

## Not tested

- Real phones, by me. The browser tests run in Chrome's engine with phone emulation.
- How the sounds sound.
- Real players. Par is proved, how hard a level feels is not.

# Earlier: records that last (version 1.1.1)

25 December 2026. 388 unit tests and 373 browser tests pass, 8 are skipped on purpose. New: browser storage emptied at every load, empty browser against a full account, slow and unreachable account, two devices, damaged and newer copies, backup and restore, and a restart of the real WebKit engine. See [DATA-LOSS.md](DATA-LOSS.md).

# Earlier: SORTETTO Sprint 01 (version 1.1.0)

25 December 2026. Everything passes: 357 unit tests and 353 browser tests. 8 browser tests are skipped on purpose: the two runs through all 30 levels are long, so each plays on one of the five phone and tablet sizes.

## SORTETTO

| Area | What was checked | Result |
| --- | --- | --- |
| Levels | All 30: four balls of each color, four to a tube, not solved at the start, solution found and played again under the game's rules, shortest length proved, no copies, each harder than the last. See [SORTETTO-LEVELS.md](SORTETTO-LEVELS.md) | Pass |
| Solver | Same length as an exhaustive search on 60 small puzzles, impossible ones included | Pass |
| All 30 by touch | Won one after another from level 1, three stars each, ending at 30 of 30 | Pass |
| Moves | Own color, empty tube, wrong color, full tube, empty source, same tube. A refused move changes nothing | Pass |
| Undo and restart | Exact previous position each time, back to the start. The balls on screen match the game | Pass |
| Hints | One move only, never moves a ball, hints alone win a level. 360 random positions always get an answer. From a dead end it says how many moves to undo | Pass |
| Stars and records | 3, 2 and 1 star at the edges of par, better results replace worse ones, worse ones change nothing | Pass |
| Saving | Kept after closing the page. Saved the moment a level is won. A half-played level survives settings, back, forward and reload | Pass |
| Locked levels | Closed to taps and to typed addresses | Pass |
| Rapid taps | Double taps, taps while a ball is in the air, 200 taps in a burst: no ball lost, none doubled | Pass |
| Screens | Start, levels, play, result, records, settings on five sizes in both languages: nothing cut off, all buttons at least 44 px | Pass |
| Also | Share picture and text, symbols, sound setting, reduced motion, mouse, keyboard | Pass |
| Independence | Playing it never touches TRACETTO's save, and the reverse. Only one game runs at a time | Pass |

## Platform and TRACETTO, run again

No file of TRACETTO, the platform or the brand was changed. Tests that counted one released game now count two.

| Area | What was checked | Result |
| --- | --- | --- |
| Brand | Approved colours, the same in CSS and code, and no others in the platform's styles. Readable contrast. Logo proportions, every tone, no trademark sign. App icon inside the crop circle. Exported files match the source | Pass |
| Brand and games | The logo's letters are smaller than every game title on all five sizes. TRACETTO keeps its own typeface | Pass |
| Brand on screen | Header, library, daily, progress, settings, loading, empty state, share card and text | Pass |
| Languages | Both files have the same texts and values, every text is used, none is left in the code | Pass |
| TRACETTO, 30 levels | Each level is identical to version 0.2.0, solvable, with exact par. All 30 won in a row by touch. The last level of each chapter won on every size | Pass |
| TRACETTO, play | Undo, restart, hints, stars, dead ends, refused moves, language, sound. The same 76 browser tests as before | Pass |
| Existing records | A finished save from 0.2.0 arrives as 30/30 with its stars and settings, and the old save is untouched. Daily puzzles solved before this sprint count as stamps | Pass |
| Library | All four cards are the same height, with titles, descriptions and buttons in line, in both languages on five sizes. Announced games cannot be opened by tap or address | Pass |
| Platform figures | Four separate figures at 0, 12, 29 and 30 levels of TRACETTO, out of 60 in both games. Announced games are in none of them. Daily puzzles do not count as levels | Pass |
| Daily: same date, same puzzle | Identical in four time zones and in two browsers set to Taipei and Los Angeles. 366 days in a row give 366 different boards. Two released days are held fixed | Pass |
| Daily: change of date | Midnight with the page open, midnight during a game, a night in the background, both daylight saving changes, month ends, new year, leap days | Pass |
| Daily: no repeated reward | Solving the same day again keeps one stamp, also after a reload | Pass |
| Progress | Current and longest streak, missed days, calendar by month, personal bests, recent games, all kept after a reload | Pass |
| Sharing | Share sheet with picture, share sheet with words only, refusal, and no share sheet at all | Pass |
| Navigation | Back button through every screen, half-drawn lines, broken addresses, one game at a time, load failure | Pass |
| Layout | 320x568, 375x553, 390x844, 430x932, 768x1024, and 1024 to 1920 px desktop: nothing wider than the screen, touch targets at least 44 px | Pass |

## Found and fixed

- The first choice of 30 levels could all be solved, but the difficulty went up and down. Most were chosen again with a measured difficulty.
- The result screen did not fit on 320x568 and 375x553.
- With eight tubes in one row on a 375 px phone, each was 43 px wide. They stand in two rows now.
- The bundled Chinese font had no full-width ! and ?.
- The cover's flying ball was hidden behind the platform's label.

## Not tested

- Safari on iPhone, and real phones. Browser tests run in Chrome's engine with phone emulation.
- How the music and the sound effects sound, and the look of each phone's own share sheet.
- Real players. Difficulty and par come from the solver and simulated players.
