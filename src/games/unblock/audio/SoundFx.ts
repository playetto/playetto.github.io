import type { AudioEngine } from '../../../shared/audio/AudioEngine';

const CHORD = [349.2, 440, 523.3, 698.5];

/** Small sounds of ceramic on stone, made on the spot. The longer the block, the deeper it sounds. */
export class SoundFx {
  constructor(private readonly engine: AudioEngine, public enabled: boolean) {}

  grab(): void {
    this.click(1250, 0.025, 0.03);
  }

  /** A block comes to rest after a slide. */
  place(length: number): void {
    this.click(length === 3 ? 185 : 247, 0.15, 0.1);
    this.click(length === 3 ? 740 : 988, 0.045, 0.035);
  }

  /** It ran into something. */
  bump(): void {
    this.click(131, 0.07, 0.06);
  }

  leave(): void {
    CHORD.slice(0, 3).forEach((pitch, i) => this.click(pitch, 0.09, 0.32, 0.06 + i * 0.075));
  }

  star(index: number, delay: number): void {
    this.click(CHORD[index + 1]!, 0.13, 0.8, delay);
  }

  tap(): void {
    this.click(494, 0.045, 0.05);
  }

  refused(): void {
    this.click(147, 0.11, 0.1);
    this.click(139, 0.08, 0.12, 0.06);
  }

  private click(frequency: number, volume: number, length: number, delay = 0): void {
    const { context, effects, running } = this.engine;
    if (!this.enabled || !context || !effects || !running) return;
    const at = context.currentTime + delay;
    for (const [ratio, share, life] of [[1, 1, 1], [2.32, 0.3, 0.35]] as const) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.frequency.setValueAtTime(frequency * ratio * 1.06, at);
      tone.frequency.exponentialRampToValueAtTime(frequency * ratio, at + 0.02);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume * share, at + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.02, length * life));
      tone.connect(gain).connect(effects);
      tone.start(at);
      tone.stop(at + length + 0.03);
    }
  }
}
