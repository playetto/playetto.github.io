import { expect, type CDPSession, type Page } from '@playwright/test';
import { read } from '../../src/games/unblock/core/notation';
import { boardOf, type Board, type Move, OUT } from '../../src/games/unblock/core/rules';
import { LEVELS, minimumOf } from '../../src/games/unblock/data/levels';

export const boardAt = (level: number): Board => boardOf(LEVELS[level - 1]!.layout);
export const solutionOf = (level: number): readonly Move[] => read(boardAt(level), LEVELS[level - 1]!.solution);

/** A save with the first levels cleared in the fewest moves. */
export const unblockSave = (upTo: number, settings: object = {}) =>
  JSON.stringify({ schema: 1, game: 'unblock', lastPlayed: null, records: Object.fromEntries(LEVELS.slice(0, upTo).map((l) => [l.id, { stars: 3, bestMoves: minimumOf(l), completions: 1 }])), settings });

/** Plays NUDGETTO with a finger on what is on screen. */
export class Unblocker {
  private constructor(
    readonly page: Page,
    private readonly touch: CDPSession,
  ) {}

  static async attach(page: Page): Promise<Unblocker> {
    return new Unblocker(page, await page.context().newCDPSession(page));
  }

  static async open(page: Page, screen = '', { cleared = 0, settings = {} } = {}): Promise<Unblocker> {
    if (cleared > 0 || Object.keys(settings).length > 0) {
      await page.addInitScript((save) => {
        if (!localStorage.getItem('puzzles:game:unblock')) localStorage.setItem('puzzles:game:unblock', save);
      }, unblockSave(cleared, settings));
    }
    await page.goto(`/#unblock${screen && `-${screen}`}`);
    await expect(page.locator('.unblock-game > section')).toBeVisible();
    return Unblocker.attach(page);
  }

  block = (id: string) => this.page.locator(`.unblock-game .block[data-block="${id}"]`);
  count = () => this.page.locator('.count strong');
  message = () => this.page.locator('.message');
  result = () => this.page.locator('.result');
  press = (action: string) => this.page.locator(`.unblock-game [data-do="${action}"]`).tap();

  /** Side of a cell on this screen, in pixels. */
  async unit(): Promise<number> {
    const read = () => this.page.locator('.board').evaluate((e) => parseFloat(getComputedStyle(e).getPropertyValue('--unit')) || 0);
    await expect.poll(read).toBeGreaterThan(0);
    return read();
  }

  /** Where a block says it is, counted from 0. */
  async at(id: string): Promise<number> {
    return Number(await this.block(id).getAttribute('aria-valuenow')) - 1;
  }

  /** Puts a finger on a block and moves it by some cells, right and down. The finger stays. */
  async pull(id: string, right: number, down: number, steps = 5): Promise<void> {
    const unit = await this.unit();
    const box = (await this.block(id).boundingBox())!;
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await this.send('touchStart', x, y);
    for (let i = 1; i <= steps; i++) await this.send('touchMove', x + (right * unit * i) / steps, y + (down * unit * i) / steps);
  }

  async letGo(): Promise<void> {
    await this.touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  /** The phone takes the finger away, as it does for a gesture of its own. */
  async cancel(): Promise<void> {
    await this.touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  }

  /** Slides a block along its own line. */
  async slide(id: string, cells: number, steps?: number): Promise<void> {
    const across = (await this.block(id).getAttribute('aria-orientation')) === 'horizontal';
    await this.pull(id, across ? cells : 0, across ? 0 : cells, steps);
    await this.letGo();
  }

  /** Makes moves one after another, without waiting for the blocks to settle. */
  async play(board: Board, moves: readonly Move[]): Promise<void> {
    const before = Number(await this.count().textContent());
    for (const [i, { block, from, to }] of moves.entries()) {
      // To the exit, a little past the edge is enough. The block goes the rest of the way by itself.
      await this.slide(board.blocks[block]!.id, to === OUT ? 4.3 - from : to - from, 3);
      await expect(this.count()).toHaveText(String(before + i + 1));
    }
  }

  async solve(level: number): Promise<void> {
    await this.play(boardAt(level), solutionOf(level));
    await expect(this.result()).toBeVisible();
  }

  /** Where every block is drawn, in cells, once nothing moves. */
  async drawn(): Promise<Record<string, [x: number, y: number]>> {
    await this.page.waitForFunction(() => document.querySelector('.stage')!.getAnimations({ subtree: true }).every((a) => a.playState !== 'running' || (a as CSSAnimation).animationName));
    const unit = await this.unit();
    return this.page.locator('.unblock-game .block').evaluateAll(
      (all, cell) =>
        Object.fromEntries(
          all.map((e) => {
            const { m41, m42 } = new DOMMatrix(getComputedStyle(e).transform);
            return [(e as HTMLElement).dataset.block!, [m41 / cell, m42 / cell] as [number, number]];
          }),
        ),
      unit,
    );
  }

  async send(type: 'touchStart' | 'touchMove', x: number, y: number): Promise<void> {
    await this.touch.send('Input.dispatchTouchEvent', { type, touchPoints: [{ x, y }] });
  }
}
