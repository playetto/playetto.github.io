import type { LevelDefinition } from '../core/types';
import type { Localized } from '../../../shared/i18n/types';

export interface Chapter {
  readonly name: Localized;
  readonly levels: readonly LevelDefinition[];
}

/**
 * The level pack, five levels to a chapter. Each chapter opens gently and ends hard.
 * To add a level, append an entry and run `npm run levels`: it prints the par to use
 * and measures how much planning the level takes.
 *
 *   S start   E end   o target   # obstacle   . empty
 *
 * `id` is what saved progress is filed under. It is permanent and does not have to match
 * the level's position: levels can be reordered freely, but an id is never reused.
 */
export const CHAPTERS: readonly Chapter[] = [
  {
    name: { en: 'First lines', zh: '第一筆' },
    levels: [
      {
        id: 'level-001',
        par: 7,
        tip: { en: 'Drag the dot through yellow to the ring.', zh: '從黑點出發，經過黃點，畫到圓環。' },
        map: [
          '. . . . .',
          '. S . . .',
          '. . . o .',
          '. . . . .',
          '. E . . .',
        ],
      },
      {
        id: 'level-002',
        par: 12,
        tip: { en: 'The ring opens once every yellow node is on your line.', zh: '連過所有黃點，圓環才會打開。' },
        map: [
          '. o . . .',
          '. S . . o',
          '. . . o .',
          '. . . . .',
          'E . . o .',
        ],
      },
      {
        id: 'level-003',
        par: 11,
        tip: { en: 'Your line can’t cross the stone blocks.', zh: '線不能穿過石塊。' },
        map: [
          '. S E . o',
          '. # . # .',
          '. . o . o',
          '. # . # .',
          '. . . . .',
        ],
      },
      {
        id: 'level-004',
        par: 14,
        tip: { en: 'Fewest moves earns three stars. Plan before you draw.', zh: '步數最少就有三顆星，先想再畫。' },
        map: [
          'o S . . o',
          '. . . . .',
          '. . . . .',
          'o . o o E',
          '. . . . .',
        ],
      },
      {
        id: 'level-015',
        par: 16,
        tip: { en: 'The nearest node isn’t always the next one.', zh: '最近的黃點，不一定是下一個。' },
        map: [
          '. o . . S',
          '. # # . .',
          '. . . . o',
          'o # # E .',
          '. . . . o',
        ],
      },
    ],
  },
  {
    name: { en: 'More nodes', zh: '更多黃點' },
    levels: [
      {
        id: 'level-006',
        par: 14,
        tip: { en: 'More nodes, no walls. Your own line is the obstacle.', zh: '黃點變多了，擋路的是你自己的線。' },
        map: [
          '. o S o .',
          '. o . . o',
          '. . . . .',
          '. . . . o',
          'E . . o .',
        ],
      },
      {
        id: 'level-007',
        par: 15,
        map: [
          'o . . . o',
          '. . . . .',
          'o E . . .',
          '. o . S o',
          'o . . . .',
        ],
      },
      {
        id: 'level-008',
        par: 15,
        map: [
          '. . . E .',
          'o . . . .',
          '. o . . #',
          'o . . o .',
          'S o o . o',
        ],
      },
      {
        id: 'level-009',
        par: 15,
        map: [
          'E . # . o',
          '. . o . S',
          'o . . o .',
          '. o . . .',
          '. o . o .',
        ],
      },
      {
        id: 'level-010',
        par: 19,
        map: [
          'o . . . o',
          'o . . . .',
          '# o . . E',
          '. . . . .',
          'o o . S o',
        ],
      },
    ],
  },
  {
    name: { en: 'Stone blocks', zh: '石塊' },
    levels: [
      {
        id: 'level-011',
        par: 14,
        tip: { en: 'Blocks can guide you as well as stop you.', zh: '石塊會擋路，也會指路。' },
        map: [
          '. . . . #',
          'E o # . o',
          '. S . . .',
          '. . # . .',
          '# . o . o',
        ],
      },
      {
        id: 'level-012',
        par: 17,
        map: [
          '. . . . o',
          '. E # # .',
          'o . o S .',
          '. . # # .',
          '. . o . .',
        ],
      },
      {
        id: 'level-013',
        par: 19,
        map: [
          '. . # . . .',
          '. o # . . .',
          '. . . . # o',
          '. # . o . .',
          'o . . # . .',
          '. E . # S o',
        ],
      },
      {
        id: 'level-014',
        par: 23,
        map: [
          '# . o . . .',
          '. . . S # .',
          '. . . o # o',
          '. # E . . .',
          'o # . . . .',
          '. . . . o #',
        ],
      },
      {
        id: 'level-005',
        par: 16,
        tip: { en: 'There is only one perfect line.', zh: '完美路線只有一條。' },
        map: [
          '# o . . #',
          'o . . . o',
          '. . o . .',
          'E . S . .',
          '# . . o #',
        ],
      },
    ],
  },
  {
    name: { en: 'Narrow gaps', zh: '窄道' },
    levels: [
      {
        id: 'level-016',
        par: 21,
        tip: { en: 'You can pass through a narrow gap only once.', zh: '窄道只能通過一次。' },
        map: [
          '. o # # . .',
          '. . . . . o',
          '. # . . # .',
          '. # . o # .',
          '. # # # # o',
          '. o E . . S',
        ],
      },
      {
        id: 'level-017',
        par: 20,
        map: [
          '. . . . . .',
          'o # E o # .',
          '. . # # . S',
          '. o # # . .',
          '. # # # # .',
          'o . . o . .',
        ],
      },
      {
        id: 'level-018',
        par: 20,
        map: [
          'o . . . o .',
          '. . # # # o',
          '. . . # # .',
          '. . o # # o',
          '. . # # # S',
          '. . . . E .',
        ],
      },
      {
        id: 'level-019',
        par: 25,
        map: [
          '. o . . . .',
          '. # # # # .',
          '. o # # o .',
          '. . # # . .',
          '# . o E . #',
          '. . # # . .',
          'S . . . . o',
        ],
      },
      {
        id: 'level-020',
        par: 21,
        map: [
          '. . . . # #',
          '. # # o . .',
          '. # . . S o',
          'o # . # . .',
          '. # . o . E',
          'o # # . . .',
          '. . . . # #',
        ],
      },
    ],
  },
  {
    name: { en: 'Bigger boards', zh: '更大的棋盤' },
    levels: [
      {
        id: 'level-021',
        par: 23,
        tip: { en: 'A bigger board. Look for the corners first.', zh: '棋盤變大了，先看角落。' },
        map: [
          '. o . . . .',
          '. # . . # .',
          'o E . . . .',
          '. . # . . .',
          '. o . o . .',
          'o # . S # .',
          '. . o . . o',
        ],
      },
      {
        id: 'level-022',
        par: 22,
        map: [
          '. S o . . #',
          'o . . . . .',
          '. . . . # o',
          '. . . . # o',
          '. . o o # .',
          'E . . . . .',
          '. . . . o #',
        ],
      },
      {
        id: 'level-023',
        par: 28,
        map: [
          '. o # . . . .',
          '. . . . . # .',
          '. . . . . . o',
          'E . . # . . #',
          'o . . . . . o',
          'o . o . o # S',
          '. . # . . . .',
        ],
      },
      {
        id: 'level-024',
        par: 24,
        map: [
          '. . . . . . .',
          '. o # . # . E',
          '. . # . # . o',
          '. . . . S . .',
          '. . o . . . .',
          '. o # o # . .',
          '. . . . o . o',
        ],
      },
      {
        id: 'level-025',
        par: 24,
        map: [
          '. o . . o E .',
          '. # . o . . o',
          '. . . . # . .',
          '. . # . # . .',
          'o . . S # . .',
          '. # o . o . .',
          '. . . . . . .',
        ],
      },
    ],
  },
  {
    name: { en: 'Long lines', zh: '長線' },
    levels: [
      {
        id: 'level-026',
        par: 28,
        tip: { en: 'Picture the last stretch before the first move.', zh: '動手之前，先想好最後一段。' },
        map: [
          '. . . . . o .',
          '. . E . . . o',
          '. o . # . . .',
          '# . . . . . #',
          '. . # # # S .',
          'o # o o . # .',
          '. . o . . o o',
        ],
      },
      {
        id: 'level-027',
        par: 29,
        map: [
          '. E o o S o .',
          'o # . . . # .',
          '. . o . # # .',
          '. . . . o . .',
          '. . . o # # .',
          'o # o . . # .',
          '. . . . . . .',
        ],
      },
      {
        id: 'level-028',
        par: 28,
        map: [
          '. o o . . . .',
          'o # . # . # o',
          '. . E o . . .',
          '. . o . . . .',
          '. # . . . # .',
          'o . . # . o o',
          '# # S . o # #',
        ],
      },
      {
        id: 'level-029',
        par: 31,
        map: [
          'o . o . . o #',
          '. E . # # . .',
          'o . . . . S .',
          '# . . . . . #',
          'o . o . . . .',
          '. o # # o . .',
          '# . . . . . o',
        ],
      },
      {
        id: 'level-030',
        par: 30,
        tip: { en: 'The last line. Take your time.', zh: '最後一條線，慢慢來。' },
        map: [
          '. o . . # . o',
          'S # # o # . .',
          '. . . . . . .',
          'E . # . # . o',
          '. o . . o . .',
          'o # # . # o o',
          '. . o . # . .',
        ],
      },
    ],
  },
];

export const LEVELS: readonly LevelDefinition[] = CHAPTERS.flatMap((chapter) => chapter.levels);
