# NUDGETTO level validation report

Made by `npm run levels:unblock`. 30 of 30 levels are valid.

For a level to be valid:

1. The board is 6 x 6, every block is one straight piece of 2 or 3 cells inside it, and none overlap.
2. The target lies in a row, and nothing that can never leave that row stands between it and the exit.
3. The way is not already clear at the start.
4. A solution exists. Its fewest moves were worked out twice, by the game's solver and by a separate, plainer search, and both agree with the level's minimum.
5. The saved solution, played move by move by the rules, takes the target out with its last move.
6. Every block is needed: leave any one out, and the level takes fewer moves.
7. No two levels are the same, or mirror images of each other.

A **move** is one block sliding to another place, over any number of cells. The way out is a move too. "A+2" slides block A two cells right or down, "B-1" one cell left or up, and "X>" takes the target out. **Positions** is how many different pictures of the board can be reached.

| level | chapter | board | blocks | empty cells | exit row | minimum | blocks moved | positions | solution | status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| unblock-001 | First Move | 6 x 6 | 2 | 32 | 3 | 2 | 2 | 18 | A-1 X> | valid |
| unblock-002 | First Move | 6 x 6 | 3 | 29 | 3 | 3 | 3 | 50 | A+3 B-2 X> | valid |
| unblock-003 | First Move | 6 x 6 | 3 | 29 | 3 | 3 | 3 | 51 | B-1 A+3 X> | valid |
| unblock-004 | First Move | 6 x 6 | 5 | 25 | 3 | 4 | 4 | 563 | A-2 B-1 C+1 X> | valid |
| unblock-005 | First Move | 6 x 6 | 5 | 24 | 3 | 5 | 5 | 552 | F-3 C+1 E-2 A+3 X> | valid |
| unblock-006 | Clear the Path | 6 x 6 | 6 | 22 | 3 | 6 | 6 | 295 | B-1 C-2 D-1 E-2 A+3 X> | valid |
| unblock-007 | Clear the Path | 6 x 6 | 6 | 20 | 3 | 7 | 6 | 694 | X+2 C-1 D-2 A+3 E-1 B+2 X> | valid |
| unblock-008 | Clear the Path | 6 x 6 | 6 | 22 | 2 | 7 | 6 | 1082 | C-2 B+3 D+1 C+3 E-1 A+2 X> | valid |
| unblock-009 | Clear the Path | 6 x 6 | 8 | 18 | 3 | 8 | 8 | 601 | A+2 B-1 D-1 E-1 F-2 G-2 C+1 X> | valid |
| unblock-010 | Clear the Path | 6 x 6 | 8 | 18 | 4 | 9 | 8 | 2506 | X-1 A-1 B+1 C-1 G-1 D+3 E-2 F-2 X> | valid |
| unblock-011 | Think Ahead | 6 x 6 | 8 | 17 | 3 | 10 | 8 | 3228 | E-1 G+2 A+3 X-1 B-1 D-2 E-3 F-1 C+3 X> | valid |
| unblock-012 | Think Ahead | 6 x 6 | 8 | 17 | 3 | 11 | 8 | 4122 | X+1 A+2 D-3 E-1 G+1 B+2 X-2 E-3 F-2 C+2 X> | valid |
| unblock-013 | Think Ahead | 6 x 6 | 8 | 18 | 2 | 12 | 8 | 2061 | D+1 E+2 C+2 A+4 X-2 C-2 D-3 F+1 G-4 B+2 D+2 X> | valid |
| unblock-014 | Think Ahead | 6 x 6 | 10 | 14 | 3 | 13 | 10 | 3914 | X-1 C-1 F-1 A+2 B-3 A-2 D-2 F+2 G-1 H-1 I-1 E+1 X> | valid |
| unblock-015 | Think Ahead | 6 x 6 | 10 | 12 | 4 | 14 | 10 | 2600 | X-1 H-3 I+2 G+1 X-1 D+2 F+1 A+3 B-1 C-1 E-1 F-1 D-2 X> | valid |
| unblock-016 | Make Space | 6 x 6 | 13 | 5 | 3 | 14 | 12 | 1083 | X-1 C+1 B+1 G+1 D+1 E-1 I-3 H+1 J-1 K-2 L-2 C+2 F+2 X> | valid |
| unblock-017 | Make Space | 6 x 6 | 14 | 6 | 3 | 15 | 13 | 2375 | E+2 X-1 C+2 F-2 M+1 L+1 H+1 A+1 B-1 D-2 G-2 J-3 K+1 C+1 X> | valid |
| unblock-018 | Make Space | 6 x 6 | 12 | 7 | 2 | 16 | 11 | 3723 | A-1 D+2 E+2 X-1 G-2 J-1 K+1 F+1 H-4 B+2 F-1 G+2 K-1 J+1 C+2 X> | valid |
| unblock-019 | Make Space | 6 x 6 | 13 | 7 | 3 | 17 | 13 | 3127 | A+1 B+2 E+1 D+2 C+2 F-2 G-2 X-2 H-1 I-1 J-1 K-1 L-4 B+1 E+1 H+1 X> | valid |
| unblock-020 | Make Space | 6 x 6 | 14 | 5 | 4 | 18 | 14 | 2447 | A+1 B-2 C-1 D-1 E+1 F-1 X+2 J-1 K-3 X-1 L-1 M-2 F+3 E-1 G-1 H+1 I-3 X> | valid |
| unblock-021 | The Strategist | 6 x 6 | 11 | 12 | 3 | 19 | 11 | 9935 | C+1 D+1 E+2 X-1 B+1 A+4 B-1 X+1 E-3 X-1 F-1 G-1 H-3 F+1 I-1 J-2 C+2 D+2 X> | valid |
| unblock-022 | The Strategist | 6 x 6 | 11 | 12 | 3 | 20 | 10 | 14439 | C+2 X-1 B+1 A+3 B-1 G-1 J-2 I+2 E+2 X+2 F+1 H-4 X-1 F-1 E-2 I-3 E+1 G+1 J+1 X> | valid |
| unblock-023 | The Strategist | 6 x 6 | 12 | 9 | 2 | 21 | 12 | 8545 | X-1 A+1 B-1 G+1 F+1 H-3 F-1 G-1 I+3 A+2 E+1 F-3 C+2 E-1 H+2 I-1 J-1 K-1 G+2 D+2 X> | valid |
| unblock-024 | The Strategist | 6 x 6 | 12 | 10 | 3 | 22 | 11 | 9935 | X-1 E-1 H-2 G+2 I-1 J-1 F+1 C+1 B+1 K+1 D+2 X-1 I-3 G-2 J-2 E+2 H+2 X+3 I+1 B-1 C-1 X> | valid |
| unblock-025 | The Strategist | 6 x 6 | 11 | 11 | 4 | 24 | 11 | 8589 | A+1 B-1 E-1 X-2 C+1 D-2 F-2 G-2 I-2 H+2 J+3 C+2 X+2 A+3 E+3 X-2 D-2 C-3 X+2 A-2 H-2 J-2 I+2 X> | valid |
| unblock-026 | Master Mover | 6 x 6 | 13 | 8 | 3 | 26 | 12 | 50177 | A+1 B-1 L-1 F+1 X+1 I-3 X-1 F-1 H+2 J+2 A+3 L+1 D+3 X-2 H-2 C+2 I+2 E-4 C-2 G-2 I-2 H+2 D-1 L-1 F+1 X> | valid |
| unblock-027 | Master Mover | 6 x 6 | 13 | 9 | 3 | 28 | 13 | 18255 | D+1 I-1 K+1 L+2 F+2 C+1 H+1 G+2 E+2 X-1 B+1 A+4 B-1 C-1 X+2 E-3 J-4 X-2 G-2 F-2 H-2 K-4 F+1 H+1 I+1 L-2 D+2 X> | valid |
| unblock-028 | Master Mover | 6 x 6 | 14 | 6 | 2 | 30 | 14 | 3811 | H+1 D+1 I-1 J+1 K-1 M+1 L+1 E+2 A+2 X-2 B-2 F-2 G-1 K-3 G+1 F+2 X+2 B+2 A-2 D-1 E-1 H-1 J+1 L-2 F+2 G-2 I-1 C+2 K+2 X> | valid |
| unblock-029 | Master Mover | 6 x 6 | 12 | 10 | 3 | 33 | 12 | 9956 | C-2 X+1 F+1 H-4 X-1 C+1 F-1 I-1 D+1 A+1 B-3 A-1 D-1 E-2 G-3 J-2 I+3 K+2 C+3 X+1 F+1 H+4 X-1 B-1 F-1 C-4 X+1 F+1 H-2 I-3 D+1 J+1 X> | valid |
| unblock-030 | Master Mover | 6 x 6 | 13 | 8 | 3 | 39 | 13 | 17381 | X+1 A-1 C-1 E-2 G-2 H-1 I-1 J-2 L+3 I+1 H+1 G+3 X-1 H-1 I-2 K-3 D+2 L-2 F+2 B+2 J+2 E+2 A+3 C+2 I-2 X+1 H+1 G-4 X-1 H-1 K-1 I+3 X+1 C-2 G+1 A-3 B-2 E-2 X> | valid |

## The boards

```
001     002     003     004     005
......  ...A..  ....A.  ....AA  ...A..
....A.  ...A..  ....A.  ....B.  ...A..
.XX.A.  XX.A.B  .XX.A.  XX.CB.  XX.A.C
......  .....B  ......  ...CDD  .....C
......  ......  ...BB.  ...C..  ...EEC
......  ......  ......  ......  ....FF

006     007     008     009     010
....A.  .....A  ..AB..  ......  ..AAA.
...BA.  ....BA  XXAB..  AA....  BCCDEE
.XXBA.  XX..BA  ..CCCD  .BXXC.  B..DF.
..CCC.  .C..B.  .EE..D  DB..C.  ..XXF.
...D..  .C..DD  .....D  DE..C.  ..GGF.
...DEE  .CEEE.  ......  DEFFGG  ......

011     012     013     014     015
.ABB.C  .AA...  .A..B.  ...A..  ABBBCC
.A.DDC  B...C.  .AXXB.  ...ABB  A..D.E
.AXX.C  BXX.C.  CCDEB.  C.XXDE  FFFD.E
......  BD..C.  F.DEGG  CFFFDE  .G.XXE
...EFF  .DEFFF  F.D...  .G...E  .G..H.
GGGE..  GGE...  ......  .GHHII  III.H.

016     017     018     019     020
AAABBC  ABBCDD  .AAABC  .AA.B.  A.BBCC
DEEEFC  AE.CFF  DEXXBC  CCDDBE  A.DEE.
D.XXFC  AEXXG.  DEFGHH  FGXXBE  ..DFGG
GHHIF.  H.I.GJ  DEFG..  FGH..E  XXDFHI
GJ.IKK  H.IKKJ  ..FIIJ  IJHK..  JKLLHI
.J.LLL  LLLMM.  ..KKKJ  IJHKLL  JKMMMI

021     022     023     024     025
AA.BCD  AAB...  ABBBCD  AABBBC  .ABBB.
.E.BCD  C.BDDD  A.XXCD  D....C  .AC.DD
.EXXCD  CXXE..  ..EFFG  D.XXEF  E.C.F.
...F..  CFFE.G  ..EH.G  DGGHEF  E.XXFG
G..FHH  .HIIJG  IIIH..  ..IHJJ  .HHHIG
GII.JJ  .H..J.  .JJJKK  KKI...  JJJ.I.

026     027     028     029     030
ABBC..  AABCD.  .ABBC.  ...ABB  .AAAB.
AD.CEE  E.BCD.  DAXXC.  ...A..  ..CCBD
.DXXFG  EXXFD.  DEFGGG  XXCDE.  XX.EFD
HHI.FG  GGHF.I  HEF.II  FFCDEG  GHHEFD
JJI.FK  .JHKKI  HJJJ.K  HIIIJG  G.IJKK
..LLLK  .JLL..  .LLMMK  HKKKJ.  LLIJ..
```
