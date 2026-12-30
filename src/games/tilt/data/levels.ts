import type { Scene, Tilt } from '../physics/types';
import type { Localized } from '../../../shared/i18n/types';

export interface LevelDefinition {
  /** What saved progress is filed under. Permanent: levels may move, but an id is never reused. */
  readonly id: string;
  readonly scene: Scene;
  /** A way to win with the fewest tilts. Hints come from it, and the tests play it. */
  readonly solution: readonly Tilt[];
  /** Tilts over par that still earn two stars. Left out, it is the usual allowance in config/scoring.ts. */
  readonly twoStarsWithin?: number;
  readonly tip?: Localized;
}

export interface Chapter {
  readonly name: Localized;
  readonly levels: readonly LevelDefinition[];
}

/**
 * The level pack, five levels to a chapter. Lengths are tenths of the board's width, y goes down, and
 * platforms turn in notches of two degrees, clockwise. physics/types.ts explains every piece.
 *
 * Par is the length of the solution. `npm run levels:tilt` plays every solution, looks for shorter ones
 * and draws up the report. Run it after any change here or in physics/.
 */
export const CHAPTERS: readonly Chapter[] = [
  {
    name: { en: 'First Move', zh: '第一步' },
    levels: [
      {
        id: 'tilt-001',
        scene: {
          balls: [{ x: 3.6, y: 4.97 }],
          platforms: [{ x: 3.6, y: 5.54, half: 1.8 }],
          cups: [{ x: 7.25, y: 8.42 }],
        },
        solution: [{ platform: 0, to: 8 }],
        tip: { en: 'Drag one end of the yellow platform up or down, then let go.', zh: '按住黃色平台的一端上下拖曳，然後放開。' },
      },
      {
        id: 'tilt-002',
        scene: {
          balls: [{ x: 6.74, y: 2.91 }],
          platforms: [{ x: 6.34, y: 3.48, half: 1.7 }],
          bars: [[0.8, 6.14, 3.83, 7.45]],
          cups: [{ x: 6.08, y: 10.5 }],
        },
        solution: [{ platform: 0, to: -8 }],
      },
      {
        id: 'tilt-003',
        scene: {
          balls: [{ x: 2.51, y: 1.76 }],
          platforms: [{ x: 2.81, y: 2.33, half: 1.6 }],
          bars: [[5.22, 5.19, 8.64, 4.14], [1.62, 6.65, 5.05, 8.05]],
          cups: [{ x: 7.75, y: 11.64 }],
        },
        solution: [{ platform: 0, to: 10 }],
      },
      {
        id: 'tilt-004',
        scene: {
          balls: [{ x: 7.6, y: 2.95 }],
          platforms: [{ x: 6.24, y: 3.29, half: 1.9, at: 5, rim: 'right' }],
          bars: [[0.88, 6.37, 3.36, 7.76]],
          cups: [{ x: 5.65, y: 10.54 }],
        },
        solution: [{ platform: 0, to: -6 }],
        tip: { en: 'A rim holds the ball. Tilt the other way.', zh: '擋板會擋住球，往另一邊傾斜。' },
      },
      {
        id: 'tilt-005',
        scene: {
          balls: [{ x: 4.22, y: 1.47 }],
          platforms: [{ x: 4.22, y: 2.04, half: 1.7 }],
          bars: [[5.77, 4.98, 8.89, 3.88], [1.26, 6.09, 4.41, 7.14], [5.65, 9.8, 8.73, 8.91]],
          cups: [{ x: 3.85, y: 11.94 }],
        },
        solution: [{ platform: 0, to: 12 }],
      },
    ],
  },
  {
    name: { en: 'Find the Angle', zh: '找對角度' },
    levels: [
      {
        id: 'tilt-006',
        scene: {
          balls: [{ x: 6.45, y: 1.69 }],
          platforms: [{ x: 6.45, y: 2.26, half: 1.9 }],
          cups: [{ x: 1.69, y: 11.71 }],
        },
        solution: [{ platform: 0, to: -7 }],
        tip: { en: 'Now the angle counts. It decides how far the ball flies.', zh: '角度開始重要了，它決定球飛多遠。' },
      },
      {
        id: 'tilt-007',
        scene: {
          balls: [{ x: 7.44, y: 1.91 }],
          platforms: [{ x: 6.64, y: 2.48, half: 1.9 }],
          bars: [[0.64, 8.52, 3, 9.08], [3.95, 6.64, 5.66, 6.89]],
          cups: [{ x: 5.28, y: 11.5 }],
        },
        solution: [{ platform: 0, to: -11 }],
      },
      {
        id: 'tilt-008',
        scene: {
          balls: [{ x: 6.13, y: 2.43 }],
          platforms: [{ x: 6.18, y: 3, half: 2.1 }],
          bars: [[1.01, 5.91, 1, 8.75]],
          cups: [{ x: 2.66, y: 10.97 }],
        },
        solution: [{ platform: 0, to: -2 }],
      },
      {
        id: 'tilt-009',
        scene: {
          balls: [{ x: 3.83, y: 3.66 }],
          platforms: [{ x: 2.86, y: 4.23, half: 2.3, rim: 'left' }],
          cups: [{ x: 8.4, y: 9.74 }],
        },
        solution: [{ platform: 0, to: -8 }, { platform: 0, to: 11 }],
        tip: { en: 'Too far? Roll back to the rim first. A longer run is a faster one.', zh: '太遠嗎？先讓球滾回擋板，助跑越長越快。' },
      },
      {
        id: 'tilt-010',
        scene: {
          balls: [{ x: 6.18, y: 3.27 }],
          platforms: [{ x: 7.01, y: 3.84, half: 2.3, rim: 'right' }],
          bars: [[3.65, 9.35, 5.13, 9.39]],
          cups: [{ x: 0.97, y: 10.12 }],
        },
        solution: [{ platform: 0, to: 5 }, { platform: 0, to: -11 }],
      },
    ],
  },
  {
    name: { en: 'Obstacles', zh: '障礙' },
    levels: [
      {
        id: 'tilt-011',
        scene: {
          balls: [{ x: 3.17, y: 2.47 }],
          platforms: [{ x: 3.17, y: 3.04, half: 1.8 }],
          pegs: [[7.56, 8.28, 0.54]],
          cups: [{ x: 5.04, y: 10.93 }],
        },
        solution: [{ platform: 0, to: 6 }],
        tip: { en: 'Balls bounce off the round posts.', zh: '球碰到圓柱會彈開。' },
      },
      {
        id: 'tilt-012',
        scene: {
          balls: [{ x: 6.48, y: 1.75 }],
          platforms: [{ x: 6.18, y: 2.32, half: 1.8 }],
          pegs: [[2.61, 6.51, 0.95]],
          cups: [{ x: 5.06, y: 11.65 }],
        },
        solution: [{ platform: 0, to: -3 }],
      },
      {
        id: 'tilt-013',
        scene: {
          balls: [{ x: 6.26, y: 3.08 }],
          platforms: [{ x: 7.17, y: 3.65, half: 2.2, rim: 'right' }],
          bars: [[2.81, 10.72, 2.81, 6.51]],
          cups: [{ x: 1.17, y: 10.31 }],
        },
        solution: [{ platform: 0, to: 13 }, { platform: 0, to: -9 }],
      },
      {
        id: 'tilt-014',
        scene: {
          balls: [{ x: 5.07, y: 1.69 }],
          platforms: [{ x: 5.07, y: 2.26, half: 1.7 }],
          pegs: [[1.56, 6.99, 0.45], [4.18, 8.24, 0.45], [5.52, 6.72, 0.45], [7.73, 8.3, 0.45]],
          cups: [{ x: 3.15, y: 11.71 }],
        },
        solution: [{ platform: 0, to: -2 }],
      },
      {
        id: 'tilt-015',
        scene: {
          balls: [{ x: 6.42, y: 1.74 }],
          platforms: [{ x: 6.91, y: 2.31, half: 2.3, rim: 'right' }],
          bars: [[3.09, 5.39, 3.09, 9.59]],
          pegs: [[1.18, 7.31, 0.51]],
          cups: [{ x: 1.3, y: 11.67 }],
        },
        solution: [{ platform: 0, to: 1 }, { platform: 0, to: -6 }],
      },
    ],
  },
  {
    name: { en: 'Multiple Platforms', zh: '多重平台' },
    levels: [
      {
        id: 'tilt-016',
        scene: {
          balls: [{ x: 2.69, y: 2.01 }],
          platforms: [{ x: 2.69, y: 2.58, half: 1.6 }, { x: 6.28, y: 6.41, half: 1.8, at: 9 }],
          cups: [{ x: 3.38, y: 11.39 }],
        },
        solution: [{ platform: 1, to: -3 }, { platform: 0, to: 1 }],
        tip: { en: 'Set the lower platform before you let the ball go.', zh: '先調好下面的平台，再放球。' },
      },
      {
        id: 'tilt-017',
        scene: {
          balls: [{ x: 6.7, y: 2.85 }],
          platforms: [{ x: 6.92, y: 3.42, half: 1.7 }, { x: 3.25, y: 6.36, half: 1.9, at: -5, rim: 'left' }],
          cups: [{ x: 7.88, y: 10.56 }],
        },
        solution: [{ platform: 0, to: -8 }, { platform: 1, to: 10 }],
        tip: { en: 'A platform can catch the ball. Then it is your turn again.', zh: '平台也能接住球，接著再傾斜一次。' },
      },
      {
        id: 'tilt-018',
        scene: {
          balls: [{ x: 2.86, y: 1.08 }],
          platforms: [{ x: 2.86, y: 1.65, half: 1.5 }, { x: 6.68, y: 4.82, half: 1.7, at: 5 }, { x: 3.52, y: 8.18, half: 1.7, at: -5 }],
          cups: [{ x: 6.27, y: 12.33 }],
        },
        solution: [{ platform: 1, to: -3 }, { platform: 2, to: 4 }, { platform: 0, to: 3 }],
      },
      {
        id: 'tilt-019',
        scene: {
          balls: [{ x: 4.17, y: 1.63 }],
          platforms: [{ x: 3.05, y: 2.2, half: 2.2, rim: 'left' }, { x: 7.78, y: 6.62, half: 1.7, at: 4 }],
          pegs: [[5.2, 7.04, 0.45]],
          cups: [{ x: 3.13, y: 11.78 }],
        },
        solution: [{ platform: 1, to: -11 }, { platform: 0, to: 8 }, { platform: 1, to: 8 }],
      },
      {
        id: 'tilt-020',
        scene: {
          balls: [{ x: 3.01, y: 1.17 }],
          platforms: [{ x: 3.01, y: 1.74, half: 1.5 }, { x: 6.77, y: 4.92, half: 1.6, at: 5 }, { x: 3.28, y: 8.3, half: 2.1, at: 4, rim: 'left' }],
          cups: [{ x: 8.28, y: 12.23 }],
        },
        solution: [{ platform: 1, to: -10 }, { platform: 2, to: -5 }, { platform: 0, to: 5 }, { platform: 2, to: 6 }],
      },
    ],
  },
  {
    name: { en: 'Control & Balance', zh: '控制與平衡' },
    levels: [
      {
        id: 'tilt-021',
        scene: {
          balls: [{ x: 2.91, y: 1.97 }],
          platforms: [{ x: 2.91, y: 2.54, half: 1.6 }],
          seesaws: [{ x: 6.5, y: 7.32, half: 1.98, max: 10, at: -10 }],
          cups: [{ x: 2.7, y: 11.44 }],
        },
        solution: [{ platform: 0, to: 4 }],
        tip: { en: 'White planks swing freely under the weight of a ball.', zh: '白色橫桿會隨球的重量自由擺動。' },
      },
      {
        id: 'tilt-022',
        scene: {
          balls: [{ x: 7.44, y: 1.93 }, { x: 2.68, y: 4.49 }],
          platforms: [{ x: 7.44, y: 2.5, half: 1.5 }, { x: 2.68, y: 5.06, half: 1.5 }],
          pegs: [[5.18, 7.84, 0.5]],
          cups: [{ x: 7.48, y: 11.47 }, { x: 3.55, y: 11.34 }],
        },
        solution: [{ platform: 1, to: 5 }, { platform: 0, to: -12 }],
        tip: { en: 'Every cup needs a ball. Any ball will do.', zh: '每個杯子都要有一顆球，哪一顆都可以。' },
      },
      {
        id: 'tilt-023',
        scene: {
          balls: [{ x: 7.21, y: 3.2 }, { x: 5.63, y: 3.2 }],
          platforms: [{ x: 6.68, y: 3.77, half: 2 }],
          cups: [{ x: 3.16, y: 10.2 }, { x: 1.03, y: 9.71 }],
        },
        solution: [{ platform: 0, to: -11 }],
      },
      {
        id: 'tilt-024',
        scene: {
          balls: [{ x: 2.4, y: 10.51 }, { x: 4.59, y: 3.69, kind: 'heavy' }],
          platforms: [{ x: 4.59, y: 4.56, half: 1.3 }],
          seesaws: [{ x: 4.26, y: 10.44, half: 2.42, max: 10, at: -10, rim: 'left' }],
          cups: [{ x: 8.95, y: 7.63 }],
        },
        solution: [{ platform: 0, to: 12 }],
        tip: { en: 'The dark ball is heavy and does not fit in a cup. Use its weight.', zh: '深色的球很重，放不進杯子，但可以借用它的重量。' },
      },
      {
        id: 'tilt-025',
        scene: {
          balls: [{ x: 7.03, y: 3.57 }, { x: 2.49, y: 1.96, kind: 'heavy' }],
          platforms: [{ x: 2.49, y: 2.83, half: 1.4 }, { x: 7.03, y: 4.14, half: 1.5 }],
          seesaws: [{ x: 4.72, y: 8.02, half: 1.93, max: 10, at: 10, rim: 'left' }],
          cups: [{ x: 1.92, y: 11.44 }],
        },
        solution: [{ platform: 1, to: -8 }, { platform: 0, to: 14 }],
      },
    ],
  },
  {
    name: { en: 'Master of Gravity', zh: '重力大師' },
    levels: [
      {
        id: 'tilt-026',
        scene: {
          balls: [{ x: 7.03, y: 1.08 }],
          platforms: [{ x: 7.03, y: 1.65, half: 1.5 }, { x: 3.26, y: 4.66, half: 1.6, at: -3 }, { x: 6.61, y: 7.37, half: 1.6, at: 4 }],
          seesaws: [{ x: 3.38, y: 9.46, half: 1.62, max: 10, at: -10 }],
          cups: [{ x: 6.62, y: 12.41 }],
        },
        solution: [{ platform: 1, to: 6 }, { platform: 2, to: -3 }, { platform: 0, to: -3 }],
      },
      {
        id: 'tilt-027',
        scene: {
          balls: [{ x: 7.8, y: 1.49 }, { x: 5.71, y: 1.49 }],
          platforms: [{ x: 6.64, y: 2.06, half: 2 }, { x: 2.67, y: 5.97, half: 1.8, at: -3 }],
          cups: [{ x: 7.39, y: 11.8 }, { x: 5.83, y: 9.88 }],
        },
        solution: [{ platform: 1, to: 12 }, { platform: 0, to: -8 }],
      },
      {
        id: 'tilt-028',
        scene: {
          balls: [{ x: 8.2, y: 10.07 }, { x: 6.4, y: 2.55, kind: 'heavy' }],
          platforms: [{ x: 6.4, y: 3.42, half: 1.3 }, { x: 1.65, y: 6.36, half: 1.4, at: -5, rim: 'left' }],
          seesaws: [{ x: 6.39, y: 10.02, half: 2.37, max: 10, at: 10, rim: 'right' }],
          cups: [{ x: 1.39, y: 10.8 }],
        },
        solution: [{ platform: 1, to: -1 }, { platform: 0, to: -13 }],
      },
      {
        id: 'tilt-029',
        scene: {
          balls: [{ x: 2.01, y: 1.48 }, { x: 7.71, y: 1.79 }],
          platforms: [{ x: 2.01, y: 2.05, half: 1.35 }, { x: 7.71, y: 2.36, half: 1.35 }, { x: 5.05, y: 7.36, half: 1.77, at: -8 }],
          pegs: [[4.4, 11.28, 0.5]],
          cups: [{ x: 1.09, y: 11.92 }, { x: 9.16, y: 11.07 }],
        },
        solution: [{ platform: 0, to: 8 }, { platform: 2, to: 9 }, { platform: 1, to: -10 }],
        tip: { en: 'One platform has to serve both balls.', zh: '中間的平台要讓兩顆球都用到。' },
      },
      {
        id: 'tilt-030',
        scene: {
          balls: [{ x: 1.56, y: 1.26 }, { x: 6.98, y: 1.25 }],
          platforms: [{ x: 1.56, y: 1.83, half: 1.3, max: 12 }, { x: 6.98, y: 1.82, half: 1.3, max: 12 }, { x: 4.17, y: 5.54, half: 1.66, at: -8, max: 12 }, { x: 1.76, y: 8.73, half: 1.4, at: -3, max: 12 }],
          seesaws: [{ x: 6.44, y: 9.09, half: 1.27, max: 10, at: 10 }],
          cups: [{ x: 5.3, y: 12.1 }, { x: 8.88, y: 12.1 }],
        },
        solution: [{ platform: 3, to: 10 }, { platform: 0, to: 5 }, { platform: 2, to: 9 }, { platform: 1, to: -10 }],
      },
    ],
  },
];

export const LEVELS: readonly LevelDefinition[] = CHAPTERS.flatMap((chapter) => chapter.levels);
export const LEVEL_IDS: readonly string[] = LEVELS.map((level) => level.id);
export const parOf = (level: LevelDefinition): number => level.solution.length;

/** The chapter a level is in. */
export const chapterOf = (level: number): Chapter => CHAPTERS.find(({ levels }) => levels.includes(LEVELS[level]!))!;
