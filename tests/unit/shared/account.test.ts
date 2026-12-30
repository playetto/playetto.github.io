import { describe, expect, it } from 'vitest';
import { RELEASED } from '../../../src/games/registry';
import { fingerprint, mergeRecord, mergeSaves } from '../../../src/shared/progress/merge';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import type { GameSave } from '../../../src/shared/progress/types';
import { openAccountStore, type AccountStore } from '../../../src/shared/storage/AccountStore';
import { blockedStorage, MemoryStorage } from '../memoryStorage';

/** An account that lives on when the browser forgets. */
class Account implements AccountStore {
  readonly documents = new Map<string, Record<string, any>>();
  writes = 0;
  offline = false;

  async read(name: string) {
    if (this.offline) throw new Error('unavailable');
    return structuredClone(this.documents.get(name) ?? null);
  }

  async write(name: string, value: Record<string, unknown>) {
    if (this.offline) throw new Error('unavailable');
    this.writes++;
    this.documents.set(name, structuredClone(value));
  }
}

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));
const record = (stars: number, bestMoves: number, completions = 1) => ({ stars, bestMoves, completions });

/** Opens the platform the way main.ts does. A new MemoryStorage is a browser that has forgotten everything. */
async function open(account: Account | null, storage: MemoryStorage | typeof blockedStorage = new MemoryStorage()) {
  const service = new ProgressService(storage, RELEASED);
  service.connect(Promise.resolve(account));
  await service.ready;
  await settle();
  return { service, storage };
}

describe('joining two saves', () => {
  it('keeps the best of every detail, whichever side it is on', () => {
    const a = { ...record(2, 9, 4), solvedAt: 200 };
    const b = { ...record(3, 11, 1), solvedAt: 100, extra: 5 };
    const best = { stars: 3, bestMoves: 9, completions: 4, solvedAt: 100, extra: 5 };
    expect([mergeRecord(a, b), mergeRecord(b, a)]).toEqual([best, best]);
  });

  it('keeps levels that only one side has, the later date, and settings just chosen here', () => {
    const mine: GameSave = { game: 'g', lastPlayed: '2026-12-25T10:00:00Z', records: { a: record(3, 5) }, settings: { sound: false, music: false } };
    const other: GameSave = { game: 'g', lastPlayed: '2026-12-24T10:00:00Z', records: { b: record(1, 9) }, settings: { sound: true, music: true } };
    expect(mergeSaves(mine, other, new Set(['sound']))).toEqual({ game: 'g', lastPlayed: '2026-12-25T10:00:00Z', records: { a: record(3, 5), b: record(1, 9) }, settings: { sound: false, music: true } });
  });

  it('knows the same content in another order', () => {
    expect(fingerprint({ a: 1, b: { c: 2, d: 3 } })).toBe(fingerprint({ b: { d: 3, c: 2 }, a: 1 }));
  });
});

describe('a copy in the account', () => {
  it.each(['one-line', 'sort-it'])('brings %s back after the browser has forgotten everything', async (game) => {
    const account = new Account();
    const level = RELEASED.find(({ id }) => id === game)!.levelIds[0]!;
    const first = await open(account);
    first.service.for(game).saveRecord(level, () => record(3, 7));
    first.service.for(game).saveSetting('sound', false);
    first.service.saveLanguage('zh');
    await settle();
    expect(first.service.keeping).toBe('account');

    const { service } = await open(account);
    expect(service.for(game).record(level)).toEqual(record(3, 7));
    expect(service.for(game).setting('sound', true)).toBe(false);
    expect(service.language(['en'])).toBe('zh');
    expect(service.overview().completedLevels).toBe(1);
  });

  it('is never erased by an empty browser, not even when a game is opened before the account answers', async () => {
    const account = new Account();
    account.documents.set('sort-it', { schema: 1, game: 'sort-it', lastPlayed: '2026-12-24T10:00:00.000Z', records: { 'sort-001': record(3, 3), 'sort-002': record(2, 7) }, settings: {} });
    const service = new ProgressService(new MemoryStorage(), RELEASED);
    let answer!: (store: AccountStore) => void;
    service.connect(new Promise((resolve) => (answer = resolve)));
    expect(service.keeping).toBe('connecting');
    service.for('sort-it').touch();
    service.for('sort-it').saveRecord('sort-001', () => record(1, 20));
    answer(account);
    await service.ready;
    await settle();
    expect(account.documents.get('sort-it')!.records).toEqual({ 'sort-001': record(3, 3), 'sort-002': record(2, 7) });
    expect(service.for('sort-it').record('sort-001')).toEqual(record(3, 3));
  });

  it('takes in the records this browser already had, and leaves a copy of them as they were', async () => {
    const account = new Account();
    account.documents.set('one-line', { schema: 1, game: 'one-line', lastPlayed: null, records: { 'level-002': record(3, 8) }, settings: {} });
    const old = JSON.stringify({ schema: 1, game: 'one-line', lastPlayed: null, records: { 'level-001': record(3, 7) }, settings: {} });
    const storage = new MemoryStorage({ 'puzzles:game:one-line': old });
    await open(account, storage);
    expect(Object.keys(account.documents.get('one-line')!.records).sort()).toEqual(['level-001', 'level-002']);
    expect(Object.keys(storage.json('puzzles:game:one-line').records).sort()).toEqual(['level-001', 'level-002']);
    expect(storage.getItem('puzzles:game:one-line:before-join')).toBe(old);
  });

  it('joins what two devices did at the same time', async () => {
    const account = new Account();
    const phone = await open(account);
    const tablet = await open(account);
    phone.service.for('sort-it').saveRecord('sort-001', () => record(3, 3));
    await settle();
    tablet.service.for('sort-it').saveRecord('sort-002', () => record(2, 8));
    await settle();
    expect(Object.keys(account.documents.get('sort-it')!.records)).toEqual(['sort-001', 'sort-002']);
  });

  it('is not written when nothing has changed', async () => {
    const account = new Account();
    const storage = new MemoryStorage();
    await open(account, storage);
    const { writes } = account;
    await open(account, storage);
    await open(account);
    expect(account.writes).toBe(writes);
  });

  it('works even where the browser allows no storage at all', async () => {
    const account = new Account();
    const first = await open(account, blockedStorage);
    first.service.for('sort-it').saveRecord('sort-001', () => record(3, 3));
    await settle();
    expect((await open(account, blockedStorage)).service.overview().completedLevels).toBe(1);
  });

  it('is tried again when it cannot be reached, and says so meanwhile', async () => {
    const account = new Account();
    account.documents.set('sort-it', { schema: 1, game: 'sort-it', lastPlayed: null, records: { 'sort-001': record(3, 3) }, settings: {} });
    account.offline = true;
    const { service } = await open(account);
    expect(service.keeping).toBe('waiting');
    service.for('sort-it').saveRecord('sort-002', () => record(3, 5));
    account.offline = false;
    await new Promise((resolve) => setTimeout(resolve, 1_200));
    expect(service.keeping).toBe('account');
    expect(Object.keys(account.documents.get('sort-it')!.records).sort()).toEqual(['sort-001', 'sort-002']);
  });

  it.each([
    ['from a later version', { schema: 9, game: 'sort-it', records: {}, extra: 1 }],
    ['of another game', { schema: 1, game: 'one-line', records: {} }],
    ['with a record that cannot be read', { schema: 1, game: 'sort-it', lastPlayed: null, records: { 'sort-001': { stars: 7 } }, settings: {} }],
  ])('is left alone when it is %s', async (_, copy) => {
    const account = new Account();
    account.documents.set('sort-it', copy);
    const { service } = await open(account);
    service.for('sort-it').saveRecord('sort-003', () => record(3, 6));
    await settle();
    expect(account.documents.get('sort-it')).toEqual(copy);
    expect(service.keeping).not.toBe('account');
    expect(service.issues.length).toBeGreaterThan(0);
  });

  it('is not there outside Claude, and the browser is used as before', async () => {
    const { service, storage } = await open(null);
    service.for('sort-it').saveRecord('sort-001', () => record(3, 3));
    expect(service.keeping).toBe('browser');
    expect((storage as MemoryStorage).json('puzzles:game:sort-it').records).toEqual({ 'sort-001': record(3, 3) });
  });
});

describe('the database of an artifact', () => {
  const runtime = ({ id = 'u1' as string | null, db = true, cached = false } = {}) => {
    const data = new Map<string, Record<string, unknown>>();
    return {
      data,
      use: (async (name: string) => {
        if (name === 'user') return { id: async () => id };
        if (!db) return null;
        return { doc: (path: string) => ({ get: async () => ({ exists: data.has(path), data: () => data.get(path), metadata: { fromCache: cached } }), set: async (value: Record<string, unknown>) => void data.set(path, value) }) };
      }) as never,
    };
  };

  it('keeps every player in a part of their own', async () => {
    const claude = runtime();
    const store = (await openAccountStore(claude))!;
    expect(await store.read('one-line')).toBeNull();
    await store.write('one-line', { schema: 1 });
    expect([...claude.data.keys()]).toEqual(['data/users/u1/one-line']);
    expect(await store.read('one-line')).toEqual({ schema: 1 });
  });

  it('does not take an unconfirmed answer for an empty account', async () => {
    const store = (await openAccountStore(runtime({ cached: true })))!;
    await expect(store.read('one-line')).rejects.toThrow('not confirmed');
  });

  it.each([['no database', runtime({ db: false })], ['nobody signed in', runtime({ id: null })], ['no runtime', undefined], ['a runtime that fails', { use: (async () => { throw new Error(); }) as never }]])('is null with %s', async (_, claude) => {
    expect(await openAccountStore(claude)).toBeNull();
  });
});

describe('a backup', () => {
  it('goes from one browser to another, and never makes anything worse', async () => {
    const old = await open(null);
    old.service.for('one-line').saveRecord('level-001', () => record(3, 7));
    old.service.for('sort-it').saveRecord('sort-001', () => record(1, 9));
    const text = old.service.backup();

    const { service } = await open(null);
    service.for('sort-it').saveRecord('sort-001', () => record(3, 3));
    expect(service.restore(text), 'only the TRACETTO level is better than what is here').toBe(1);
    expect(service.for('one-line').record('level-001')).toEqual(record(3, 7));
    expect(service.for('sort-it').record('sort-001')).toEqual(record(3, 3));
    expect(service.restore(text)).toBe(0);
  });

  it('reaches the account as well', async () => {
    const old = await open(null);
    old.service.for('sort-it').saveRecord('sort-001', () => record(3, 3));
    const account = new Account();
    const { service } = await open(account);
    service.restore(old.service.backup());
    await settle();
    expect(account.documents.get('sort-it')!.records).toEqual({ 'sort-001': record(3, 3) });
  });

  it('takes a backup under any name, as long as the version and the records are right', () => {
    const old = JSON.stringify({ backup: 'some-puzzles', version: 1, made: '2026-12-25T10:00:00.000Z', games: { 'one-line': { schema: 1, game: 'one-line', lastPlayed: null, records: { 'level-001': { stars: 3, bestMoves: 7, completions: 1 } }, settings: {} } } });
    const service = new ProgressService(new MemoryStorage(), RELEASED);
    expect(service.restore(old)).toBe(1);
    expect(service.for('one-line').record('level-001')).toMatchObject({ stars: 3, bestMoves: 7 });
    expect(JSON.parse(service.backup()).backup).toBe('playetto');
  });

  it.each(['', 'hello', '{}', '[]', 'null', '{"version":1,"games":{}}', '{"backup":1,"version":1,"games":{}}', '{"backup":"playetto","version":2,"games":{}}', '{"backup":"playetto","version":1}'])('refuses %j and changes nothing', async (text) => {
    const { service } = await open(null);
    expect(service.restore(text)).toBeNull();
    expect(service.overview().completedLevels).toBe(0);
  });
});

it('a save that does not reach the browser is reported, not passed over', async () => {
  const storage = new MemoryStorage();
  const { service } = await open(null, storage);
  storage.full = true;
  service.for('sort-it').saveRecord('sort-001', () => record(3, 3));
  expect(service.issues).toEqual([{ kind: 'blocked', game: 'sort-it' }]);
});
