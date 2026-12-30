import { expect, test, type Page } from '@playwright/test';
import { Player, routeFor } from './player';
import { solutionTaps, Sorter } from './sorter';
import { Tilter } from './tilter';
import { Unblocker } from './unblocker';

/**
 * A page inside Claude whose browser storage is empty at every load, as it was found to be in some apps.
 * The account's database lives outside the page, here in the test.
 */
async function forgetfulApp(page: Page, { delay = 0 } = {}): Promise<Map<string, unknown>> {
  const account = new Map<string, unknown>();
  await page.exposeFunction('accountRead', (path: string) => account.get(path) ?? null);
  await page.exposeFunction('accountWrite', (path: string, value: unknown) => void account.set(path, value));
  await page.addInitScript((wait) => {
    localStorage.clear();
    sessionStorage.clear();
    const { accountRead, accountWrite } = window as unknown as { accountRead(path: string): Promise<object | null>; accountWrite(path: string, value: object): Promise<void> };
    const db = {
      doc: (path: string) => ({
        get: async () => {
          await new Promise((resolve) => setTimeout(resolve, wait));
          const value = await accountRead(path);
          return { exists: value !== null, data: () => value ?? undefined, metadata: { fromCache: false } };
        },
        set: (value: object) => accountWrite(path, value),
      }),
    };
    Object.assign(window, { claude: { use: async (name: string) => (name === 'db' ? db : { id: async () => 'player' }) } });
  }, delay);
  return account;
}

test('TRACETTO: a finished level is still there after a refresh that empties the browser', async ({ page }) => {
  const account = await forgetfulApp(page);
  await page.goto('/#one-line-level-1');
  const player = await Player.attach(page);
  await player.scene('Game');
  await player.draw(routeFor(1));
  await player.scene('Complete');
  await expect.poll(() => (account.get('data/users/player/one-line') as { records: object })?.records).toMatchObject({ 'level-001': { stars: 3 } });

  await page.goto('/#');
  await page.reload();
  await expect(page.locator('.featured .figure strong')).toHaveText('1/30');
  await page.reload();
  await expect(page.locator('.featured .figure strong')).toHaveText('1/30');
});

test('SORTETTO: a finished level, its unlock and the settings survive a refresh that empties the browser', async ({ page }) => {
  await forgetfulApp(page, { delay: 300 });
  const sorter = await Sorter.open(page, 'options');
  await page.locator('[data-name=marks][data-value=on]').tap();
  await page.goto('/#sort-it-level-1');
  await sorter.tapAll(solutionTaps(1));
  await expect(sorter.result()).toBeVisible();
  await page.waitForTimeout(700);

  // Straight to the second level: it waits for the account instead of finding it locked.
  await page.goto('/#sort-it-level-2');
  await page.reload();
  await expect(page.locator('.play h1')).toContainText('Level 2');
  await expect(page.locator('.ball').first().locator('path')).toHaveCount(1);
  await sorter.press('back');
  await expect(page.locator('.level.done')).toHaveCount(1);
});

test('WOBBLETTO: a finished level, its unlock and the settings survive a refresh that empties the browser', async ({ page }) => {
  const account = await forgetfulApp(page, { delay: 300 });
  const older = { schema: 1, game: 'sort-it', lastPlayed: null, records: { 'sort-001': { stars: 3, bestMoves: 3, completions: 1 } }, settings: {} };
  account.set('data/users/player/sort-it', older);
  const tilter = await Tilter.open(page, 'options');
  await page.locator('[data-name=sound][data-value=off]').tap();
  await page.goto('/#tilt-level-1');
  await tilter.solve(1);
  await page.waitForTimeout(700);

  await page.goto('/#tilt-level-2');
  await page.reload();
  await expect(page.locator('.play h1')).toContainText('Level 2');
  await tilter.press('back');
  await expect(page.locator('.level.done')).toHaveCount(1);
  await page.goto('/#tilt-options');
  await expect(page.locator('[data-name=sound][data-value=off]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/#');
  await expect(page.locator('.card[data-game=sort-it] .count'), 'the other records are as they were').toHaveText('1 of 30 levels');
  expect((account.get('data/users/player/sort-it') as typeof older).records).toEqual(older.records);
});

test('NUDGETTO: a finished level, its unlock and the settings survive a refresh that empties the browser', async ({ page }) => {
  const account = await forgetfulApp(page, { delay: 300 });
  // What a player has from before NUDGETTO existed.
  const older = {
    'one-line': { schema: 1, game: 'one-line', lastPlayed: null, records: { 'level-001': { stars: 3, bestMoves: 7, completions: 1 } }, settings: {} },
    'sort-it': { schema: 1, game: 'sort-it', lastPlayed: null, records: { 'sort-001': { stars: 2, bestMoves: 5, completions: 1 } }, settings: {} },
    tilt: { schema: 1, game: 'tilt', lastPlayed: null, records: { 'tilt-001': { stars: 3, bestMoves: 1, completions: 2 } }, settings: { sound: false } },
  };
  for (const [id, save] of Object.entries(older)) account.set(`data/users/player/${id}`, save);
  const player = await Unblocker.open(page, 'options');
  await page.locator('[data-name=sound][data-value=off]').tap();
  await page.goto('/#unblock-level-1');
  await player.solve(1);
  await page.waitForTimeout(700);

  await page.goto('/#unblock-level-2');
  await page.reload();
  await expect(page.locator('.play h1')).toContainText('Level 2');
  await player.press('back');
  await expect(page.locator('.level.done')).toHaveCount(1);
  await page.goto('/#unblock-options');
  await expect(page.locator('[data-name=sound][data-value=off]')).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/#');
  for (const id of ['sort-it', 'tilt', 'unblock']) await expect(page.locator(`.card[data-game=${id}] .count`)).toHaveText('1 of 30 levels');
  for (const [id, save] of Object.entries(older)) expect((account.get(`data/users/player/${id}`) as typeof save).records, `${id} is as it was`).toEqual(save.records);
});

test('the settings say where records are, and a backup moves them to another browser', async ({ page, context, browser }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/#sort-it-level-1');
  await new Sorter(page).tapAll(solutionTaps(1));
  await expect(page.locator('.result')).toBeVisible();
  await page.goto('/#preferences');
  await expect(page.locator('[data-keeping]')).toHaveText(/this browser only/);
  await page.locator('[data-save=copy]').tap();
  await expect(page.locator('.answer')).toHaveText(/Copied/);
  const backup = await page.evaluate(() => navigator.clipboard.readText());

  const { baseURL, viewport, hasTouch, isMobile } = test.info().project.use;
  const other = await (await browser.newContext({ baseURL, viewport, hasTouch, isMobile })).newPage();
  await other.goto('/#preferences');
  await other.locator('#backup').fill('not a backup');
  await other.locator('[data-save=restore]').tap();
  await expect(other.locator('.answer')).toHaveText('This is not a PLAYETTO backup. Nothing was changed.');
  await other.locator('#backup').fill(backup);
  await other.locator('[data-save=restore]').tap();
  await expect(other.locator('.answer')).toHaveText('Restored. Levels added or improved: 1.');
  await other.goto('/#');
  await expect(other.locator('.card[data-game=sort-it] .count')).toHaveText('1 of 30 levels');
  await other.context().close();
});

test('inside Claude the settings confirm the account, and fit the screen', async ({ page }) => {
  await forgetfulApp(page);
  await page.goto('/#preferences');
  await expect(page.locator('[data-keeping=account]')).toContainText('Claude account');
  const wide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(wide).toBeLessThanOrEqual(0);
  for (const box of await page.locator('.saves button').evaluateAll((all) => all.map((button) => button.getBoundingClientRect().height))) expect(box).toBeGreaterThanOrEqual(44);
});
