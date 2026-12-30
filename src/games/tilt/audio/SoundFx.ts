import type { AudioEngine } from '../../../shared/audio/AudioEngine';
import type { Hit } from '../physics/types';

/** Pitch of a knock on each material, and how long it rings. */
const KNOCK = { plank: { pitch: 262, ring: 0.11 }, wall: { pitch: 196, ring: 0.09 }, peg: { pitch: 523, ring: 0.2 }, cup: { pitch: 392, ring: 0.26 } } as const;
const CHORD = [392, 494, 587, 784];

/** Small wooden sounds, made on the spot. A knock is as loud as the ball hits hard. */
export class SoundFx {
  constructor(private readonly engine: AudioEngine, public enabled: boolean) {}

  hit({ on, force, kind }: Hit): void {
    const { pitch, ring } = KNOCK[on];
    this.knock(kind === 'heavy' ? pitch / 2 : pitch, 0.03 + force * 0.2, ring * (kind === 'heavy' ? 1.6 : 1));
  }

  /** One notch of a platform under the finger. */
  notch(): void {
    this.knock(880, 0.018, 0.025);
  }

  release(): void {
    this.knock(147, 0.08, 0.1);
  }

  fell(): void {
    [220, 185, 147].forEach((pitch, i) => this.knock(pitch, 0.07, 0.16, i * 0.09));
  }

  star(index: number, delay: number): void {
    this.knock(CHORD[index + 1]!, 0.13, 0.8, delay);
  }

  tap(): void {
    this.knock(330, 0.05, 0.06);
  }

  /** A triangle wave with a short, higher knock at its start, as wood sounds. */
  private knock(frequency: number, volume: number, length: number, delay = 0): void {
    const { context, effects, running } = this.engine;
    if (!this.enabled || !context || !effects || !running) return;
    const at = context.currentTime + delay;
    for (const [ratio, share, life, wave] of [[1, 1, 1, 'triangle'], [3.9, 0.35, 0.18, 'sine']] as const) {
      const tone = context.createOscillator();
      const gain = context.createGain();
      tone.type = wave;
      tone.frequency.value = frequency * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume * share, at + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + Math.max(0.02, length * life));
      tone.connect(gain).connect(effects);
      tone.start(at);
      tone.stop(at + length + 0.03);
    }
  }
}
