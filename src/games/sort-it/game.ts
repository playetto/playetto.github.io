import './styles/sort-it.css';
import { AudioEngine } from '../../shared/audio/AudioEngine';
import type { GameHost, RunningGame } from '../types';
import { SoundFx } from './audio/SoundFx';
import { LEVEL_IDS } from './data/levels';
import { Navigator } from './navigation';
import { ProgressStore } from './storage/ProgressStore';

/** Outlives a launch, since browsers limit how many audio connections a page may open. */
const engine = new AudioEngine();
const sound = new SoundFx(engine, true);

export async function launch(host: GameHost): Promise<RunningGame> {
  const progress = new ProgressStore(host.progress, LEVEL_IDS);
  sound.enabled = progress.sound;
  engine.activate();
  const stage = document.createElement('div');
  stage.className = 'sort-it';
  host.container.append(stage);
  const navigator = new Navigator(stage, { host, progress, sound });
  return {
    show: (screen) => navigator.show(screen),
    destroy: () => {
      navigator.destroy();
      engine.deactivate();
      stage.remove();
    },
  };
}
