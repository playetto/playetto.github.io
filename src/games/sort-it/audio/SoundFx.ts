import type { AudioEngine } from '../../../shared/audio/AudioEngine';

/** Notes of a D major pentatonic scale from D4, one for each ball in a tube and on. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16].map((semitone) => 293.66 * 2 ** (semitone / 12));

/** Small glass sounds, made on the spot. A tube sounds higher the fuller it is, as real glass does. */
export class SoundFx {
  constructor(private readonly engine: AudioEngine, public enabled: boolean) {}

  lift(): void {
    this.glass(SCALE[3]!, 0.05, 0.12);
  }

  putDown(): void {
    this.glass(SCALE[1]!, 0.05, 0.1);
  }

  /** `filled` is how many balls the tube now holds. `delay` is the time the ball is in the air. */
  land(filled: number, delay: number): void {
    this.glass(SCALE[filled - 1]!, 0.13, 0.28, delay);
  }

  refused(): void {
    this.glass(146.8, 0.13, 0.12);
    this.glass(138.6, 0.09, 0.14, 0.05);
    this.buzz(20);
  }

  /** The stopper goes in. */
  seal(delay: number): void {
    [4, 6].forEach((step, i) => this.glass(SCALE[step]!, 0.11, 0.6, delay + i * 0.07));
    this.buzz(12);
  }

  star(index: number, delay: number): void {
    this.glass(SCALE[[3, 5, 7][index]!]!, 0.14, 0.9, delay);
  }

  tap(): void {
    this.glass(SCALE[2]!, 0.04, 0.07);
  }

  /** A sine with a quiet overtone that is slightly off, which is what makes glass sound like glass. */
  private glass(frequency: number, volume: number, length: number, delay = 0): void {
    const { context, effects, running } = this.engine;
    if (!this.enabled || !context || !effects || !running) return;
    const at = context.currentTime + delay;
    for (const [ratio, share, life] of [[1, 1, 1], [2.76, 0.28, 0.45]] as const) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume * share, at + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length * life);
      tone.connect(gain).connect(effects);
      tone.start(at);
      tone.stop(at + length + 0.02);
    }
  }

  private buzz(length: number): void {
    if (!this.enabled) return;
    try {
      navigator.vibrate?.(length);
    } catch {
      // Vibration is a bonus where the device offers it.
    }
  }
}
