import type Phaser from 'phaser';
import type { GameHost } from '../types';
import { LEVELS } from './data/levels';
import { LEVEL_IDS } from './data/ids';
import { today, type PuzzleRef } from './data/puzzles';
import type { Cell } from './core/types';
import type { ProgressStore } from './storage/ProgressStore';

export type SceneKey = 'Home' | 'Levels' | 'Game';

interface Destination {
  readonly scene: SceneKey;
  readonly data: object;
}

/** A line drawn part of the way, kept so the browser's back, forward and reload return to it. */
export interface Draft {
  readonly level: string;
  readonly cells: readonly Cell[];
  readonly hints: number;
}

/** What the navigator needs from a scene. BaseScene provides it. */
export interface NavigableScene extends Phaser.Scene {
  /** Fades out, then calls `then`. */
  leave(then: () => void): void;
  openOverlay(): void;
  closeOverlay(): void;
}

const OPTIONS = 'options';

/** The address of a screen: '' home, 'levels', 'level-7', 'daily'. */
export function screenFor(scene: SceneKey, data: { puzzle?: PuzzleRef } = {}): string {
  if (scene === 'Home') return '';
  if (scene === 'Levels') return 'levels';
  return data.puzzle?.kind === 'level' ? `level-${data.puzzle.index + 1}` : 'daily';
}

export function destinationFor(screen: string): Destination | null {
  if (screen === '') return { scene: 'Home', data: {} };
  if (screen === 'levels') return { scene: 'Levels', data: {} };
  if (screen === 'daily') return { scene: 'Game', data: { puzzle: today() } };
  const level = /^level-([1-9]\d*)$/.exec(screen);
  const index = level ? Number(level[1]) - 1 : -1;
  return LEVELS[index] ? { scene: 'Game', data: { puzzle: { kind: 'level', index } } } : null;
}

const isPuzzle = (screen: string | null): boolean => screen !== null && destinationFor(screen)?.scene === 'Game';

/**
 * Connects the scenes to the platform's addresses. Scenes ask to go somewhere, the platform updates
 * the browser history and answers through `show`, and only then does the scene change. The browser's
 * own buttons arrive through `show` as well, so there is a single way to move around.
 */
export class Navigator {
  private current: NavigableScene | null = null;
  /** The screen under any overlay. */
  private base: string | null = null;
  private overlay = false;
  private wanted: Destination | null = null;
  private started: Destination | null = null;
  private moving = false;

  constructor(private readonly game: Phaser.Game, private readonly host: GameHost, private readonly progress: ProgressStore) {}

  /** A scene wants to go to `screen`. */
  open(screen: string): void {
    if (screen === this.base && !this.overlay) {
      // "Play again": the same address, from the beginning.
      this.host.draft.set(null);
      this.start(destinationFor(screen)!);
      return;
    }
    // A finished or abandoned puzzle is not worth going back to, so what comes next takes its place.
    this.host.navigate(screen, { replace: isPuzzle(this.base) });
  }

  openOptions(): void {
    this.host.navigate(OPTIONS);
  }

  closeOptions(): void {
    this.host.navigate(this.base ?? '');
  }

  exit(): void {
    this.host.exit();
  }

  /** The platform says which screen the address stands for now. */
  show(screen: string): void {
    if (screen === OPTIONS) {
      if (!this.current || this.moving) this.host.navigate(this.base ?? '', { replace: true });
      else if (!this.overlay) {
        this.overlay = true;
        this.current.openOverlay();
      }
      return;
    }
    if (this.overlay) {
      this.overlay = false;
      this.current?.closeOverlay();
      if (screen === this.base) return;
    }

    const destination = destinationFor(screen);
    const puzzle = destination ? (destination.data as { puzzle?: PuzzleRef }).puzzle : undefined;
    const locked = puzzle?.kind === 'level' && !this.progress.isUnlocked(LEVEL_IDS, puzzle.index);
    if (!destination || locked) {
      this.host.navigate(locked ? 'levels' : '', { replace: true });
      return;
    }
    this.base = screen;
    this.start(destination);
  }

  /** Every scene reports here once it is on screen. */
  arrived(scene: NavigableScene): void {
    this.current = scene;
    this.moving = false;
    // The player moved on while this scene was still starting.
    if (this.wanted && this.wanted !== this.started) this.start(this.wanted);
  }

  draft(levelId: string): Draft | null {
    const draft = this.host.draft.get() as Partial<Draft> | null;
    return draft && draft.level === levelId && Array.isArray(draft.cells) ? (draft as Draft) : null;
  }

  saveDraft(draft: Draft | null): void {
    this.host.draft.set(draft);
  }

  private start(destination: Destination): void {
    this.wanted = destination;
    if (this.moving) return;
    this.moving = true;
    const scene = this.current;
    const enter = (): void => {
      this.started = this.wanted;
      const { scene: key, data } = this.wanted!;
      if (scene) scene.scene.start(key, data);
      else this.game.scene.start(key, data);
    };
    if (scene) scene.leave(enter);
    else enter();
  }
}
