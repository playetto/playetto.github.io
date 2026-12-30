# WOBBLETTO level validation report

Made by `npm run levels:tilt`. 30 of 30 levels are valid.

A level is valid when it stands still at the start, its solution wins in the game's own simulation, and no shorter solution was found. The simulation gives the same result in every browser engine tested (V8, Chromium, WebKit), to the last bit, so a solution that wins here wins there.

- **Par** is the number of tilts in the solution, and the most that earn three stars. Two more still earn two.
- **Room for error** is how far each tilt may be off, all in all, when the others are played as given.
- **Shorter ways** is the search for a solution with fewer tilts: every order, every platform, every 2°. Runs that could not differ are counted once.
- Platforms are numbered from 1 in the order of `data/levels.ts`. Positive angles have the right side down.

| level | chapter | platforms | balls | seesaws, posts, bars | solution | par | room for error | shorter ways | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| tilt-001 | First Move | 1 | 1 | 0, 0, 0 | P1 to 16° | 1 | 28° | - | valid |
| tilt-002 | First Move | 1 | 1 | 0, 0, 1 | P1 to -16° | 1 | 28° | - | valid |
| tilt-003 | First Move | 1 | 1 | 0, 0, 2 | P1 to 20° | 1 | 22° | - | valid |
| tilt-004 | First Move | 1 | 1 | 0, 0, 1 | P1 to -12° | 1 | 16° | - | valid |
| tilt-005 | First Move | 1 | 1 | 0, 0, 3 | P1 to 24° | 1 | 16° | - | valid |
| tilt-006 | Find the Angle | 1 | 1 | 0, 0, 0 | P1 to -14° | 1 | 10° | - | valid |
| tilt-007 | Find the Angle | 1 | 1 | 0, 0, 2 | P1 to -22° | 1 | 10° | - | valid |
| tilt-008 | Find the Angle | 1 | 1 | 0, 0, 1 | P1 to -4° | 1 | 6° | - | valid |
| tilt-009 | Find the Angle | 1 | 1 | 0, 0, 0 | P1 to -16°, P1 to 22° | 2 | 30°, 16° | none in 30 runs | valid |
| tilt-010 | Find the Angle | 1 | 1 | 0, 0, 1 | P1 to 10°, P1 to -22° | 2 | 20°, 6° | none in 30 runs | valid |
| tilt-011 | Obstacles | 1 | 1 | 0, 1, 0 | P1 to 12° | 1 | 8° | - | valid |
| tilt-012 | Obstacles | 1 | 1 | 0, 1, 0 | P1 to -6° | 1 | 6° | - | valid |
| tilt-013 | Obstacles | 1 | 1 | 0, 0, 1 | P1 to 26°, P1 to -18° | 2 | 18°, 16° | none in 30 runs | valid |
| tilt-014 | Obstacles | 1 | 1 | 0, 4, 0 | P1 to -4° | 1 | 8° | - | valid |
| tilt-015 | Obstacles | 1 | 1 | 0, 1, 1 | P1 to 2°, P1 to -12° | 2 | 30°, 6° | none in 30 runs | valid |
| tilt-016 | Multiple Platforms | 2 | 1 | 0, 0, 0 | P2 to -6°, P1 to 2° | 2 | 14°, 12° | none in 30 runs | valid |
| tilt-017 | Multiple Platforms | 2 | 1 | 0, 0, 0 | P1 to -16°, P2 to 20° | 2 | 30°, 8° | none in 30 runs | valid |
| tilt-018 | Multiple Platforms | 3 | 1 | 0, 0, 0 | P2 to -6°, P3 to 8°, P1 to 6° | 3 | 22°, 12°, 20° | none in 480 runs | valid |
| tilt-019 | Multiple Platforms | 2 | 1 | 0, 1, 0 | P2 to -22°, P1 to 16°, P2 to 16° | 3 | 16°, 30°, 28° | none in 930 runs | valid |
| tilt-020 | Multiple Platforms | 3 | 1 | 0, 0, 0 | P2 to -20°, P3 to -10°, P1 to 10°, P3 to 12° | 4 | 28°, 32°, 30°, 6° | none in 6390 runs | valid |
| tilt-021 | Control & Balance | 1 | 1 | 1, 0, 0 | P1 to 8° | 1 | 12° | - | valid |
| tilt-022 | Control & Balance | 2 | 2 | 0, 1, 0 | P2 to 10°, P1 to -24° | 2 | 10°, 14° | none in 60 runs | valid |
| tilt-023 | Control & Balance | 1 | 2 | 0, 0, 0 | P1 to -22° | 1 | 8° | - | valid |
| tilt-024 | Control & Balance | 1 | 1 + 1 heavy | 1, 0, 0 | P1 to 24° | 1 | 6° | - | valid |
| tilt-025 | Control & Balance | 2 | 1 + 1 heavy | 1, 0, 0 | P2 to -16°, P1 to 28° | 2 | 14°, 8° | none in 60 runs | valid |
| tilt-026 | Master of Gravity | 3 | 1 | 1, 0, 0 | P2 to 12°, P3 to -6°, P1 to -6° | 3 | 18°, 10°, 12° | none in 480 runs | valid |
| tilt-027 | Master of Gravity | 2 | 2 | 0, 0, 0 | P2 to 24°, P1 to -16° | 2 | 6°, 16° | none in 30 runs | valid |
| tilt-028 | Master of Gravity | 2 | 1 + 1 heavy | 1, 0, 0 | P2 to -2°, P1 to -26° | 2 | 10°, 10° | none in 30 runs | valid |
| tilt-029 | Master of Gravity | 3 | 2 | 0, 1, 0 | P1 to 16°, P3 to 18°, P2 to -20° | 3 | 30°, 18°, 20° | none in 1200 runs | valid |
| tilt-030 | Master of Gravity | 4 | 2 | 1, 0, 0 | P4 to 20°, P1 to 10°, P3 to 18°, P2 to -20° | 4 | 12°, 24°, 16°, 24° | none in 7585 runs | valid |
