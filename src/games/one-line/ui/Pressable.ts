import type Phaser from 'phaser';
import type { Rect } from '../render/boardArt';

export interface PressableOptions {
  /** Unique within the scene. Used by the tests to find the control. */
  readonly name: string;
  readonly area: Rect;
  readonly onPress: () => void;
  /** Called whenever the control should look different. */
  readonly paint: (state: { readonly down: boolean; readonly enabled: boolean }) => void;
  readonly enabled?: boolean;
  /** Keep firing while held, for undo. */
  readonly repeat?: boolean;
}

const REPEAT_DELAY = 380;
const REPEAT_EVERY = 90;

/** Touch behaviour shared by every control: press, slide off to cancel, optional hold to repeat. */
export class Pressable {
  readonly name: string;
  readonly area: Rect;
  private readonly zone: Phaser.GameObjects.Zone;
  private down = false;
  private repeated = false;
  private on: boolean;
  private timer: Phaser.Time.TimerEvent | null = null;

  constructor(private readonly scene: Phaser.Scene, private readonly options: PressableOptions) {
    const { area, name } = options;
    this.name = name;
    this.area = area;
    this.on = options.enabled ?? true;
    this.zone = scene.add.zone(area.x, area.y, area.w, area.h).setOrigin(0, 0).setInteractive({ useHandCursor: true });
    this.zone.on('pointerdown', () => this.press());
    this.zone.on('pointerup', () => this.lift());
    this.zone.on('pointerout', () => this.cancel());
    this.zone.once('destroy', () => this.timer?.remove());
    this.paint();
  }

  get enabled(): boolean {
    return this.on;
  }

  setEnabled(enabled: boolean): void {
    if (this.on === enabled) return;
    this.on = enabled;
    if (!enabled) this.cancel();
    this.paint();
  }

  private press(): void {
    if (!this.on) return;
    this.down = true;
    this.repeated = false;
    this.paint();
    if (!this.options.repeat) return;
    this.timer = this.scene.time.addEvent({
      delay: REPEAT_EVERY,
      startAt: REPEAT_EVERY - REPEAT_DELAY,
      loop: true,
      callback: () => {
        this.repeated = true;
        this.options.onPress();
      },
    });
  }

  private lift(): void {
    if (!this.down) return;
    const fire = !this.repeated;
    this.cancel();
    if (fire) this.options.onPress();
  }

  private cancel(): void {
    this.timer?.remove();
    this.timer = null;
    if (!this.down) return;
    this.down = false;
    this.paint();
  }

  private paint(): void {
    this.options.paint({ down: this.down, enabled: this.on });
  }
}
