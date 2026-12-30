import './styles/unblock.css';
import { AudioEngine } from '../../shared/audio/AudioEngine';
import { LevelProgress } from '../../shared/game/LevelProgress';
import type { GameHost, RunningGame } from '../types';
import { SoundFx } from './audio/SoundFx';
import { LEVEL_IDS } from './data/levels';
import { UnblockNavigator } from './navigation';

/** Outlives a launch, since browsers limit how many audio connections a page may open. */
const engine = new AudioEngine();
const sound = new SoundFx(engine, true);

export async function launch(host: GameHost): Promise<RunningGame> {
  const progress = new LevelProgress(host.progress, LEVEL_IDS);
  sound.enabled = progress.sound;
  engine.activate();
  const stage = document.createElement('div');
  stage.className = 'unblock-game';
  host.container.append(stage);
  const navigator = new UnblockNavigator(stage, { host, progress, sound });
  return {
    show: (screen) => navigator.show(screen),
    destroy: () => {
      navigator.destroy();
      engine.deactivate();
      stage.remove();
    },
  };
}
