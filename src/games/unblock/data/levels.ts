import type { Localized } from '../../../shared/i18n/types';

export interface LevelDefinition {
  /** What saved progress is filed under. Permanent: levels may move, but an id is never reused. */
  readonly id: string;
  /** Six rows of six cells: a letter for every block, X for the target, dots for empty cells. */
  readonly layout: readonly string[];
  /** A shortest way out, in the notation of core/notation.ts. Its length is the level's minimum. Hints come from it. */
  readonly solution: string;
  /** Moves over the minimum that still earn two stars. Left out, it is the usual allowance in config/scoring.ts. */
  readonly twoStarsWithin?: number;
  readonly tip?: Localized;
}

export interface Chapter {
  readonly name: Localized;
  readonly levels: readonly LevelDefinition[];
}

/**
 * The level pack, five levels to a chapter. `npm run levels:unblock` checks every layout, solves it from
 * scratch and draws up the report. Run it after any change here.
 */
export const CHAPTERS: readonly Chapter[] = [
  {
    name: { en: 'First Move', zh: '第一步' },
    levels: [
      {
        id: 'unblock-001',
        layout: ['......', '....A.', '.XX.A.', '......', '......', '......'],
        solution: 'A-1 X>',
        tip: { en: 'Slide the tall block out of the way. Then take the orange one to the exit.', zh: '把擋路的直方塊移開，再把橘色方塊滑到出口。' },
      },
      {
        id: 'unblock-002',
        layout: ['...A..', '...A..', 'XX.A.B', '.....B', '......', '......'],
        solution: 'A+3 B-2 X>',
        tip: { en: 'One slide is one move, however far it goes.', zh: '滑一次算一步，滑多遠都一樣。' },
      },
      {
        id: 'unblock-003',
        layout: ['....A.', '....A.', '.XX.A.', '......', '...BB.', '......'],
        solution: 'B-1 A+3 X>',
        tip: { en: 'Wide blocks only slide sideways, tall ones only up and down.', zh: '橫的方塊只能左右滑，直的只能上下滑。' },
      },
      {
        id: 'unblock-004',
        layout: ['....AA', '....B.', 'XX.CB.', '...CDD', '...C..', '......'],
        solution: 'A-2 B-1 C+1 X>',
      },
      {
        id: 'unblock-005',
        layout: ['...A..', '...A..', 'XX.A.C', '.....C', '...EEC', '....FF'],
        solution: 'F-3 C+1 E-2 A+3 X>',
      },
    ],
  },
  {
    name: { en: 'Clear the Path', zh: '清出通路' },
    levels: [
      {
        id: 'unblock-006',
        layout: ['....A.', '...BA.', '.XXBA.', '..CCC.', '...D..', '...DEE'],
        solution: 'B-1 C-2 D-1 E-2 A+3 X>',
        tip: { en: 'Look at what blocks the blocker, and start there.', zh: '先看是什麼卡住了擋路的方塊，從那裡開始。' },
      },
      {
        id: 'unblock-007',
        layout: ['.....A', '....BA', 'XX..BA', '.C..B.', '.C..DD', '.CEEE.'],
        solution: 'X+2 C-1 D-2 A+3 E-1 B+2 X>',
      },
      {
        id: 'unblock-008',
        layout: ['..AB..', 'XXAB..', '..CCCD', '.EE..D', '.....D', '......'],
        solution: 'C-2 B+3 D+1 C+3 E-1 A+2 X>',
      },
      {
        id: 'unblock-009',
        layout: ['......', 'AA....', '.BXXC.', 'DB..C.', 'DE..C.', 'DEFFGG'],
        solution: 'A+2 B-1 D-1 E-1 F-2 G-2 C+1 X>',
      },
      {
        id: 'unblock-010',
        layout: ['..AAA.', 'BCCDEE', 'B..DF.', '..XXF.', '..GGF.', '......'],
        solution: 'X-1 A-1 B+1 C-1 G-1 D+3 E-2 F-2 X>',
        tip: { en: 'The orange block can step back to make room.', zh: '橘色方塊也可以往回退，讓出空間。' },
      },
    ],
  },
  {
    name: { en: 'Think Ahead', zh: '多想一步' },
    levels: [
      {
        id: 'unblock-011',
        layout: ['.ABB.C', '.A.DDC', '.AXX.C', '......', '...EFF', 'GGGE..'],
        solution: 'E-1 G+2 A+3 X-1 B-1 D-2 E-3 F-1 C+3 X>',
        tip: { en: 'Some blocks step aside first and come back later.', zh: '有些方塊得先讓開，之後再搬回來。' },
      },
      {
        id: 'unblock-012',
        layout: ['.AA...', 'B...C.', 'BXX.C.', 'BD..C.', '.DEFFF', 'GGE...'],
        solution: 'X+1 A+2 D-3 E-1 G+1 B+2 X-2 E-3 F-2 C+2 X>',
      },
      {
        id: 'unblock-013',
        layout: ['.A..B.', '.AXXB.', 'CCDEB.', 'F.DEGG', 'F.D...', '......'],
        solution: 'D+1 E+2 C+2 A+4 X-2 C-2 D-3 F+1 G-4 B+2 D+2 X>',
      },
      {
        id: 'unblock-014',
        layout: ['...A..', '...ABB', 'C.XXDE', 'CFFFDE', '.G...E', '.GHHII'],
        solution: 'X-1 C-1 F-1 A+2 B-3 A-2 D-2 F+2 G-1 H-1 I-1 E+1 X>',
      },
      {
        id: 'unblock-015',
        layout: ['ABBBCC', 'A..D.E', 'FFFD.E', '.G.XXE', '.G..H.', 'III.H.'],
        solution: 'X-1 H-3 I+2 G+1 X-1 D+2 F+1 A+3 B-1 C-1 E-1 F-1 D-2 X>',
      },
    ],
  },
  {
    name: { en: 'Make Space', zh: '挪出空間' },
    levels: [
      {
        id: 'unblock-016',
        layout: ['AAABBC', 'DEEEFC', 'D.XXFC', 'GHHIF.', 'GJ.IKK', '.J.LLL'],
        solution: 'X-1 C+1 B+1 G+1 D+1 E-1 I-3 H+1 J-1 K-2 L-2 C+2 F+2 X>',
        tip: { en: 'When it is crowded, think of moving the empty cells to where you need them.', zh: '很擠的時候，換個想法：把空格挪到需要的地方。' },
      },
      {
        id: 'unblock-017',
        layout: ['ABBCDD', 'AE.CFF', 'AEXXG.', 'H.I.GJ', 'H.IKKJ', 'LLLMM.'],
        solution: 'E+2 X-1 C+2 F-2 M+1 L+1 H+1 A+1 B-1 D-2 G-2 J-3 K+1 C+1 X>',
      },
      {
        id: 'unblock-018',
        layout: ['.AAABC', 'DEXXBC', 'DEFGHH', 'DEFG..', '..FIIJ', '..KKKJ'],
        solution: 'A-1 D+2 E+2 X-1 G-2 J-1 K+1 F+1 H-4 B+2 F-1 G+2 K-1 J+1 C+2 X>',
      },
      {
        id: 'unblock-019',
        layout: ['.AA.B.', 'CCDDBE', 'FGXXBE', 'FGH..E', 'IJHK..', 'IJHKLL'],
        solution: 'A+1 B+2 E+1 D+2 C+2 F-2 G-2 X-2 H-1 I-1 J-1 K-1 L-4 B+1 E+1 H+1 X>',
      },
      {
        id: 'unblock-020',
        layout: ['A.BBCC', 'A.DEE.', '..DFGG', 'XXDFHI', 'JKLLHI', 'JKMMMI'],
        solution: 'A+1 B-2 C-1 D-1 E+1 F-1 X+2 J-1 K-3 X-1 L-1 M-2 F+3 E-1 G-1 H+1 I-3 X>',
      },
    ],
  },
  {
    name: { en: 'The Strategist', zh: '運籌帷幄' },
    levels: [
      {
        id: 'unblock-021',
        layout: ['AA.BCD', '.E.BCD', '.EXXCD', '...F..', 'G..FHH', 'GII.JJ'],
        solution: 'C+1 D+1 E+2 X-1 B+1 A+4 B-1 X+1 E-3 X-1 F-1 G-1 H-3 F+1 I-1 J-2 C+2 D+2 X>',
      },
      {
        id: 'unblock-022',
        layout: ['AAB...', 'C.BDDD', 'CXXE..', 'CFFE.G', '.HIIJG', '.H..J.'],
        solution: 'C+2 X-1 B+1 A+3 B-1 G-1 J-2 I+2 E+2 X+2 F+1 H-4 X-1 F-1 E-2 I-3 E+1 G+1 J+1 X>',
      },
      {
        id: 'unblock-023',
        layout: ['ABBBCD', 'A.XXCD', '..EFFG', '..EH.G', 'IIIH..', '.JJJKK'],
        solution: 'X-1 A+1 B-1 G+1 F+1 H-3 F-1 G-1 I+3 A+2 E+1 F-3 C+2 E-1 H+2 I-1 J-1 K-1 G+2 D+2 X>',
      },
      {
        id: 'unblock-024',
        layout: ['AABBBC', 'D....C', 'D.XXEF', 'DGGHEF', '..IHJJ', 'KKI...'],
        solution: 'X-1 E-1 H-2 G+2 I-1 J-1 F+1 C+1 B+1 K+1 D+2 X-1 I-3 G-2 J-2 E+2 H+2 X+3 I+1 B-1 C-1 X>',
      },
      {
        id: 'unblock-025',
        layout: ['.ABBB.', '.AC.DD', 'E.C.F.', 'E.XXFG', '.HHHIG', 'JJJ.I.'],
        solution: 'A+1 B-1 E-1 X-2 C+1 D-2 F-2 G-2 I-2 H+2 J+3 C+2 X+2 A+3 E+3 X-2 D-2 C-3 X+2 A-2 H-2 J-2 I+2 X>',
      },
    ],
  },
  {
    name: { en: 'Master Mover', zh: '破局大師' },
    levels: [
      {
        id: 'unblock-026',
        layout: ['ABBC..', 'AD.CEE', '.DXXFG', 'HHI.FG', 'JJI.FK', '..LLLK'],
        solution: 'A+1 B-1 L-1 F+1 X+1 I-3 X-1 F-1 H+2 J+2 A+3 L+1 D+3 X-2 H-2 C+2 I+2 E-4 C-2 G-2 I-2 H+2 D-1 L-1 F+1 X>',
      },
      {
        id: 'unblock-027',
        layout: ['AABCD.', 'E.BCD.', 'EXXFD.', 'GGHF.I', '.JHKKI', '.JLL..'],
        solution: 'D+1 I-1 K+1 L+2 F+2 C+1 H+1 G+2 E+2 X-1 B+1 A+4 B-1 C-1 X+2 E-3 J-4 X-2 G-2 F-2 H-2 K-4 F+1 H+1 I+1 L-2 D+2 X>',
      },
      {
        id: 'unblock-028',
        layout: ['.ABBC.', 'DAXXC.', 'DEFGGG', 'HEF.II', 'HJJJ.K', '.LLMMK'],
        solution: 'H+1 D+1 I-1 J+1 K-1 M+1 L+1 E+2 A+2 X-2 B-2 F-2 G-1 K-3 G+1 F+2 X+2 B+2 A-2 D-1 E-1 H-1 J+1 L-2 F+2 G-2 I-1 C+2 K+2 X>',
      },
      {
        id: 'unblock-029',
        layout: ['...ABB', '...A..', 'XXCDE.', 'FFCDEG', 'HIIIJG', 'HKKKJ.'],
        solution: 'C-2 X+1 F+1 H-4 X-1 C+1 F-1 I-1 D+1 A+1 B-3 A-1 D-1 E-2 G-3 J-2 I+3 K+2 C+3 X+1 F+1 H+4 X-1 B-1 F-1 C-4 X+1 F+1 H-2 I-3 D+1 J+1 X>',
      },
      {
        id: 'unblock-030',
        layout: ['.AAAB.', '..CCBD', 'XX.EFD', 'GHHEFD', 'G.IJKK', 'LLIJ..'],
        solution: 'X+1 A-1 C-1 E-2 G-2 H-1 I-1 J-2 L+3 I+1 H+1 G+3 X-1 H-1 I-2 K-3 D+2 L-2 F+2 B+2 J+2 E+2 A+3 C+2 I-2 X+1 H+1 G-4 X-1 H-1 K-1 I+3 X+1 C-2 G+1 A-3 B-2 E-2 X>',
      },
    ],
  },
];

export const LEVELS: readonly LevelDefinition[] = CHAPTERS.flatMap((chapter) => chapter.levels);
export const LEVEL_IDS: readonly string[] = LEVELS.map((level) => level.id);

/** The fewest moves the level can be finished in. */
export const minimumOf = ({ solution }: Pick<LevelDefinition, 'solution'>): number => solution.split(' ').length;

/** The chapter a level is in. */
export const chapterOf = (level: number): Chapter => CHAPTERS.find(({ levels }) => levels.includes(LEVELS[level]!))!;
export const firstLevelOf = (chapter: number): number => LEVELS.indexOf(CHAPTERS[chapter]!.levels[0]!);
