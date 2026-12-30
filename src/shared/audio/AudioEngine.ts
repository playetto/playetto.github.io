/** The one audio connection, with a separate volume for music and for sound effects. */
export class AudioEngine {
  context: AudioContext | null = null;
  effects: GainNode | null = null;
  music: GainNode | null = null;
  private readonly ready: (() => void)[] = [];
  private active = false;

  constructor() {
    if (typeof window === 'undefined') return;
    // Browsers allow sound only after a touch, and each counts a different event as one.
    for (const event of ['pointerup', 'touchend', 'click', 'keydown']) {
      window.addEventListener(event, () => this.unlock(), { capture: true, passive: true });
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) void this.context?.suspend().catch(() => undefined);
      else if (this.context) this.unlock();
    });
  }

  /** A game with sound has started. Nothing is opened before that, so the platform's own pages use no audio. */
  activate(): void {
    this.active = true;
    if (this.context) this.unlock();
  }

  deactivate(): void {
    this.active = false;
    void this.context?.suspend().catch(() => undefined);
  }

  get running(): boolean {
    return this.context?.state === 'running';
  }

  /** Runs `start` once sound is allowed: now if it already is, otherwise after the first touch. */
  whenReady(start: () => void): void {
    if (this.running) start();
    else this.ready.push(start);
  }

  private unlock(): void {
    if (!this.active || this.running || document.hidden) return;
    try {
      if (!this.context) {
        this.context = new AudioContext({ latencyHint: 'interactive' });
        this.effects = this.bus(0.9);
        this.music = this.bus(1);
      }
      this.context
        .resume()
        .then(() => this.ready.splice(0).forEach((start) => start()))
        .catch(() => undefined);
    } catch {
      this.context = null;
    }
  }

  private bus(volume: number): GainNode {
    const gain = this.context!.createGain();
    gain.gain.value = volume;
    gain.connect(this.context!.destination);
    return gain;
  }
}
