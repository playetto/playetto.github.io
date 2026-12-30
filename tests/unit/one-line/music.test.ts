import { describe, expect, it } from 'vitest';
import { BEATS_PER_BAR, Score } from '../../../src/games/one-line/audio/score';
import { seededRandom } from '../../../src/games/one-line/core/random';

describe('Score', () => {
  const score = new Score(seededRandom(1));
  const bars = Array.from({ length: 400 }, () => score.nextBar());
  const notes = bars.flat();

  it('stays in C major, the key of the sound effects', () => {
    const scale = new Set([0, 2, 4, 5, 7, 9, 11]);
    expect(notes.filter((note) => !scale.has(note.pitch % 12))).toEqual([]);
  });

  it('keeps every note in range and inside its bar', () => {
    for (const note of notes) {
      expect(note.pitch).toBeGreaterThanOrEqual(41);
      expect(note.pitch).toBeLessThanOrEqual(84);
      expect(note.beat).toBeGreaterThanOrEqual(0);
      expect(note.beat).toBeLessThan(BEATS_PER_BAR);
      expect(note.volume).toBeGreaterThan(0);
      expect(note.volume).toBeLessThanOrEqual(1);
    }
  });

  it('changes chord every two bars and leaves the melody room to breathe', () => {
    expect(bars.every((bar, i) => bar.some((note) => note.voice === 'pad') === (i % 2 === 0))).toBe(true);
    const bells = notes.filter((note) => note.voice === 'bell').length / bars.length;
    expect(bells).toBeGreaterThan(0.8);
    expect(bells).toBeLessThan(3);
  });
});
