import { afterEach, describe, expect, it } from 'vitest';
import { RELEASED } from '../../../src/games/registry';
import { dailyPicture } from '../../../src/games/one-line/dailyPicture';
import { dailyLevel } from '../../../src/games/one-line/core/daily';
import { ProgressStore } from '../../../src/games/one-line/storage/ProgressStore';
import { calendar, shiftMonth } from '../../../src/platform/components/calendar';
import { dailyRecordId, dateOfDay, dayKey, dayNumber, dayOfRecord, isDayKey, nextMidnight, shiftDay } from '../../../src/shared/daily/calendar';
import { DailyService, type DailySource } from '../../../src/shared/daily/DailyService';
import { streakOf } from '../../../src/shared/daily/streak';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import type { ProgressSource } from '../../../src/shared/progress/types';
import { MemoryStorage } from '../memoryStorage';

const zone = process.env.TZ;
afterEach(() => {
  if (zone === undefined) delete process.env.TZ;
  else process.env.TZ = zone;
});

describe('the calendar', () => {
  it.each([
    ['Asia/Taipei', '2026-12-24T15:59:59Z', '2026-12-24', '2026-12-24T16:00:00Z', '2026-12-25'],
    ['America/New_York', '2026-12-25T04:59:59Z', '2026-12-24', '2026-12-25T05:00:00Z', '2026-12-25'],
    ['UTC', '2026-12-31T23:59:59Z', '2026-12-31', '2027-01-01T00:00:00Z', '2027-01-01'],
  ])('changes day exactly at local midnight in %s', (tz, before, day, after, next) => {
    process.env.TZ = tz;
    expect(dayKey(new Date(before))).toBe(day);
    expect(dayKey(new Date(after))).toBe(next);
    expect(nextMidnight(new Date(before)).toISOString()).toBe(new Date(after).toISOString());
  });

  it('counts days right across daylight saving, when a day has 23 or 25 hours', () => {
    process.env.TZ = 'America/New_York';
    for (const [day, next] of [['2026-03-08', '2026-03-09'], ['2026-11-01', '2026-11-02']] as const) {
      expect(shiftDay(day, 1)).toBe(next);
      expect(dayNumber(next) - dayNumber(day)).toBe(1);
      expect(dayKey(nextMidnight(dateOfDay(day)))).toBe(next);
    }
  });

  it('knows leap days and refuses dates that do not exist', () => {
    expect(shiftDay('2028-02-28', 1)).toBe('2028-02-29');
    expect(['2028-02-29', '2026-02-29', '2026-13-01', '24-12-2026', ''].map(isDayKey)).toEqual([true, false, false, false, false]);
    expect(dayOfRecord(dailyRecordId('2026-12-24'))).toBe('2026-12-24');
    expect(['daily-soon', 'level-001', 'daily-2026-02-30'].map(dayOfRecord)).toEqual([null, null, null]);
  });
});

describe('the puzzle of a day', () => {
  it('is the same in every time zone and however often it is built', () => {
    const days = ['2026-12-24', '2026-12-26', '2027-03-14', '2028-02-29'];
    const boards = ['Asia/Taipei', 'America/Los_Angeles', 'Pacific/Kiritimati', 'UTC'].map((tz) => {
      process.env.TZ = tz;
      return days.map((day) => dailyLevel(dateOfDay(day)));
    });
    for (const other of boards.slice(1)) expect(other).toEqual(boards[0]);
  });

  it('is a different board on every day of a year, not the same board under a new date', () => {
    const boards = Array.from({ length: 366 }, (_, i) => dailyLevel(dateOfDay(shiftDay('2026-12-24', i))).map.join('/'));
    expect(new Set(boards).size).toBe(366);
  }, 60_000);

  it('is what the daily page draws', () => {
    expect(dailyPicture('2026-12-24')).toBe(dailyPicture('2026-12-24'));
    expect(dailyPicture('2026-12-24')).not.toBe(dailyPicture('2026-12-25'));
  });

  it('has not changed since it was released', () => {
    // If this fails, the generator now gives past days different puzzles. That must never happen by accident.
    expect(dailyLevel(dateOfDay('2026-12-24'))).toMatchInlineSnapshot(`
      {
        "id": "daily-2026-12-24",
        "map": [
          ". # . . o",
          ". . o o .",
          ". o S . #",
          "# . . E .",
          ". # . . .",
        ],
        "par": 10,
      }
    `);
    expect(dailyLevel(dateOfDay('2026-12-26'))).toMatchInlineSnapshot(`
      {
        "id": "daily-2026-12-26",
        "map": [
          "# . # . . .",
          "E . . o o o",
          ". . . . . .",
          ". . o . S .",
          "# # o . . .",
          "# . . . o #",
        ],
        "par": 16,
      }
    `);
  });
});

describe('streaks', () => {
  const run = (days: number[], today: number) => streakOf(days.map((d) => `2026-12-${String(d).padStart(2, '0')}`), `2026-12-${today}`);

  it.each([
    ['nothing solved', [], 24, { current: 0, longest: 0, total: 0 }],
    ['only today', [24], 24, { current: 1, longest: 1, total: 1 }],
    ['up to yesterday: still alive until midnight', [21, 22, 23], 24, { current: 3, longest: 3, total: 3 }],
    ['up to today', [21, 22, 23, 24], 24, { current: 4, longest: 4, total: 4 }],
    ['a missed day breaks it', [20, 21, 22, 24], 24, { current: 1, longest: 3, total: 4 }],
    ['two missed days', [20, 21, 22], 24, { current: 0, longest: 3, total: 3 }],
    ['the same day twice counts once', [24, 24, 23], 24, { current: 2, longest: 2, total: 2 }],
    ['in any order', [23, 21, 24, 22], 24, { current: 4, longest: 4, total: 4 }],
  ])('%s', (_, days, today, expected) => {
    expect(run(days, today)).toEqual(expected);
  });

  it('run over the end of a month and a year', () => {
    expect(streakOf(['2026-12-30', '2026-12-31', '2027-01-01'], '2027-01-01').current).toBe(3);
  });
});

describe('DailyService', () => {
  const start = (storage = new MemoryStorage()) => {
    const progress = new ProgressService(storage, RELEASED);
    return { storage, progress, daily: new DailyService(RELEASED, progress), store: new ProgressStore(progress.for('one-line')) };
  };

  it('gives one stamp a day: solving it again improves the result and nothing else', () => {
    const { storage, daily, store } = start();
    const id = dailyRecordId('2026-12-24');
    expect(store.record(id, 14, 1).firstClear).toBe(true);
    const first = daily.result('2026-12-24')!;
    for (let i = 0; i < 5; i++) expect(store.record(id, 10, 3).firstClear).toBe(false);

    expect(daily.streak('2026-12-24')).toEqual({ current: 1, longest: 1, total: 1 });
    expect(daily.result('2026-12-24')).toEqual({ stars: 3, bestMoves: 10, completions: 6, solvedAt: first.solvedAt });
    expect(start(storage).daily.streak('2026-12-24').total).toBe(1);
  });

  it('keeps daily results out of the level count', () => {
    const { progress, store } = start();
    store.record(dailyRecordId('2026-12-24'), 10, 3);
    expect(progress.overview()).toMatchObject({ completedLevels: 0, completionRate: 0 });
  });

  it('counts daily puzzles solved in version 0.2.0, before there were stamps', () => {
    const levels = { 'daily-2026-12-23': { stars: 3, bestMoves: 12, completions: 1 }, 'daily-2026-12-24': { stars: 2, bestMoves: 12, completions: 1 } };
    const { daily } = start(new MemoryStorage({ 'one-line:save': { version: 1, levels } }));
    expect(daily.history()).toEqual(['2026-12-23', '2026-12-24']);
    expect(daily.streak('2026-12-25').current).toBe(2);
  });

  it('keeps every past day the same when a new game joins', () => {
    const source = (id: string, since?: string): DailySource & ProgressSource => ({ id, levelIds: [], starsPerLevel: 3, isRecord: () => true, ...(since ? { daily: { since } } : {}) });
    const days = Array.from({ length: 60 }, (_, i) => shiftDay('2026-12-24', i));
    const pick = (games: (DailySource & ProgressSource)[]) => {
      const daily = new DailyService(games, new ProgressService(null, games));
      return days.map((day) => daily.gameFor(day)?.id);
    };
    const before = pick([source('a', '2026-12-24'), source('plain')]);
    const after = pick([source('a', '2026-12-24'), source('plain'), source('b', '2027-01-20')]);
    const joined = days.indexOf('2027-01-20');
    expect(after.slice(0, joined)).toEqual(before.slice(0, joined));
    expect(new Set(after.slice(joined))).toEqual(new Set(['a', 'b']));
    expect(pick([source('plain')])[0]).toBeUndefined();
  });

  it('draws the month: solved days joined up, today open, the future quiet', () => {
    const { daily, store } = start();
    for (const day of [21, 22, 26, 27]) store.record(dailyRecordId(`2026-12-${day}`), 10, 3);
    const markup = calendar(daily, '2026-12-01', '2026-12-28').markup;
    const classOf = (day: string) => new RegExp(`<td class="([^"]*)" data-day="${day}"`).exec(markup)?.[1];
    expect(['21', '22', '23', '26', '27', '28', '29'].map((d) => classOf(`2026-12-${d}`))).toEqual([
      // The 26th is a Saturday, the end of its row, so nothing joins it to the 27th.
      'solved joined', 'solved', 'missed', 'solved', 'solved', 'open', 'ahead',
    ]);
    expect(markup.match(/data-day=/g)).toHaveLength(31);
    expect([shiftMonth('2026-12-01', 1), shiftMonth('2026-01-01', -1)]).toEqual(['2027-01-01', '2025-12-01']);
  });
});
