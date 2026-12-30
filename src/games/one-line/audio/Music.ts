import type { AudioEngine } from '../../../shared/audio/AudioEngine';
import { BEATS_PER_BAR, SECONDS_PER_BEAT, Score, type Note } from './score';

const BAR = BEATS_PER_BAR * SECONDS_PER_BEAT;
const LOOK_AHEAD = 1.2;
const VOLUME = 0.45;

const frequency = (pitch: number): number => 440 * 2 ** ((pitch - 69) / 12);

/** The instruments: a warm pad, a soft bass and a felt-like bell with a little echo and room. */
export class Instruments {
  private readonly pad: BiquadFilterNode;
  private readonly bell: GainNode;
  private readonly dry: GainNode;

  constructor(private readonly context: BaseAudioContext, output: AudioNode) {
    this.dry = context.createGain();
    this.dry.connect(output);

    const room = context.createConvolver();
    room.buffer = roomEcho(context, 2.6);
    const roomLevel = context.createGain();
    roomLevel.gain.value = 0.5;
    room.connect(roomLevel).connect(output);

    this.pad = context.createBiquadFilter();
    this.pad.type = 'lowpass';
    this.pad.frequency.value = 1500;
    this.pad.Q.value = 0.3;
    this.pad.connect(this.dry);
    this.pad.connect(room);

    this.bell = context.createGain();
    this.bell.connect(this.dry);
    this.bell.connect(room);
    const echo = context.createDelay(2);
    echo.delayTime.value = SECONDS_PER_BEAT * 0.75;
    const feedback = context.createGain();
    feedback.gain.value = 0.34;
    const echoLevel = context.createGain();
    echoLevel.gain.value = 0.3;
    this.bell.connect(echo);
    echo.connect(feedback).connect(echo);
    echo.connect(echoLevel).connect(this.dry);
  }

  play(note: Note, barStart: number): void {
    const at = barStart + note.beat * SECONDS_PER_BEAT;
    const length = note.length * SECONDS_PER_BEAT;
    const pitch = frequency(note.pitch);
    switch (note.voice) {
      case 'pad':
        for (const detune of [-5, 5]) this.tone('triangle', pitch, detune, note.volume * 0.024, at, 1.6, length, 2.4, this.pad);
        break;
      case 'bass':
        this.tone('sine', pitch, 0, note.volume * 0.055, at, 0.5, length * 0.8, 2, this.dry);
        // One octave up, so the bass line is still heard on a phone's small speaker.
        this.tone('triangle', pitch * 2, 0, note.volume * 0.03, at, 0.5, length * 0.8, 2, this.pad);
        break;
      case 'bell':
        this.strike(pitch, note.volume * 0.17, at, length);
        this.strike(pitch * 2, note.volume * 0.05, at, length * 0.45);
        this.strike(pitch * 3.01, note.volume * 0.018, at, length * 0.2);
        break;
    }
  }

  /** A tone that swells in and fades out. */
  private tone(
    type: OscillatorType, pitch: number, detune: number, volume: number,
    at: number, attack: number, length: number, release: number, to: AudioNode,
  ): void {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.setValueAtTime(volume, at + length);
    gain.gain.linearRampToValueAtTime(0, at + length + release);
    this.oscillator(type, pitch, detune, at, at + length + release, gain).connect(to);
  }

  /** A tone that is struck and rings away. */
  private strike(pitch: number, volume: number, at: number, length: number): void {
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume, at + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.00005, at + length);
    this.oscillator('sine', pitch, 0, at, at + length, gain).connect(this.bell);
  }

  private oscillator(type: OscillatorType, pitch: number, detune: number, from: number, until: number, gain: GainNode): GainNode {
    const oscillator = this.context.createOscillator();
    oscillator.type = type;
    oscillator.frequency.value = pitch;
    oscillator.detune.value = detune;
    oscillator.connect(gain);
    oscillator.start(from);
    oscillator.stop(until + 0.05);
    return gain;
  }
}

/** Decaying noise, which is what a small quiet room sounds like. */
function roomEcho(context: BaseAudioContext, seconds: number): AudioBuffer {
  const length = Math.floor(context.sampleRate * seconds);
  const buffer = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel);
    let soft = 0;
    for (let i = 0; i < length; i++) {
      soft += (Math.random() * 2 - 1 - soft) * 0.35;
      data[i] = soft * (1 - i / length) ** 3;
    }
  }
  return buffer;
}

/** Plays the endless score in the background. */
export class Music {
  private instruments: Instruments | null = null;
  private score = new Score(Math.random);
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextBar = 0;

  constructor(private readonly engine: AudioEngine, private on: boolean) {
    engine.whenReady(() => this.update());
  }

  get enabled(): boolean {
    return this.on;
  }

  setEnabled(on: boolean): void {
    this.on = on;
    this.update();
  }

  private update(): void {
    const { context, music } = this.engine;
    if (!context || !music) return;
    const now = context.currentTime;
    music.gain.cancelScheduledValues(now);
    music.gain.setTargetAtTime(this.on ? VOLUME : 0, now, this.on ? 0.8 : 0.12);

    if (this.on && !this.timer) {
      this.instruments ??= new Instruments(context, music);
      this.nextBar = Math.max(this.nextBar, now + 0.15);
      this.timer = setInterval(() => this.schedule(context), 250);
      this.schedule(context);
    } else if (!this.on && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private schedule(context: AudioContext): void {
    // After a long pause, carry on from now instead of rushing through the missed bars.
    if (this.nextBar < context.currentTime) this.nextBar = context.currentTime + 0.1;
    while (this.nextBar < context.currentTime + LOOK_AHEAD) {
      for (const note of this.score.nextBar()) this.instruments!.play(note, this.nextBar);
      this.nextBar += BAR;
    }
  }
}
