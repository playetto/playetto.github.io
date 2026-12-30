# SORTETTO level validation report

Made by `npm run levels:sort-it`. 30 of 30 levels are valid.

A level is valid when it has exactly four balls of each color, no tube over four, no tube finished at the start, a proven solution that was played again move by move under the game's own rules, the right shortest length, and no twin elsewhere in the pack. It also has to be harder than the level before it.

- **Shortest** is proved: the solver is an exact search (A*), checked against an exhaustive one in the tests.
- **Par** is the most moves that earn three stars: the shortest solution, plus 1 in chapters 4 and 5, plus 2 in chapter 6. Two stars go up to par + 3.
- **Dead ends** is the share of 200 simulated hasty players who got into a position that cannot be finished.
- **Difficulty** is the shortest solution, plus 10 times the dead ends, plus the moves that simulated careful players waste on average.

| level | chapter | colors | tubes | empty | solution | shortest | par | dead ends | difficulty | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| sort-001 | First Order | 2 | 4 | 2 | found | 3 | 3 | 0% | 3.0 | valid |
| sort-002 | First Order | 2 | 4 | 2 | found | 5 | 5 | 0% | 5.0 | valid |
| sort-003 | First Order | 2 | 4 | 2 | found | 6 | 6 | 0% | 6.1 | valid |
| sort-004 | First Order | 3 | 5 | 2 | found | 6 | 6 | 0% | 6.1 | valid |
| sort-005 | First Order | 3 | 5 | 2 | found | 8 | 8 | 0% | 8.2 | valid |
| sort-006 | Find the Order | 3 | 5 | 2 | found | 9 | 9 | 0% | 9.2 | valid |
| sort-007 | Find the Order | 3 | 5 | 2 | found | 9 | 9 | 0% | 9.7 | valid |
| sort-008 | Find the Order | 3 | 5 | 2 | found | 10 | 10 | 0% | 10.2 | valid |
| sort-009 | Find the Order | 3 | 5 | 2 | found | 10 | 10 | 0% | 10.6 | valid |
| sort-010 | Find the Order | 3 | 5 | 2 | found | 11 | 11 | 0% | 11.3 | valid |
| sort-011 | Make Space | 3 | 5 | 2 | found | 11 | 11 | 0% | 11.6 | valid |
| sort-012 | Make Space | 3 | 5 | 2 | found | 12 | 12 | 0% | 12.5 | valid |
| sort-013 | Make Space | 4 | 6 | 2 | found | 12 | 12 | 8% | 13.0 | valid |
| sort-014 | Make Space | 4 | 6 | 2 | found | 13 | 13 | 0% | 13.8 | valid |
| sort-015 | Make Space | 4 | 6 | 2 | found | 13 | 13 | 7% | 14.5 | valid |
| sort-016 | Think Ahead | 4 | 6 | 2 | found | 14 | 15 | 0% | 14.9 | valid |
| sort-017 | Think Ahead | 4 | 6 | 2 | found | 14 | 15 | 0% | 15.5 | valid |
| sort-018 | Think Ahead | 4 | 6 | 2 | found | 15 | 16 | 0% | 16.2 | valid |
| sort-019 | Think Ahead | 4 | 6 | 2 | found | 15 | 16 | 20% | 17.1 | valid |
| sort-020 | Think Ahead | 4 | 6 | 2 | found | 16 | 17 | 0% | 17.7 | valid |
| sort-021 | Perfect Order | 5 | 7 | 2 | found | 17 | 18 | 18% | 19.0 | valid |
| sort-022 | Perfect Order | 5 | 7 | 2 | found | 18 | 19 | 7% | 20.3 | valid |
| sort-023 | Perfect Order | 5 | 7 | 2 | found | 19 | 20 | 15% | 21.7 | valid |
| sort-024 | Perfect Order | 5 | 7 | 2 | found | 20 | 21 | 16% | 22.9 | valid |
| sort-025 | Perfect Order | 5 | 7 | 2 | found | 20 | 21 | 28% | 24.1 | valid |
| sort-026 | Master Sort | 5 | 7 | 2 | found | 21 | 23 | 32% | 25.5 | valid |
| sort-027 | Master Sort | 6 | 8 | 2 | found | 22 | 24 | 35% | 27.4 | valid |
| sort-028 | Master Sort | 6 | 8 | 2 | found | 23 | 25 | 41% | 29.3 | valid |
| sort-029 | Master Sort | 6 | 8 | 2 | found | 25 | 27 | 59% | 33.5 | valid |
| sort-030 | Master Sort | 6 | 7 | 1 | found | 27 | 29 | 93% | 37.6 | valid |
