import { AudioEngine } from '../../shared/audio/AudioEngine';
import type { GameHost } from '../types';
import { Music } from './audio/Music';
import { SoundFx } from './audio/SoundFx';
import type { Navigator } from './navigation';
import { ProgressStore } from './storage/ProgressStore';

const engine = new AudioEngine();

/** Shared by every scene. Progress and navigation belong to the current launch, sound outlives it. */
export let progress: ProgressStore;
export let navigator: Navigator;
export let platform: Pick<GameHost, 'streak'>;
export const sound = new SoundFx(engine, true);
export const music = new Music(engine, false);

export function connect(host: GameHost): void {
  progress = new ProgressStore(host.progress);
  platform = host;
  sound.enabled = progress.sound;
  engine.activate();
  music.setEnabled(progress.music);
}

export function connectNavigator(next: Navigator): void {
  navigator = next;
}

/** Silence. The audio connection is kept for the next launch, since browsers limit how many a page may open. */
export function disconnect(): void {
  music.setEnabled(false);
  engine.deactivate();
}
