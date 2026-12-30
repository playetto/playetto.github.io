import { describe, expect, it } from 'vitest';
import oneLine from '../../../src/games/one-line';
import { RELEASED } from '../../../src/games/registry';
import sortIt from '../../../src/games/sort-it';
import { LEVELS, LEVEL_IDS } from '../../../src/games/sort-it/data/levels';
import { levelIn } from '../../../src/games/sort-it/navigation';
import { ProgressStore } from '../../../src/games/sort-it/storage/ProgressStore';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import { MemoryStorage } from '../memoryStorage';

const open = (storage = new MemoryStorage()) => {
  const service = new ProgressService(storage, RELEASED);
  return { storage, service, store: new ProgressStore(service.for('sort-it'), LEVEL_IDS) };
};

describe('progress of SORTETTO', () => {
  it('opens levels one after another', () => {
    const { store } = open();
    expect([0, 1, 29, 30, -1].map((i) => store.isUnlocked(i))).toEqual([true, false, false, false, false]);
    store.record(0, 3, 3);
    expect([store.isUnlocked(1), store.isUnlocked(2), store.next]).toEqual([true, false, 1]);
    LEVELS.forEach((level, i) => store.record(i, level.par, 3));
    expect([store.next, store.tally(), store.tally(5, 5)]).toEqual([null, { done: 30, stars: 90 }, { done: 5, stars: 15 }]);
  });

  it('keeps the best of stars and moves, and says when there is a new best', () => {
    const { store } = open();
    expect(store.record(4, 12, 1).newBest, 'a first finish has nothing to beat').toBe(false);
    expect(store.record(4, 9, 2)).toMatchObject({ newBest: true, record: { stars: 2, bestMoves: 9, completions: 2 } });
    expect(store.record(4, 20, 1)).toMatchObject({ newBest: false, record: { stars: 2, bestMoves: 9, completions: 3 } });
  });

  it('survives closing the page: records, stars, last level and settings', () => {
    const { storage, store } = open();
    store.record(0, 3, 3);
    store.opened(1);
    store.sound = false;
    store.marks = true;
    const { store: later } = open(storage);
    expect([later.get(0), later.lastLevel, later.sound, later.marks]).toEqual([{ stars: 3, bestMoves: 3, completions: 1 }, 1, false, true]);
  });

  it('starts with sound on, symbols off and nothing played', () => {
    const { store } = open();
    expect([store.sound, store.marks, store.lastLevel, store.next, store.tally().done]).toEqual([true, false, null, 0, 0]);
  });

  it('never touches TRACETTO, and TRACETTO never touches it', () => {
    const storage = new MemoryStorage();
    const { service, store } = open(storage);
    oneLine.levelIds.forEach((id) => service.for('one-line').saveRecord(id, () => ({ stars: 3, bestMoves: 9, completions: 1 })));
    service.for('one-line').saveSetting('sound', true);
    const before = storage.getItem('puzzles:game:one-line');
    store.record(0, 3, 3);
    store.sound = false;
    store.opened(1);
    expect(storage.getItem('puzzles:game:one-line')).toBe(before);
    expect(JSON.parse(storage.getItem('puzzles:game:sort-it')!)).toMatchObject({ schema: 1, game: 'sort-it', records: { 'sort-001': { stars: 3 } }, settings: { sound: false, lastLevel: 'sort-002' } });
    expect(service.overview()).toMatchObject({ releasedGames: 4, completedLevels: 31, playableLevels: 120, completionRate: 25, stars: 93, maxStars: 360 });
  });

  it('treats a record it could not have written as damage', () => {
    for (const bad of [null, 3, {}, { stars: 4, bestMoves: 3 }, { stars: 3, bestMoves: 0 }, { stars: 3, bestMoves: 2.5 }]) expect(sortIt.isRecord(bad)).toBe(false);
    expect(sortIt.isRecord({ stars: 1, bestMoves: 40, completions: 1 })).toBe(true);
  });

  it('marks a best as perfect only when nothing shorter exists', () => {
    const last = LEVELS[29]!;
    const list = (moves: number) => sortIt.bests.list((id) => (id === last.id ? { stars: 3, bestMoves: moves } : null))[29];
    expect(list(last.shortest)).toEqual({ label: '30', value: last.shortest, stars: 3, perfect: true });
    expect(list(last.par)?.perfect).toBe(false);
  });
});

describe('addresses of levels', () => {
  it.each([['level-1', 0], ['level-30', 29], ['level-31', null], ['level-0', null], ['level-07', null], ['levels', null], ['', null]])('"%s" is %s', (address, index) => {
    expect(levelIn(address)).toBe(index);
  });
});
