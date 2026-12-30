import type { Chapter, LevelDefinition } from './types';

/**
 * The level pack, five levels to a chapter. Every level is fixed: the same arrangement every time.
 *
 * Tubes are written from the bottom ball up: 'TTTM' has a mist blue ball on top of three terracotta ones.
 * `shortest` is proved by the solver. `par` is that plus an allowance that grows with the length:
 * none in chapters 1 to 3, one move in 4 and 5, two in 6.
 *
 * To add a level, look for one with scripts/find-sort-it-levels.ts, append it, and run `npm run levels:sort-it`.
 * It checks the arrangement, proves the shortest solution and measures the difficulty.
 */
export const CHAPTERS: readonly Chapter[] = [
  {
    name: { en: 'First Order', zh: '初次歸位' },
    levels: [
      { id: 'sort-001', shortest: 3, par: 3, tubes: ['TTTM', 'MMMT', '', ''], tip: { en: 'Tap a tube to lift its top ball, then tap where it should go.', zh: '點一支試管，拿起最上面的球，再點要放進去的試管。' } },
      { id: 'sort-002', shortest: 5, par: 5, tubes: ['GGGT', 'TTGT', '', ''], tip: { en: 'A ball goes onto its own color, or into an empty tube.', zh: '球只能疊在同色的球上，或放進空試管。' } },
      { id: 'sort-003', shortest: 6, par: 6, tubes: ['MMBB', 'BBMM', '', ''], tip: { en: 'Four balls of one color finish a tube.', zh: '同色的四顆球集滿一支試管，就完成了。' } },
      { id: 'sort-004', shortest: 6, par: 6, tubes: ['TMTT', 'BBBT', 'MMMB', '', ''] },
      { id: 'sort-005', shortest: 8, par: 8, tubes: ['BTTT', 'TGGG', 'BBBG', '', ''] },
    ],
  },
  {
    name: { en: 'Find the Order', zh: '找出順序' },
    levels: [
      { id: 'sort-006', shortest: 9, par: 9, tubes: ['TTMB', 'BBTM', 'TBMM', '', ''], tip: { en: 'Look at the ball underneath before you lift the one on top.', zh: '拿起上面的球之前，先看看下面是什麼顏色。' } },
      { id: 'sort-007', shortest: 9, par: 9, tubes: ['TTRT', 'RRBB', 'BRBT', '', ''] },
      { id: 'sort-008', shortest: 10, par: 10, tubes: ['TTBG', 'GBBT', 'BGGT', '', ''] },
      { id: 'sort-009', shortest: 10, par: 10, tubes: ['BMBM', 'TTBM', 'TBMT', '', ''] },
      { id: 'sort-010', shortest: 11, par: 11, tubes: ['RTRB', 'BRTB', 'RTBT', '', ''] },
    ],
  },
  {
    name: { en: 'Make Space', zh: '騰出空間' },
    levels: [
      { id: 'sort-011', shortest: 11, par: 11, tubes: ['GTBT', 'GBTG', 'BTGB', '', ''], tip: { en: 'Empty tubes are your workspace. Try to keep one free.', zh: '空試管就是你的工作檯，盡量留一支。' } },
      { id: 'sort-012', shortest: 12, par: 12, tubes: ['MBMB', 'TMBT', 'TMBT', '', ''] },
      { id: 'sort-013', shortest: 12, par: 12, tubes: ['BRGT', 'BTRT', 'RRGB', 'GGBT', '', ''] },
      { id: 'sort-014', shortest: 13, par: 13, tubes: ['SBMT', 'MSBS', 'SMBT', 'TTBM', '', ''] },
      { id: 'sort-015', shortest: 13, par: 13, tubes: ['GRGT', 'RGBR', 'BBTT', 'RGBT', '', ''] },
    ],
  },
  {
    name: { en: 'Think Ahead', zh: '想遠一步' },
    levels: [
      { id: 'sort-016', shortest: 14, par: 15, tubes: ['BTMS', 'TTBM', 'MTMS', 'SBSB', '', ''], tip: { en: 'Think from the bottom up: which tube is easiest to empty?', zh: '從底部想起：哪一支試管最容易清空？' } },
      { id: 'sort-017', shortest: 14, par: 15, tubes: ['BRBG', 'GBTG', 'GTRT', 'TBRR', '', ''] },
      { id: 'sort-018', shortest: 15, par: 16, tubes: ['TBTS', 'SGSG', 'BTST', 'GBGB', '', ''] },
      { id: 'sort-019', shortest: 15, par: 16, tubes: ['RTGR', 'RBBR', 'TGGB', 'TBTG', '', ''] },
      { id: 'sort-020', shortest: 16, par: 17, tubes: ['STSM', 'BTBS', 'MSMB', 'TBMT', '', ''] },
    ],
  },
  {
    name: { en: 'Perfect Order', zh: '井然有序' },
    levels: [
      { id: 'sort-021', shortest: 17, par: 18, tubes: ['STBT', 'GBSB', 'RBRG', 'RGTG', 'RSTS', '', ''], tip: { en: 'Colors hard to tell apart? Turn on symbols in the settings.', zh: '顏色不好分辨？可以在設定裡開啟符號。' } },
      { id: 'sort-022', shortest: 18, par: 19, tubes: ['GMTM', 'TGTB', 'BTGM', 'GBSS', 'MSBS', '', ''] },
      { id: 'sort-023', shortest: 19, par: 20, tubes: ['STBS', 'RSTB', 'RTBG', 'GTGR', 'SRGB', '', ''] },
      { id: 'sort-024', shortest: 20, par: 21, tubes: ['GBGT', 'SMTS', 'MBMS', 'BTGS', 'TBGM', '', ''] },
      { id: 'sort-025', shortest: 20, par: 21, tubes: ['RSRB', 'TBTT', 'GSSG', 'BGRB', 'SGTR', '', ''] },
    ],
  },
  {
    name: { en: 'Master Sort', zh: '分類大師' },
    levels: [
      { id: 'sort-026', shortest: 21, par: 23, tubes: ['BRSB', 'GTRG', 'STSS', 'BRTB', 'GTRG', '', ''] },
      { id: 'sort-027', shortest: 22, par: 24, tubes: ['GRGM', 'BTSR', 'BGTB', 'MBGS', 'TRSM', 'MTSR', '', ''] },
      { id: 'sort-028', shortest: 23, par: 25, tubes: ['SMBR', 'MGTB', 'BSGG', 'RGTR', 'SMBT', 'TRSM', '', ''] },
      { id: 'sort-029', shortest: 25, par: 27, tubes: ['BRSM', 'BSST', 'MTRG', 'MSTG', 'MBTR', 'GRBG', '', ''] },
      { id: 'sort-030', shortest: 27, par: 29, tubes: ['SRSB', 'TRGT', 'GGSG', 'MSRB', 'TBMM', 'BRTM', ''], tip: { en: 'The last one, and this time with a single empty tube.', zh: '最後一關，這次只有一支空試管。' } },
    ],
  },
];

export const LEVELS: readonly LevelDefinition[] = CHAPTERS.flatMap((chapter) => chapter.levels);
export const LEVEL_IDS: readonly string[] = LEVELS.map((level) => level.id);

/** Where each chapter starts, and which chapter a level is in. */
export const firstLevelOf = (chapter: number): number => CHAPTERS.slice(0, chapter).reduce((sum, { levels }) => sum + levels.length, 0);
export const chapterOf = (level: number): Chapter => CHAPTERS.find((_, i) => level < firstLevelOf(i + 1))!;
