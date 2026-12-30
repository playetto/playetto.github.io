import type { AudioEngine } from '../../../shared/audio/AudioEngine';

/** A major pentatonic scale from C4. Any run of these notes sounds pleasant together. */
const SCALE = [0, 2, 4, 7, 9].map((semitone) => 261.63 * 2 ** (semitone / 12));

const note = (step: number): number => SCALE[step % SCALE.length]! * 2 ** Math.floor(step / SCALE.length);

/** Short synthesised notes, so the game ships no audio files. The line climbs a scale as it grows. */
export class SoundFx {
  constructor(private readonly engine: AudioEngine, public enabled: boolean) {}

  step(moves: number): void {
    this.pluck(note(Math.min(moves, 14)), 0.09, 0.16);
  }

  back(moves: number): void {
    this.pluck(note(Math.min(moves, 14)) / 2, 0.06, 0.12);
  }

  target(moves: number): void {
    this.pluck(note(Math.min(moves, 14)), 0.16, 0.5);
    this.pluck(note(Math.min(moves, 14)) * 2, 0.07, 0.6, 0.03);
    this.buzz(12);
  }

  refused(): void {
    this.pluck(130.8, 0.16, 0.14);
    this.pluck(123.5, 0.1, 0.16, 0.05);
    this.buzz(24);
  }

  tap(): void {
    this.pluck(392, 0.05, 0.07);
  }

  sweep(index: number): void {
    this.pluck(note(index + 3), 0.07, 0.35);
  }

  win(stars: number): void {
    [5, 7, 10].slice(0, stars).forEach((step, i) => this.pluck(note(step), 0.14, 0.9, i * 0.11));
    this.buzz([14, 50, 22]);
  }

  private pluck(frequency: number, volume: number, length: number, delay = 0): void {
    const { context, effects } = this.engine;
    if (!this.enabled || !context || !effects || !this.engine.running) return;
    const at = context.currentTime + delay;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.type = 'triangle';
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    tone.connect(gain).connect(effects);
    tone.start(at);
    tone.stop(at + length + 0.02);
  }

  /** Vibration follows the same switch as the sound effects. */
  private buzz(pattern: number | number[]): void {
    if (!this.enabled) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      // Vibration is a bonus where the device offers it.
    }
  }
}
