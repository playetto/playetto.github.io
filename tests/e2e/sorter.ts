import { expect, type Page } from '@playwright/test';
import { CAPACITY, type Position } from '../../src/games/sort-it/core/rules';
import { solve } from '../../src/games/sort-it/core/solver';
import { LEVELS } from '../../src/games/sort-it/data/levels';
import { positionOf } from '../../src/games/sort-it/data/position';

const NAMES = ['terracotta', 'sage', 'butter', 'sand', 'mist blue', 'dusty rose'];

export const startOf = (level: number): Position => positionOf(LEVELS[level - 1]!);

/** The taps of the shortest solution of a level: source, target, source, target. */
export function solutionTaps(level: number, from: Position = startOf(level)): number[] {
  const solution = solve(from);
  if (solution.status !== 'solved') throw new Error(`Level ${level} is ${solution.status}`);
  return solution.moves.flatMap((move) => [move.from, move.to]);
}

/** A save with the first levels cleared at par. */
export const sortSave = (upTo: number, settings: object = {}) =>
  JSON.stringify({ schema: 1, game: 'sort-it', lastPlayed: null, records: Object.fromEntries(LEVELS.slice(0, upTo).map((l) => [l.id, { stars: 3, bestMoves: l.par, completions: 1 }])), settings });

/** Plays SORTETTO with a finger on what is on screen, and reads the board the way a screen reader does. */
export class Sorter {
  private last = -1;

  constructor(readonly page: Page) {}

  static async open(page: Page, screen = '', { cleared = 0, settings = {} } = {}): Promise<Sorter> {
    if (cleared > 0 || Object.keys(settings).length > 0) {
      await page.addInitScript((save) => {
        if (!localStorage.getItem('puzzles:game:sort-it')) localStorage.setItem('puzzles:game:sort-it', save);
      }, sortSave(cleared, settings));
    }
    await page.goto(`/#sort-it${screen && `-${screen}`}`);
    await expect(page.locator('.sort-it > section')).toBeVisible();
    return new Sorter(page);
  }

  async tap(tube: number): Promise<void> {
    // The game takes two taps on one tube in quick succession for a double tap. No person means them as two.
    if (tube === this.last) await this.page.waitForTimeout(240);
    this.last = tube;
    const { x, y } = await this.at(tube);
    await this.page.touchscreen.tap(x, y);
  }

  async tapAll(tubes: readonly number[]): Promise<void> {
    for (const tube of tubes) await this.tap(tube);
  }

  async at(tube: number): Promise<{ x: number; y: number }> {
    // A new level is laid out one frame after it appears. No finger is that fast, but this one is.
    const button = this.page.locator(`[data-tube="${tube}"]`);
    await expect.poll(async () => (await button.boundingBox())?.width ?? 0).toBeGreaterThan(0);
    const box = (await button.boundingBox())!;
    return { x: box.x + box.width / 2, y: box.y + box.height * 0.6 };
  }

  /** The position, read from the labels of the tubes. */
  async position(): Promise<Position> {
    const labels = await this.page.locator('[data-tube]').evaluateAll((all) => all.map((tube) => tube.getAttribute('aria-label')!));
    return labels.map((label) => {
      const said = label.slice(label.indexOf(':') + 2);
      if (said === 'empty') return [];
      const done = /finished, (.*)/.exec(said);
      if (done) return Array.from({ length: CAPACITY }, () => NAMES.indexOf(done[1]!));
      return said.split(', ').map((name) => NAMES.indexOf(name)).reverse();
    });
  }

  /** How many balls are drawn in each tube, and whether each one is where it belongs. */
  async drawn(): Promise<{ count: number; tidy: boolean }[]> {
    return this.page.locator('.tube').evaluateAll((tubes) =>
      tubes.map((tube) => {
        const { left } = tube.getBoundingClientRect();
        const balls = [...tube.querySelectorAll('.ball')].map((ball) => ball.getBoundingClientRect());
        const centred = balls.every((ball) => Math.abs(ball.left + ball.width / 2 - left) < 1.5);
        const stacked = balls.every((ball, i) => i === 0 || ball.top < balls[i - 1]!.top - ball.height * 0.9);
        return { count: balls.length, tidy: centred && stacked };
      }),
    );
  }

  moves = () => this.page.locator('.count strong');
  message = () => this.page.locator('.message');
  result = () => this.page.locator('.result');
  press = (action: string) => this.page.locator(`.sort-it [data-do="${action}"]`).tap();
}
