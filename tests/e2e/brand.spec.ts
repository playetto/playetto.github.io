import { expect, test, type Page } from '@playwright/test';
import { LEVELS } from '../../src/games/one-line/data/levels';
import { Player } from './player';

/** Letter heights in pixels: the largest PLAYETTO on the page, and the smallest name of a game. */
const letters = (page: Page) =>
  page.evaluate(() => {
    const seen = (e: Element): boolean => e.getBoundingClientRect().height > 0;
    const brand = [...document.querySelectorAll('svg.primary, svg.wordmark')].filter(seen).map((svg) => {
      const word = svg.querySelector('g')!.getBoundingClientRect();
      // The round O reaches a little past the flat letters.
      return word.height / 1.05;
    });
    // Capitals are 0.7 of the type size in both typefaces.
    const games = [...document.querySelectorAll('.title')].filter(seen).map((title) => parseFloat(getComputedStyle(title).fontSize) * 0.7);
    return { brand: Math.max(0, ...brand), game: Math.min(...games) };
  });

const finished = JSON.stringify({ schema: 1, game: 'one-line', lastPlayed: null, records: Object.fromEntries(LEVELS.map((l) => [l.id, { stars: 3, bestMoves: l.par, completions: 1 }])), settings: {} });

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the games are always written larger than the platform', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.top').getByRole('img', { name: 'PLAYETTO' })).toBeVisible();
  const home = await letters(page);
  expect(home.brand).toBeGreaterThan(9);
  expect(home.brand).toBeLessThanOrEqual(home.game);
});

test('every platform page carries the brand, and names the window after it', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('PLAYETTO');
  await expect(page.locator('.strap')).toContainText('A Playground for the Mind.');
  await expect(page.locator('.library')).toContainText('Think. Play. Discover.');
  await expect(page.locator('.signature').getByRole('img', { name: 'PLAYETTO' })).toBeVisible();
  for (const where of ['daily', 'progress', 'preferences']) {
    await page.goto(`/#${where}`);
    await expect(page.locator('.top').getByRole('img', { name: 'PLAYETTO' }), where).toBeVisible();
    expect(await page.locator('h1').evaluate((h1) => getComputedStyle(h1).fontFamily), where).toMatch(/^"Space Grotesk"/);
  }
});

test('on butter the symbol is one colour, so no module disappears into the ground', async ({ page }) => {
  const fills = () => page.locator('.top .sign path').evaluateAll((parts) => [...new Set(parts.map((part) => part.getAttribute('fill')))]);
  await page.goto('/#daily');
  expect(await fills()).toEqual(['#252722']);
  await page.goto('/#progress');
  expect((await fills()).length).toBe(4);
});

test('TRACETTO keeps its own typeface, on the platform and in the game', async ({ page }) => {
  await page.goto('/');
  for (const title of await page.locator('.title', { hasText: 'TRACETTO' }).all()) expect(await title.evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"Schibsted Grotesk"/);
  expect(await page.locator('.title', { hasText: 'WOBBLETTO' }).evaluate((e) => getComputedStyle(e).fontFamily)).toMatch(/^"Space Grotesk"/);
  await page.goto('/#one-line');
  const player = await Player.attach(page);
  await player.scene('Home');
  await expect(page).toHaveTitle('TRACETTO, PLAYETTO');
  const faces = await page.evaluate(() => {
    const { list } = window.__ONE_LINE__!.scene.getScene('Home').children;
    return [...new Set(list.map((o) => (o as { style?: { fontFamily: string } }).style?.fontFamily).filter(Boolean))];
  });
  expect(faces).toHaveLength(1);
  expect(faces[0]).toMatch(/^"Schibsted Grotesk"/);
});

test('waiting for a game shows the symbol being built', async ({ page }) => {
  await page.route('**/games/one-line/game.ts*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    await route.continue();
  });
  await page.goto('/#one-line');
  await expect(page.locator('#game .waiting .building path')).toHaveCount(4);
  await expect(page.locator('#game .waiting')).toContainText('Opening TRACETTO');
  const player = await Player.attach(page);
  await player.scene('Home');
  await expect(page.locator('#game .waiting')).toHaveCount(0);
});

test('an empty shelf invites the player in', async ({ page }) => {
  await page.goto('/#progress');
  await expect(page.locator('.empty')).toContainText('Nothing played yet');
  await page.locator('.empty .bar').tap();
  const player = await Player.attach(page);
  await player.scene('Home');
});

test('a full shelf has nothing empty about it', async ({ page }) => {
  await page.addInitScript((save) => localStorage.setItem('puzzles:game:one-line', save), finished);
  await page.goto('/#progress');
  await expect(page.locator('.recent')).toBeVisible();
  await expect(page.locator('.empty')).toHaveCount(0);
});
