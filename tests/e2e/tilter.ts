import { expect, type CDPSession, type Page } from '@playwright/test';
import { LEVELS, parOf } from '../../src/games/tilt/data/levels';
import { NOTCH, type Tilt } from '../../src/games/tilt/physics/types';

export const solutionOf = (level: number): readonly Tilt[] => LEVELS[level - 1]!.solution;

/** A save with the first levels cleared at par. */
export const tiltSave = (upTo: number, settings: object = {}) =>
  JSON.stringify({ schema: 1, game: 'tilt', lastPlayed: null, records: Object.fromEntries(LEVELS.slice(0, upTo).map((l) => [l.id, { stars: 3, bestMoves: parOf(l), completions: 1 }])), settings });

/** Plays WOBBLETTO with a finger on what is on screen. */
export class Tilter {
  private constructor(
    readonly page: Page,
    private readonly touch: CDPSession,
  ) {}

  static async attach(page: Page): Promise<Tilter> {
    return new Tilter(page, await page.context().newCDPSession(page));
  }

  static async open(page: Page, screen = '', { cleared = 0, settings = {} } = {}): Promise<Tilter> {
    if (cleared > 0 || Object.keys(settings).length > 0) {
      await page.addInitScript((save) => {
        if (!localStorage.getItem('puzzles:game:tilt')) localStorage.setItem('puzzles:game:tilt', save);
      }, tiltSave(cleared, settings));
    }
    await page.goto(`/#tilt${screen && `-${screen}`}`);
    await expect(page.locator('.tilt-game > section')).toBeVisible();
    return Tilter.attach(page);
  }

  /** Where a finger is on the platform when it stands at an angle, near one end. */
  private async spot(platform: number, notch: number, side: -1 | 1): Promise<{ x: number; y: number }> {
    // A new level is laid out one frame after it appears. No finger is that fast, but this one is.
    await expect.poll(async () => (await this.slider(platform).boundingBox())?.width ?? 0).toBeGreaterThan(0);
    const box = (await this.slider(platform).boundingBox())!;
    const angle = (notch * NOTCH * Math.PI) / 180;
    const reach = side * box.width * 0.44;
    return { x: box.x + box.width / 2 + reach * Math.cos(angle), y: box.y + box.height / 2 + reach * Math.sin(angle) };
  }

  /** Takes a platform by one end and turns it. */
  async aim({ platform, to }: Tilt, side: -1 | 1 = 1): Promise<void> {
    const from = await this.angle(platform) / NOTCH;
    await this.send('touchStart', await this.spot(platform, from, side));
    for (let i = 1; i <= 6; i++) await this.send('touchMove', await this.spot(platform, from + ((to - from) * i) / 6, side));
  }

  async letGo(): Promise<void> {
    await this.touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }

  /** The phone takes the finger away, as it does for a gesture of its own. */
  async cancel(): Promise<void> {
    await this.touch.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  }

  async tilt(tilt: Tilt, side?: -1 | 1): Promise<void> {
    await this.aim(tilt, side);
    await this.letGo();
  }

  /** Makes tilts one after another, as soon as each has been taken in. */
  async tiltAll(tilts: readonly Tilt[]): Promise<void> {
    const before = Number(await this.count().textContent());
    for (const [i, tilt] of tilts.entries()) {
      await this.tilt(tilt, i % 2 ? -1 : 1);
      await expect(this.count()).toHaveText(String(before + i + 1));
    }
  }

  async solve(level: number): Promise<void> {
    await this.tiltAll(solutionOf(level));
    await expect(this.result()).toBeVisible({ timeout: 20_000 });
  }

  /** What a platform says about itself, in degrees. */
  async angle(platform: number): Promise<number> {
    return Number(await this.slider(platform).getAttribute('aria-valuenow'));
  }

  /** The pieces as they are drawn: every ball and every platform. */
  async drawn(): Promise<string[]> {
    return this.page.locator('.play .piece').evaluateAll((all) => all.map((piece) => (piece as HTMLElement).classList.contains('gone') ? 'gone' : (piece as HTMLElement).style.transform));
  }

  /** Waits until nothing moves any more. */
  async still(): Promise<string[]> {
    let last = await this.drawn();
    for (let same = 0; same < 3; ) {
      await this.page.waitForTimeout(120);
      const now = await this.drawn();
      same = String(now) === String(last) ? same + 1 : 0;
      last = now;
    }
    return last;
  }

  slider = (platform: number) => this.page.locator(`.slider[data-platform="${platform}"]`);
  count = () => this.page.locator('.count strong');
  message = () => this.page.locator('.message');
  result = () => this.page.locator('.result');
  press = (action: string) => this.page.locator(`.tilt-game [data-do="${action}"]`).tap();

  async send(type: 'touchStart' | 'touchMove', at: { x: number; y: number }): Promise<void> {
    await this.touch.send('Input.dispatchTouchEvent', { type, touchPoints: [at] });
  }
}
