import { describe, expect, it } from 'vitest';
import oneLine from '../../../src/games/one-line';
import { LEVELS } from '../../../src/games/one-line/data/levels';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import type { ProgressSource } from '../../../src/shared/progress/types';
import { VersionedDocument } from '../../../src/shared/storage/VersionedDocument';
import { blockedStorage, MemoryStorage } from '../memoryStorage';

const LEGACY = 'one-line:save';
const KEY = 'puzzles:game:one-line';

/** A finished game as version 0.2.0 saved it: 30 levels, some below three stars, and two daily puzzles. */
const finished = {
  version: 1,
  levels: Object.fromEntries([
    ...LEVELS.map((level, i) => [level.id, { stars: i % 7 === 3 ? 2 : 3, bestMoves: level.par + (i % 7 === 3 ? 2 : 0), completions: 1 + (i % 3) }]),
    ['daily-2026-12-23', { stars: 3, bestMoves: 12, completions: 1 }],
    ['daily-2026-12-24', { stars: 1, bestMoves: 20, completions: 2 }],
  ]),
  sound: false,
  music: true,
  language: 'zh',
};

const other: ProgressSource = { id: 'other', levelIds: ['level-001', 'b'], starsPerLevel: 1, isRecord: (r) => typeof r === 'object' && r !== null };
const service = (storage: ConstructorParameters<typeof ProgressService>[0]) => new ProgressService(storage, [oneLine, other]);

describe('moving a save from TRACETTO 0.2.0 to the platform', () => {
  it('brings over every record, setting and the language, and leaves the old save untouched', () => {
    const storage = new MemoryStorage({ [LEGACY]: finished });
    const before = storage.getItem(LEGACY);
    const progress = service(storage);

    expect(storage.json(KEY).records).toEqual(finished.levels);
    expect(storage.json(KEY).settings).toEqual({ sound: false, music: true });
    expect(progress.language(['en'])).toBe('zh');
    expect(progress.for('one-line').summary()).toMatchObject({ completed: 30, total: 30, stars: 86, maxStars: 90 });
    expect(progress.recentGames()).toEqual([{ id: 'one-line', lastPlayed: null }]);
    expect(progress.issues).toEqual([]);
    expect(storage.getItem(LEGACY)).toBe(before);
  });

  it('happens once: later visits neither duplicate nor undo anything', () => {
    const storage = new MemoryStorage({ [LEGACY]: finished });
    service(storage).for('one-line').saveRecord('level-004', () => ({ stars: 3, bestMoves: 14, completions: 9 }));
    const again = service(storage);
    expect(again.for('one-line').record('level-004')).toEqual({ stars: 3, bestMoves: 14, completions: 9 });
    expect(again.for('one-line').summary().completed).toBe(30);
    expect(Object.keys(storage.json(KEY).records)).toHaveLength(32);
  });

  it.each([['not json at all'], ['null'], ['[]'], ['{"levels":7}'], ['{"version":1}']])('keeps an unreadable old save and reports it: %s', (text) => {
    const storage = new MemoryStorage({ [LEGACY]: text });
    const progress = service(storage);
    expect(progress.issues).toEqual([{ kind: 'migration-incomplete', game: 'one-line' }]);
    expect(progress.for('one-line').summary().completed).toBe(0);
    progress.for('one-line').saveRecord('level-001', () => ({ stars: 3, bestMoves: 7, completions: 1 }));
    expect(storage.getItem(LEGACY)).toBe(text);
  });

  it('brings over what it can when a few records are damaged, and says so', () => {
    const storage = new MemoryStorage({ [LEGACY]: { ...finished, levels: { ...finished.levels, 'level-007': { stars: 9 }, 'level-008': null } } });
    const progress = service(storage);
    expect(progress.for('one-line').summary().completed).toBe(28);
    expect(progress.issues).toEqual([{ kind: 'migration-incomplete', game: 'one-line' }]);
  });

  it('is tried again next time when the new save could not be written', () => {
    const storage = new MemoryStorage({ [LEGACY]: finished });
    storage.full = true;
    const progress = service(storage);
    expect(progress.for('one-line').summary().completed).toBe(30);
    expect(progress.issues).toEqual([{ kind: 'migration-incomplete', game: 'one-line' }]);
    storage.full = false;
    expect(service(storage).issues).toEqual([]);
    expect(storage.json(KEY).records).toEqual(finished.levels);
  });
});

describe('separate games', () => {
  it('never share records or settings, even with the same level id', () => {
    const storage = new MemoryStorage();
    const progress = service(storage);
    progress.for('one-line').saveRecord('level-001', () => ({ stars: 3, bestMoves: 7, completions: 1 }));
    progress.for('one-line').saveSetting('sound', false);
    progress.for('other').saveRecord('b', () => ({ stars: 1 }));

    const reloaded = service(storage);
    expect(reloaded.for('other').record('level-001')).toBeNull();
    expect(reloaded.for('other').setting('sound', true)).toBe(true);
    expect(reloaded.for('one-line').record('b')).toBeNull();
    expect(reloaded.overview()).toEqual({ releasedGames: 2, completedLevels: 2, playableLevels: 32, completionRate: 6, stars: 4, maxStars: 92 });
  });

  it('do not read a document that belongs to another game', () => {
    const storage = new MemoryStorage({ 'puzzles:game:other': { schema: 1, game: 'one-line', records: { b: { stars: 1 } }, settings: {} } });
    expect(service(storage).for('other').record('b')).toBeNull();
  });

  it('are listed by when they were last played', () => {
    const progress = service(new MemoryStorage());
    expect(progress.recentGames()).toEqual([]);
    progress.for('one-line').touch(new Date(2026, 11, 24, 9));
    progress.for('other').touch(new Date(2026, 11, 24, 10));
    expect(progress.recentGames().map((game) => game.id)).toEqual(['other', 'one-line']);
  });

  it('show 100% only when every level is done', () => {
    const progress = service(new MemoryStorage({ [LEGACY]: finished }));
    expect(progress.overview()).toMatchObject({ completedLevels: 30, playableLevels: 32, completionRate: 93 });
  });

  it('cannot be asked for by a name that is not playable', () => {
    expect(() => service(null).for('tilt')).toThrow();
  });
});

describe('damaged, newer and blocked saves', () => {
  it('sets a damaged save aside before anything is written over it', () => {
    const storage = new MemoryStorage({ [KEY]: '{"schema":1,"game":"one-line","records":{"level-001":{"sta' });
    const progress = service(storage);
    expect(progress.issues).toEqual([{ kind: 'damaged', game: 'one-line' }]);
    progress.for('one-line').saveRecord('level-002', () => ({ stars: 3, bestMoves: 12, completions: 1 }));
    expect(storage.getItem(`${KEY}:damaged`)).toContain('{"sta');
  });

  it('falls back to the old save when the new one is damaged', () => {
    const storage = new MemoryStorage({ [KEY]: 'garbage', [LEGACY]: finished });
    expect(service(storage).for('one-line').summary().completed).toBe(30);
  });

  it('keeps the good records of a partly damaged save', () => {
    const storage = new MemoryStorage({
      [KEY]: { schema: 1, game: 'one-line', lastPlayed: 'never', records: { 'level-001': { stars: 3, bestMoves: 7 }, 'level-002': { stars: -1 } }, settings: { sound: false } },
    });
    const progress = service(storage).for('one-line');
    expect(progress.summary()).toMatchObject({ completed: 1, lastPlayed: null });
    expect(progress.setting('sound', true)).toBe(false);
    expect(storage.getItem(`${KEY}:damaged`)).toContain('level-002');
  });

  it('never writes over a save from a newer version', () => {
    const text = JSON.stringify({ schema: 99, game: 'one-line', records: {} });
    const storage = new MemoryStorage({ [KEY]: text, [LEGACY]: finished });
    const progress = service(storage);
    progress.for('one-line').saveRecord('level-001', () => ({ stars: 3, bestMoves: 7, completions: 1 }));
    expect(storage.getItem(KEY)).toBe(text);
    expect(progress.issues).toEqual([{ kind: 'newer', game: 'one-line' }]);
  });

  it.each([['no storage', null], ['storage that throws', blockedStorage]] as const)('keeps progress for the session with %s', (_, storage) => {
    const progress = service(storage);
    progress.for('one-line').saveRecord('level-001', () => ({ stars: 3, bestMoves: 7, completions: 1 }));
    expect(progress.for('one-line').summary().completed).toBe(1);
    expect(progress.issues[0]).toEqual({ kind: 'blocked', game: 'one-line' });
  });
});

describe('VersionedDocument', () => {
  const format = {
    schema: 3,
    empty: () => ({ n: 0 }),
    parse: ({ n }: Record<string, unknown>) => (typeof n === 'number' ? { value: { n }, complete: true } : null),
    upgrades: { 1: (old: Record<string, unknown>) => ({ count: old.c }), 2: (old: Record<string, unknown>) => ({ n: old.count }) },
  };

  it('brings an old document up to date one schema at a time', () => {
    const storage = new MemoryStorage({ k: { schema: 1, c: 5 } });
    const document = new VersionedDocument(storage, 'k', format);
    expect([document.status, document.current]).toEqual(['ok', { n: 5 }]);
    document.update(({ n }) => ({ n: n + 1 }));
    expect(storage.json('k')).toEqual({ schema: 3, n: 6 });
  });

  it('builds on what another tab saved in the meantime', () => {
    const storage = new MemoryStorage();
    const [a, b] = [service(storage).for('one-line'), service(storage).for('one-line')];
    a.saveRecord('level-001', () => ({ stars: 3, bestMoves: 7, completions: 1 }));
    b.saveRecord('level-002', () => ({ stars: 2, bestMoves: 14, completions: 1 }));
    expect(Object.keys(storage.json(KEY).records)).toEqual(['level-001', 'level-002']);
  });

  it('keeps what could not be stored, and stores it as soon as it can', () => {
    const storage = new MemoryStorage();
    const document = new VersionedDocument(storage, 'k', format);
    storage.full = true;
    expect(document.update(() => ({ n: 1 }))).toBe(false);
    storage.full = false;
    expect(document.update(({ n }) => ({ n: n + 1 }))).toBe(true);
    expect(storage.json('k').n).toBe(2);
  });
});
