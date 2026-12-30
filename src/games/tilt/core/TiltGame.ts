import { reaches } from '../physics/search';
import { inCup, restOf, simulate } from '../physics/simulate';
import { NOTCH, type Rest, type Run, type Scene, type Tilt } from '../physics/types';

/** How far a platform turns to either side when its level does not say. */
export const DEFAULT_MAX = 15;
export const degrees = (notch: number): number => notch * NOTCH;

/** One level being played. It goes from one board at rest to the next, so there is always a clear step to undo. */
export class TiltGame {
  private readonly past: { readonly rest: Rest; readonly tilt: Tilt; readonly run: Run }[] = [];

  constructor(readonly scene: Scene) {}

  get rest(): Rest {
    return this.past.at(-1)?.run.rest ?? restOf(this.scene);
  }

  /** Tilts so far. An undone tilt no longer counts. */
  get tilts(): number {
    return this.past.length;
  }

  get history(): readonly Tilt[] {
    return this.past.map(({ tilt }) => tilt);
  }

  get solved(): boolean {
    return this.past.at(-1)?.run.solved ?? false;
  }

  /** A light ball fell off the board. Nothing but undo helps. */
  get lost(): boolean {
    return this.past.at(-1)?.run.lost ?? false;
  }

  maxOf(platform: number): number {
    return this.scene.platforms[platform]?.max ?? DEFAULT_MAX;
  }

  /** No platform can reach a ball that still has to go somewhere, and nothing else could push it. */
  get stuck(): boolean {
    const { scene, rest } = this;
    if (this.solved || this.lost || scene.seesaws?.length || scene.balls.some(({ kind }) => kind === 'heavy')) return false;
    const waiting = rest.balls.filter((ball) => !scene.cups.some((cup) => inCup(ball, cup)));
    return waiting.every((ball) => scene.platforms.every((_, platform) => !reaches(scene, { ...rest, balls: [ball] }, platform)));
  }

  /** Turns a platform and lets everything come to rest. Null if there is nothing to do. */
  tilt(platform: number, to: number, record = true): Run | null {
    const { rest } = this;
    if (this.solved || this.lost || !Number.isInteger(to) || !this.scene.platforms[platform] || Math.abs(to) > this.maxOf(platform) || rest.platforms[platform] === to) return null;
    const tilt = { platform, to };
    const run = simulate(this.scene, rest, tilt, record);
    this.past.push({ rest, tilt, run });
    return run;
  }

  /** Back to exactly the board before the last tilt. */
  undo(): boolean {
    return this.past.pop() !== undefined;
  }

  restart(): void {
    this.past.length = 0;
  }
}
