import { expect, test } from '@playwright/test';
import { Player, routeFor } from './player';
import { solutionTaps } from './sorter';
import { solutionOf } from './tilter';
import { boardAt, solutionOf as unblockSolution } from './unblocker';

test('desktop: open from the library, solve with the mouse, then with the keyboard, and come back', async ({ page }) => {
  await page.goto('/');
  await page.locator('.featured .bar').click();
  const player = await Player.attach(page);
  await player.scene('Home');
  await player.click('play');
  await player.scene('Game');

  const route = routeFor(1);
  const start = await player.at(route[0]!);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (const cell of route.slice(1)) {
    const { x, y } = await player.at(cell);
    await page.mouse.move(x, y, { steps: 3 });
  }
  await page.mouse.up();
  await player.scene('Complete');
  await page.waitForTimeout(600);
  await player.click('next');
  await player.scene('Game');

  const second = routeFor(2);
  for (let i = 1; i < second.length; i++) {
    const [rows, cols] = [second[i]!.row - second[i - 1]!.row, second[i]!.col - second[i - 1]!.col];
    await page.keyboard.press(rows ? (rows > 0 ? 'ArrowDown' : 'ArrowUp') : cols > 0 ? 'ArrowRight' : 'ArrowLeft');
  }
  await player.scene('Complete');
  await page.waitForTimeout(600);
  await player.click('exit');
  await expect(page.locator('.featured .figure strong')).toHaveText('2/30');
});

test('desktop: the homepage works from the keyboard alone', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.matches('.featured .bar'))) break;
  }
  await page.keyboard.press('Enter');
  const player = await Player.attach(page);
  await player.scene('Home');
});

for (const width of [1280, 1024, 1920]) {
  test(`desktop: nothing overflows at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    await page.waitForTimeout(200);
    const report = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth - innerWidth,
      wide: [...document.querySelectorAll<HTMLElement>('#platform *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 0.5).length,
      button: document.querySelector('.featured .bar')!.getBoundingClientRect().bottom <= innerHeight,
    }));
    expect(report).toEqual({ page: 0, wide: 0, button: true });
  });
}

test('desktop: SORTETTO with the mouse, then with the keyboard alone', async ({ page }) => {
  await page.goto('/#sort-it-level-1');
  await expect(page.locator('.board')).toBeVisible();
  for (const tube of solutionTaps(1)) await page.locator(`[data-tube="${tube}"]`).click();
  await expect(page.locator('.result h1')).toHaveText('WELL SORTED!');
  await page.locator('.result [data-do=next]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.play h1')).toContainText('Level 2');
  // The number keys, and Enter on a tube that has the focus.
  const [first, second, ...rest] = solutionTaps(2);
  await page.keyboard.press(String(first! + 1));
  await page.keyboard.press(String(second! + 1));
  await expect(page.locator('.count strong')).toHaveText('1');
  await page.keyboard.press('u');
  await expect(page.locator('.count strong')).toHaveText('0');
  for (const tube of [first!, second!, ...rest]) {
    await page.locator(`[data-tube="${tube}"]`).focus();
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.result .stars .on')).toHaveCount(3);
});

test('desktop: WOBBLETTO with the mouse, then with the keyboard alone', async ({ page }) => {
  await page.goto('/#tilt-level-1');
  const slider = page.locator('.slider').first();
  const box = (await slider.boundingBox())!;
  const [x, y, reach] = [box.x + box.width / 2, box.y + box.height / 2, box.width * 0.44];
  const angle = (solutionOf(1)[0]!.to * 2 * Math.PI) / 180;
  await page.mouse.move(x + reach, y);
  await page.mouse.down();
  await page.mouse.move(x + reach * Math.cos(angle), y + reach * Math.sin(angle), { steps: 5 });
  await page.mouse.up();
  await expect(page.locator('.result h1')).toHaveText('BALANCED!', { timeout: 20_000 });
  await page.locator('.result [data-do=next]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.play h1')).toContainText('Level 2');

  await slider.focus();
  await page.keyboard.press('ArrowRight');
  await expect(slider).toHaveAttribute('aria-valuetext', '2 degrees, right side down');
  await page.keyboard.press('Escape');
  await expect(slider).toHaveAttribute('aria-valuetext', 'level');
  await expect(page.locator('.count strong')).toHaveText('0');
  const { to } = solutionOf(2)[0]!;
  for (let i = 0; i < Math.abs(to); i++) await page.keyboard.press(to > 0 ? 'ArrowRight' : 'ArrowLeft');
  await page.keyboard.press('Enter');
  await expect(page.locator('.result .stars .on')).toHaveCount(3, { timeout: 20_000 });
});

test('desktop: NUDGETTO with the mouse, then with the keyboard alone', async ({ page }) => {
  await page.goto('/#unblock-level-1');
  const block = (id: string) => page.locator(`.block[data-block="${id}"]`);
  const drag = async (id: string, right: number, down: number): Promise<void> => {
    const box = (await block(id).boundingBox())!;
    const unit = Math.min(box.width, box.height);
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + right * unit, y + down * unit, { steps: 6 });
    await page.mouse.up();
  };
  await drag('A', 0, -1);
  await expect(page.locator('.count strong')).toHaveText('1');
  await drag('X', 5, 0);
  await expect(page.locator('.result h1')).toHaveText('PATH CLEARED!');
  await page.locator('.result [data-do=next]').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.play h1')).toContainText('Level 2');

  await block('A').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.held'), 'a tall block does not answer to sideways').toHaveCount(0);
  await page.keyboard.press('ArrowDown');
  await expect(block('A')).toHaveAttribute('aria-valuetext', 'row 2');
  await page.keyboard.press('Escape');
  await expect(block('A')).toHaveAttribute('aria-valuetext', 'row 1');
  await expect(page.locator('.count strong')).toHaveText('0');
  const board = boardAt(2);
  for (const { block: index, from, to } of unblockSolution(2)) {
    const { id, horizontal } = board.blocks[index]!;
    await block(id).focus();
    const key = horizontal ? (to > from ? 'ArrowRight' : 'ArrowLeft') : to > from ? 'ArrowDown' : 'ArrowUp';
    for (let i = 0; i < Math.abs(to - from); i++) await page.keyboard.press(key);
    await page.keyboard.press('Enter');
  }
  await expect(page.locator('.result .stars .on')).toHaveCount(3);
});
