import { describe, expect, it } from 'vitest';
import oneLine from '../../../src/games/one-line';
import { ProgressStore } from '../../../src/games/one-line/storage/ProgressStore';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import type { KeyValueStore } from '../../../src/shared/storage/safeStorage';
import { blockedStorage, MemoryStorage } from '../memoryStorage';

/** The store as the game gets it, on top of the platform's saved data. */
const open = (storage: KeyValueStore | null): ProgressStore => new ProgressStore(new ProgressService(storage, [oneLine]).for('one-line'));

const IDS = ['a', 'b', 'c'];

describe('ProgressStore', () => {
  it('survives a reload', () => {
    const storage = new MemoryStorage();
    const store = open(storage);
    store.record('a', 8, 2);
    store.setSound(false);
    store.setMusic(false);
    const reloaded = open(storage);
    expect(reloaded.get('a')).toEqual({ stars: 2, bestMoves: 8, completions: 1 });
    expect([reloaded.sound, reloaded.music]).toEqual([false, false]);
  });

  it('opens a save from the first version, with music on', () => {
    const storage = new MemoryStorage();
    storage.setItem('one-line:save', '{"version":1,"levels":{"level-005":{"stars":3,"bestMoves":16,"completions":1}},"sound":false}');
    const store = open(storage);
    expect(store.get('level-005')?.stars).toBe(3);
    expect([store.sound, store.music]).toEqual([false, true]);
  });

  it('keeps the best result and says when a record falls', () => {
    const store = open(new MemoryStorage());
    expect(store.record('a', 10, 2)).toMatchObject({ firstClear: true, newBest: false });
    expect(store.record('a', 14, 1)).toMatchObject({ firstClear: false, newBest: false });
    expect(store.record('a', 8, 3)).toMatchObject({ firstClear: false, newBest: true });
    expect(store.get('a')).toEqual({ stars: 3, bestMoves: 8, completions: 3 });
  });

  it('unlocks levels one after another', () => {
    const store = open(new MemoryStorage());
    const unlocked = (): boolean[] => IDS.map((_, i) => store.isUnlocked(IDS, i));
    expect(unlocked()).toEqual([true, false, false]);
    store.record('a', 8, 3);
    expect(unlocked()).toEqual([true, true, false]);
    expect(store.nextIndex(IDS)).toBe(1);
    store.record('b', 8, 1);
    store.record('c', 8, 1);
    expect(store.nextIndex(IDS)).toBeNull();
    expect(store.totalStars(IDS)).toBe(5);
    expect(store.isUnlocked(IDS, 3)).toBe(false);
  });

  it.each(['not json', 'null', '[]', '{"levels":{"a":{"stars":9,"bestMoves":1},"b":null}}', '{"levels":7}'])(
    'starts fresh from a damaged save: %s',
    (saved) => {
      const storage = new MemoryStorage();
      storage.setItem('one-line:save', saved);
      const store = open(storage);
      expect(store.get('a')).toBeNull();
      expect(store.sound).toBe(true);
      expect(store.record('a', 5, 3).record.bestMoves).toBe(5);
    },
  );

  it('keeps working when storage is blocked', () => {
    const store = open(blockedStorage);
    store.record('a', 8, 3);
    expect(store.get('a')?.stars).toBe(3);
    expect(open(null).get('a')).toBeNull();
  });
});
