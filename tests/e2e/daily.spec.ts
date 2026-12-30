import { expect, test, type Page } from '@playwright/test';
import type { Cell } from '../../src/games/one-line/core/types';
import { Board } from '../../src/games/one-line/core/Board';
import { dailyLevel } from '../../src/games/one-line/core/daily';
import { solve } from '../../src/games/one-line/core/solver';
import { dateOfDay } from '../../src/shared/daily/calendar';
import { Player } from './player';

const solution = (day: string): Cell[] => solve(Board.fromLevel(dailyLevel(dateOfDay(day))))!.path;
const board = (page: Page) => page.locator('.daily-page .board').innerHTML();
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('puzzles:game:one-line') ?? '{"records":{}}').records);

/** A clock that runs, and can be moved. Midnight is local, in Taipei. */
test.use({ timezoneId: 'Asia/Taipei', locale: 'en-GB' });
const at = (time: string) => new Date(`${time}+08:00`);

async function openDaily(page: Page): Promise<void> {
  await page.goto('/#daily');
  await expect(page.locator('.daily-page .board svg')).toBeVisible();
}

async function playToday(page: Page, day: string): Promise<Player> {
  const player = await Player.attach(page);
  await player.scene('Game');
  await player.draw(solution(day), 2);
  await player.scene('Complete');
  return player;
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('solving today earns one stamp, and solving it again earns no other', async ({ page }) => {
  await page.clock.install({ time: at('2026-12-24T10:00:00') });
  await openDaily(page);
  await expect(page.locator('.date')).toHaveText('24 December');
  await expect(page.locator('[data-figure=streak] dd')).toHaveText('0');
  await page.locator('.page .bar').first().tap();
  let player = await playToday(page, '2026-12-24');
  const words = () => page.evaluate(() => window.__ONE_LINE__!.scene.getScene('Complete').children.list.map((o) => (o as { text?: string }).text));
  expect(await words()).toContain('You earned the stamp for this day.');

  await player.tap('replay');
  player = await playToday(page, '2026-12-24');
  expect(await words()).toContain('You already have the stamp for this day.');
  await player.tap('exit');

  await openDaily(page);
  await expect(page.locator('[data-figure=streak] dd')).toHaveText('1');
  await expect(page.locator('.page .bar').first()).toHaveText('Play it again');
  await page.locator('.bar.quiet').tap();
  await expect(page.locator('[data-figure=stamps] dd')).toHaveText('1');
  await expect(page.locator('.calendar .solved')).toHaveCount(1);
  expect((await saved(page))['daily-2026-12-24']).toMatchObject({ completions: 2, stars: 3 });

  await page.reload();
  await expect(page.locator('[data-figure=stamps] dd')).toHaveText('1');
  await expect(page.locator('[data-figure=completed] dd'), 'a daily puzzle is not one of the 30 levels').toHaveText('0');
});

test('at midnight the open page moves to the new day by itself: new date, new puzzle, streak kept', async ({ page }) => {
  await page.clock.install({ time: at('2026-12-24T23:50:00') });
  await openDaily(page);
  await page.locator('.page .bar').first().tap();
  const player = await playToday(page, '2026-12-24');
  await player.tap('exit');
  await openDaily(page);
  await expect(page.locator('[data-figure=next] dd')).toHaveText(/^0 h \d+ min$/);
  const before = await board(page);

  await page.clock.fastForward('12:00');
  await expect(page.locator('.date')).toHaveText('25 December');
  await expect(page.locator('.page .bar').first()).toHaveText('Play today’s puzzle');
  await expect(page.locator('.daily-page .board svg')).toBeVisible();
  expect(await board(page)).not.toBe(before);
  await expect(page.locator('[data-figure=streak] dd')).toHaveText('1');

  await page.locator('.page .bar').first().tap();
  await playToday(page, '2026-12-25');
  await openDaily(page);
  await expect(page.locator('[data-figure=streak] dd')).toHaveText('2');
  expect(Object.keys(await saved(page))).toEqual(['daily-2026-12-24', 'daily-2026-12-25']);
});

test('the homepage follows the date too, also after a night in the background', async ({ page }) => {
  await page.clock.install({ time: at('2026-12-24T22:00:00') });
  await page.goto('/');
  await expect(page.locator('.daily')).toContainText('24 December');
  // Asleep: no timer runs. The day is noticed when the page comes back.
  await page.clock.setSystemTime(at('2026-12-27T08:00:00'));
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await expect(page.locator('.daily')).toContainText('27 December');
});

test('a missed day ends the streak', async ({ page }) => {
  await page.clock.install({ time: at('2026-12-24T12:00:00') });
  await page.addInitScript(() => {
    const record = { stars: 3, bestMoves: 10, completions: 1 };
    const records = Object.fromEntries(['20', '21', '22'].map((d) => [`daily-2026-12-${d}`, record]));
    if (!localStorage.getItem('puzzles:game:one-line')) localStorage.setItem('puzzles:game:one-line', JSON.stringify({ schema: 1, game: 'one-line', lastPlayed: null, records, settings: {} }));
  });
  await page.goto('/#progress');
  await expect(page.locator('[data-figure=streak] dd')).toHaveText('0');
  await expect(page.locator('[data-figure=longest] dd')).toHaveText('3');
  await expect(page.locator('[data-figure=stamps] dd')).toHaveText('3');
});

test('midnight during a game: an untouched board changes, a started one can be finished for its own day', async ({ page }) => {
  await page.clock.install({ time: at('2026-12-24T23:55:00') });
  await page.goto('/#one-line-daily');
  const player = await Player.attach(page);
  await player.scene('Game');
  const dayOnBoard = () => page.evaluate(() => (window.__ONE_LINE__!.scene.getScene('Game') as unknown as { level: { id: string } }).level.id);
  expect(await dayOnBoard()).toBe('daily-2026-12-24');
  await page.clock.fastForward('06:00');
  await expect.poll(dayOnBoard).toBe('daily-2026-12-25');

  await player.scene('Game');
  const route = solution('2026-12-25');
  await player.draw(route.slice(0, 4), 2);
  await page.clock.fastForward('24:00:00');
  await page.waitForTimeout(400);
  expect(await dayOnBoard()).toBe('daily-2026-12-25');
  expect((await player.state()).moves).toBe(3);
  await player.draw(route.slice(3), 2);
  await player.scene('Complete');
  expect(Object.keys(await saved(page))).toEqual(['daily-2026-12-25']);
});

test('the same date gives the same board on another device in another country', async ({ browser }) => {
  const boards: string[] = [];
  for (const [timezoneId, time] of [['Asia/Taipei', '2026-12-26T09:00:00+08:00'], ['America/Los_Angeles', '2026-12-26T21:00:00-08:00']] as const) {
    const context = await browser.newContext({ timezoneId, locale: 'en-GB' });
    const page = await context.newPage();
    await page.clock.install({ time: new Date(time) });
    await page.goto(new URL('/#daily', test.info().project.use.baseURL).href);
    await expect(page.locator('.date')).toHaveText('26 December');
    await expect(page.locator('.board svg')).toBeVisible();
    boards.push(await board(page));
    await context.close();
  }
  expect(boards[1]).toBe(boards[0]);
});

test('the record can be paged back to the first month and no further', async ({ page }) => {
  await page.clock.install({ time: at('2027-02-10T12:00:00') });
  await page.addInitScript(() => {
    const record = { stars: 2, bestMoves: 10, completions: 1 };
    localStorage.setItem('puzzles:game:one-line', JSON.stringify({ schema: 1, game: 'one-line', lastPlayed: null, records: { 'daily-2026-12-31': record, 'daily-2027-01-01': record }, settings: {} }));
  });
  await page.goto('/#progress');
  const [back, forward] = [page.getByLabel('Previous month'), page.getByLabel('Next month')];
  await expect(page.locator('.month h3')).toHaveText('February 2027');
  await expect(forward).toBeDisabled();
  await back.tap();
  await expect(page.locator('.calendar .solved')).toHaveText(['1']);
  await back.tap();
  await expect(page.locator('.month h3')).toHaveText('December 2026');
  await expect(page.getByLabel('31 December, solved, stars: 2')).toBeVisible();
  await expect(back).toBeDisabled();
  await forward.tap();
  await expect(page.locator('.month h3')).toHaveText('January 2027');
});

test('personal bests and recent games come from what was played', async ({ page }) => {
  await page.clock.install({ time: at('2026-12-24T10:00:00') });
  await page.goto('/#progress');
  // Thirty levels in each of the four games.
  await expect(page.locator('.bests li')).toHaveCount(120);
  await expect(page.locator('.bests .none')).toHaveCount(120);
  await expect(page.locator('.recent')).toHaveCount(0);

  await page.goto('/#one-line-level-1');
  const player = await Player.attach(page);
  await player.scene('Game');
  // Two moves over par: a best, but not one that cannot be beaten.
  await player.draw([[1, 1], [0, 1], [0, 2], [0, 3], [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [4, 1]].map(([row, col]) => ({ row: row!, col: col! })), 2);
  await player.scene('Complete');
  await player.tap('exit');
  // Leaving the game leads back to where it was opened from.
  await expect(page.locator('h1')).toHaveText('My progress');
  await expect(page.getByLabel('Level 1: 9, stars: 2')).toHaveClass('');
  await expect(page.locator('.bests .none')).toHaveCount(119);
  await expect(page.locator('.recent h3')).toHaveText(['TRACETTO']);
  await expect(page.locator('.recent')).toContainText('today');
});

test.describe('sharing', () => {
  /** Gives the page a share sheet that notes what it was asked to share. */
  const withShareSheet = (page: Page, takesPictures: boolean) =>
    page.addInitScript((pictures) => {
      const calls: { text?: string; files: string[] }[] = [];
      Object.assign(window, { shared: calls });
      Object.defineProperty(navigator, 'canShare', { value: (data: ShareData) => pictures || !data.files });
      Object.defineProperty(navigator, 'share', { value: async (data: ShareData) => void calls.push({ text: data.text, files: (data.files ?? []).map((f) => `${f.name} ${f.type}`) }) });
    }, takesPictures);
  const calls = (page: Page) => page.evaluate(() => (window as unknown as { shared: unknown }).shared);

  async function finishLevelOne(page: Page): Promise<void> {
    await page.goto('/#one-line-level-1');
    const player = await Player.attach(page);
    await player.scene('Game');
    await player.draw([[1, 1], [1, 2], [1, 3], [2, 3], [3, 3], [4, 3], [4, 2], [4, 1]].map(([row, col]) => ({ row: row!, col: col! })), 2);
    await player.scene('Complete');
    await page.waitForTimeout(600);
    await player.tap('share');
    await expect(page.locator('.share img')).toBeVisible();
  }
  const text = 'TRACETTO\nLevel 1\nPerfect, 7 moves, par 7\n★★★\nPLAYETTO';

  test('uses the phone’s share sheet, with the picture and the words', async ({ page }) => {
    await withShareSheet(page, true);
    await finishLevelOne(page);
    await page.locator('[data-action=share]').tap();
    await expect.poll(() => calls(page)).toEqual([{ text, files: ['tracetto.png image/png'] }]);
  });

  test('shares the words where pictures are not taken', async ({ page }) => {
    await withShareSheet(page, false);
    await finishLevelOne(page);
    await page.locator('[data-action=share]').tap();
    await expect.poll(() => calls(page)).toEqual([{ text, files: [] }]);
  });

  test('falls back to copying where there is no share sheet, or it refuses', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'canShare', { value: () => true });
      Object.defineProperty(navigator, 'share', { value: () => Promise.reject(new DOMException('no', 'NotAllowedError')) });
    });
    await finishLevelOne(page);
    await page.locator('[data-action=share]').tap();
    await expect(page.locator('.share [role=status]')).toHaveText('Sharing is blocked here, so the result was copied as text.');
    await expect(page.locator('[data-action=share]')).toBeHidden();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(text);
  });
});
