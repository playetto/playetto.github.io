/**
 * The music as notes, with no audio code. It is written bar by bar while it plays, so it never
 * repeats exactly. Everything stays in C major, the key of the sound effects, which means a line
 * drawn over the music always sounds in tune with it.
 */
export interface Note {
  /** Beats from the start of the bar. */
  readonly beat: number;
  /** MIDI note number. 60 is middle C. */
  readonly pitch: number;
  /** Beats. */
  readonly length: number;
  /** 0 to 1, within its voice. */
  readonly volume: number;
  readonly voice: 'pad' | 'bass' | 'bell';
}

export const BEATS_PER_BAR = 4;
export const SECONDS_PER_BEAT = 0.9;

interface Chord {
  readonly bass: number;
  readonly pad: readonly number[];
}

const CHORDS: Readonly<Record<'C' | 'Am' | 'F' | 'G' | 'Dm', Chord>> = {
  C: { bass: 48, pad: [55, 59, 62, 64] },
  Am: { bass: 45, pad: [55, 60, 64, 67] },
  F: { bass: 41, pad: [57, 60, 64, 67] },
  G: { bass: 43, pad: [57, 60, 62, 67] },
  Dm: { bass: 50, pad: [57, 60, 64, 65] },
};

/** Two bars to a chord. */
const PROGRESSION = ['C', 'Am', 'F', 'G', 'C', 'Dm', 'F', 'G'] as const;

/** The bell plays only these: C D E G A over two octaves. */
const BELL = [67, 69, 72, 74, 76, 79, 81, 84] as const;

export class Score {
  private bar = 0;
  private step = 3;

  constructor(private readonly random: () => number) {}

  nextBar(): Note[] {
    const bar = this.bar++;
    const chord = CHORDS[PROGRESSION[Math.floor(bar / 2) % PROGRESSION.length]!];
    const notes: Note[] = [];

    if (bar % 2 === 0) {
      const length = BEATS_PER_BAR * 2;
      notes.push({ beat: 0, pitch: chord.bass, length, volume: 0.9, voice: 'bass' });
      chord.pad.forEach((pitch, i) => notes.push({ beat: i * 0.12, pitch, length, volume: 0.8, voice: 'pad' }));
    }

    // The melody comes and goes: four bars of phrases, then two that mostly rest.
    const resting = bar % 6 >= 4;
    for (let half = 0; half < BEATS_PER_BAR * 2; half++) {
      const strong = half % 4 === 0;
      const chance = resting ? 0.06 : strong ? 0.6 : half % 2 === 0 ? 0.34 : 0.16;
      if (this.random() >= chance) continue;
      const move = [-2, -1, -1, 1, 1, 2][Math.floor(this.random() * 6)]!;
      const next = this.step + move;
      this.step = next < 0 || next >= BELL.length ? this.step - move : next;
      notes.push({
        beat: half / 2,
        pitch: BELL[this.step]!,
        length: 2.5,
        volume: (strong ? 0.85 : 0.6) + this.random() * 0.15,
        voice: 'bell',
      });
    }
    return notes;
  }
}
