import Phaser from 'phaser';
import { COLORS, MOTION, prefersReducedMotion } from '../config/theme';
import { measureStage, pixelRatio, type Stage } from '../render/display';
import type { Pressable } from '../ui/Pressable';
import { dayClock } from '../../../shared/daily/dayClock';
import { language } from '../i18n';
import type { PuzzleRef } from '../data/puzzles';
import { screenFor, type NavigableScene, type SceneKey } from '../navigation';
import { navigator, sound } from '../services';
import { addIconButton } from '../ui/controls';

const { r, g, b } = Phaser.Display.Color.IntegerToRGB(COLORS.ivory);

/**
 * Common ground for every screen: lays out in CSS pixels inside the safe area,
 * rebuilds itself when the window changes size, and fades between scenes.
 */
export abstract class BaseScene extends Phaser.Scene implements NavigableScene {
  /** Controls on screen, by name. */
  readonly controls = new Map<string, Pressable>();
  protected stage!: Stage;
  /** Outer margin. */
  protected margin = 24;
  protected leaving = false;
  private drawnIn = language();
  private day = dayClock.today;

  /** Creates everything on screen. `first` is false when rebuilding after a resize. */
  protected abstract build(first: boolean): void;

  create(): void {
    this.leaving = false;
    this.rebuild(true);
    this.fade('in');
    this.arrive();
    const onResize = (): void => this.rebuild(false);
    // Coming back from settings, redraw only if the language changed.
    const onResume = (): void => {
      if (this.drawnIn !== language()) this.rebuild(false);
      this.checkDay();
    };
    this.day = dayClock.today;
    const stopClock = dayClock.onChange(() => this.checkDay());
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.on(Phaser.Scenes.Events.RESUME, onResume);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, onResize);
      this.events.off(Phaser.Scenes.Events.RESUME, onResume);
      stopClock();
      this.controls.clear();
    });
  }

  /** The calendar day has changed since this scene was drawn. */
  protected dayChanged(): void {}

  private checkDay(): void {
    // Covered by settings: look again when they close.
    if (this.day === dayClock.today || !this.scene.isActive()) return;
    this.day = dayClock.today;
    this.dayChanged();
  }

  protected arrive(): void {
    navigator.arrived(this);
  }

  protected add_<T extends Pressable>(control: T): T {
    this.controls.set(control.name, control);
    return control;
  }

  /** Back arrow on the left, settings on the right. */
  protected addTopBar(back: (() => void) | null, settings = true): void {
    const { stage, margin } = this;
    const y = stage.y + 8;
    if (back) {
      this.add_(
        addIconButton(this, {
          name: 'back', icon: 'back', size: 26, onPress: back,
          area: { x: stage.x + margin - 17, y, w: 48, h: 48 },
        }),
      );
    }
    if (settings) {
      this.add_(
        addIconButton(this, {
          name: 'settings', icon: 'settings', size: 25, onPress: () => this.openSettings(),
          area: { x: stage.x + stage.w - margin - 36, y, w: 48, h: 48 },
        }),
      );
    }
  }

  private openSettings(): void {
    if (this.leaving) return;
    sound.tap();
    navigator.openOptions();
  }

  /** Settings open on top. This scene waits underneath, so a half-drawn line is still there afterwards. */
  openOverlay(): void {
    this.scene.launch('Settings');
    this.scene.pause();
  }

  closeOverlay(): void {
    this.scene.stop('Settings');
    this.scene.resume();
  }

  /** Asks for another screen. It changes once the platform has updated the address. */
  protected go(scene: SceneKey, data: { puzzle?: PuzzleRef } = {}): void {
    if (this.leaving) return;
    sound.tap();
    navigator.open(screenFor(scene, data));
  }

  /** Back to the platform. */
  protected exit(): void {
    if (this.leaving) return;
    sound.tap();
    navigator.exit();
  }

  leave(then: () => void): void {
    this.leaving = true;
    this.fade('out', then);
  }

  protected fade(direction: 'in' | 'out', done?: () => void): void {
    const duration = prefersReducedMotion() ? 0 : MOTION.sceneFade;
    const camera = this.cameras.main;
    if (duration === 0) {
      done?.();
      return;
    }
    if (direction === 'in') camera.fadeIn(duration, r, g, b);
    else camera.fadeOut(duration, r, g, b, (_: unknown, progressed: number) => progressed === 1 && done?.());
  }

  protected rebuild(first: boolean): void {
    this.tweens.killAll();
    this.drawnIn = language();
    this.controls.clear();
    for (const child of [...this.children.list]) child.destroy();
    this.stage = measureStage();
    this.margin = Math.max(20, Math.round(this.stage.w * 0.065));
    this.cameras.main.setOrigin(0, 0).setZoom(pixelRatio()).setBackgroundColor(COLORS.ivory);
    this.build(first);
  }
}
