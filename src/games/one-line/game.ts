import Phaser from 'phaser';
import { loadFonts } from '../../shared/fonts/load';
import { onLanguageChange } from '../../shared/i18n';
import type { GameHost, RunningGame } from '../types';
import { COLORS } from './config/theme';
import { t } from './i18n';
import { Navigator } from './navigation';
import { displayConfig, keepDisplaySized } from './render/display';
import { CompleteScene } from './scenes/CompleteScene';
import { GameScene } from './scenes/GameScene';
import { HomeScene } from './scenes/HomeScene';
import { LevelSelectScene } from './scenes/LevelSelectScene';
import { SettingsScene } from './scenes/SettingsScene';
import { connect, connectNavigator, disconnect, progress } from './services';

declare global {
  interface Window {
    /** The running game, for the browser tests. Set in development builds only. */
    __ONE_LINE__?: Phaser.Game | undefined;
  }
}

/** Settings come last, so they open on top of the screen they were opened from. */
const SCENES = { Home: HomeScene, Levels: LevelSelectScene, Game: GameScene, Complete: CompleteScene, Settings: SettingsScene };

export async function launch(host: GameHost): Promise<RunningGame> {
  connect(host);
  await loadFonts();
  const { width, height, zoom } = displayConfig();
  const game = new Phaser.Game({
    // The game is flat vector shapes. The canvas renderer draws them with the browser's own
    // antialiasing, and unlike WebGL it cannot lose its context when a phone sleeps.
    type: Phaser.CANVAS,
    parent: host.container,
    backgroundColor: COLORS.ivory,
    scale: { mode: Phaser.Scale.NONE, width, height, zoom },
    disableContextMenu: true,
    autoFocus: false,
    banner: false,
    audio: { noAudio: true },
  });
  await new Promise<void>((resolve) => (game.isRunning ? resolve() : game.events.once(Phaser.Core.Events.READY, () => resolve())));

  for (const [key, scene] of Object.entries(SCENES)) game.scene.add(key, scene, false);
  const navigator = new Navigator(game, host, progress);
  connectNavigator(navigator);

  const describe = (): void => {
    game.canvas.setAttribute('role', 'img');
    game.canvas.setAttribute('aria-label', t('canvasLabel'));
  };
  describe();
  const cleanUp = [keepDisplaySized(game), onLanguageChange(describe)];
  if (import.meta.env.DEV) window.__ONE_LINE__ = game;

  return {
    show: (screen) => navigator.show(screen),
    destroy: () => {
      cleanUp.forEach((stop) => stop());
      disconnect();
      // Stopping each scene first lets it remove its own listeners and panels.
      for (const key of Object.keys(SCENES)) game.scene.stop(key);
      game.destroy(true);
      if (window.__ONE_LINE__ === game) window.__ONE_LINE__ = undefined;
    },
  };
}
