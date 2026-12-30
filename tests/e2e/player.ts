import type { CDPSession, Page } from '@playwright/test';
import { Board } from '../../src/games/one-line/core/Board';
import { solve } from '../../src/games/one-line/core/solver';
import type { Cell } from '../../src/games/one-line/core/types';
import { LEVELS } from '../../src/games/one-line/data/levels';
import type { GameScene } from '../../src/games/one-line/scenes/GameScene';

/** The route the solver finds for a level, from START to END. */
export const routeFor = (level: number): Cell[] => solve(Board.fromLevel(LEVELS[level - 1]!))!.path;

export interface GameState {
  moves: number;
  status: string;
  trail: string;
  missing: number;
}

/** Plays the game the way a person does: with a finger, on what is on screen. */
export class Player {
  private constructor(readonly page: Page, private readonly touch: CDPSession) {}

  /**
   * Opens TRACETTO. `save` is written in the format of version 0.2.0, under its old key,
   * so every test that uses one also goes through the migration.
   */
  static async start(page: Page, save?: object): Promise<Player> {
    if (save) {
      await page.addInitScript((data) => {
        if (!sessionStorage.getItem('seeded')) localStorage.setItem('one-line:save', data);
        sessionStorage.setItem('seeded', 'yes');
      }, JSON.stringify(save));
    }
    await page.goto('/#one-line');
    const player = new Player(page, await page.context().newCDPSession(page));
    await player.scene('Home');
    return player;
  }

  /** Takes over a page that is already open. */
  static async attach(page: Page): Promise<Player> {
    return new Player(page, await page.context().newCDPSession(page));
  }

  /** Opens TRACETTO's start screen by its address. */
  async home(): Promise<void> {
    await this.page.goto('/#one-line');
    await this.scene('Home');
  }

  /** Waits until a scene is running and its fade has finished. */
  async scene(name: string): Promise<void> {
    await this.page.waitForFunction((key) => {
      const game = window.__ONE_LINE__;
      if (!game?.scene.isActive(key)) return false;
      const camera = game.scene.getScene(key).cameras.main;
      return !camera.fadeEffect.isRunning;
    }, name);
  }

  async tap(control: string): Promise<void> {
    const { x, y } = await this.find(control);
    await this.page.touchscreen.tap(x, y);
  }

  /** The same with a mouse. */
  async click(control: string): Promise<void> {
    const { x, y } = await this.find(control);
    await this.page.mouse.click(x, y);
  }

  private async find(control: string): Promise<{ x: number; y: number }> {
    const at = await this.page.evaluate((name) => {
      const game = window.__ONE_LINE__!;
      const scene = game.scene.getScenes(true)[0] as GameScene;
      const area = scene.controls.get(name)?.area;
      return area ? { x: area.x + area.w / 2, y: area.y + area.h / 2 } : null;
    }, control);
    if (!at) throw new Error(`No control called "${control}" on screen`);
    return at;
  }

  async at(cell: Cell): Promise<{ x: number; y: number }> {
    return this.page.evaluate((c) => {
      const scene = window.__ONE_LINE__!.scene.getScene('Game') as GameScene;
      return { ...scene.view.geometry.center(c) };
    }, cell);
  }

  async down(cell: Cell): Promise<void> {
    await this.send('touchStart', await this.at(cell));
  }

  async slide(cells: readonly Cell[], steps = 4): Promise<void> {
    for (const cell of cells) {
      const to = await this.at(cell);
      const from = this.finger;
      for (let i = 1; i <= steps; i++) {
        await this.send('touchMove', { x: from.x + ((to.x - from.x) * i) / steps, y: from.y + ((to.y - from.y) * i) / steps });
      }
    }
  }

  async up(): Promise<void> {
    await this.touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  /** One continuous stroke through the given cells. */
  async draw(cells: readonly Cell[], steps?: number): Promise<void> {
    await this.down(cells[0]!);
    await this.slide(cells.slice(1), steps);
    await this.up();
  }

  async state(): Promise<GameState> {
    return this.page.evaluate(() => {
      const { path } = window.__ONE_LINE__!.scene.getScene('Game') as GameScene;
      return {
        moves: path.moves,
        status: path.status,
        trail: path.cells.map((c) => `${c.row}${c.col}`).join(' '),
        missing: path.missing.length,
      };
    });
  }

  private finger = { x: 0, y: 0 };

  private async send(type: 'touchStart' | 'touchMove', at: { x: number; y: number }): Promise<void> {
    this.finger = at;
    await this.touch.send('Input.dispatchTouchEvent', { type, touchPoints: [at] });
  }
}
