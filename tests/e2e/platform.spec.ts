import { expect, test, type Page } from '@playwright/test';
import type { Cell } from '../../src/games/one-line/core/types';
import { LEVELS } from '../../src/games/one-line/data/levels';
import { Player, routeFor } from './player';

const at = (row: number, col: number): Cell => ({ row, col });

/** A save as version 0.2.0 wrote it, before there was a platform. */
const oldSave = (upTo: number, extra: object = {}) => ({
  version: 1,
  sound: true,
  music: true,
  levels: Object.fromEntries(LEVELS.slice(0, upTo).map((level) => [level.id, { stars: 3, bestMoves: level.par, completions: 1 }])),
  ...extra,
});

async function openHome(page: Page, save?: object): Promise<void> {
  if (save) {
    await page.addInitScript((data) => {
      if (!localStorage.getItem('one-line:save')) localStorage.setItem('one-line:save', data);
    }, JSON.stringify(save));
  }
  await page.goto('/');
  await expect(page.locator('.featured h2')).toHaveText('TRACETTO');
}

const canvases = (page: Page) => page.locator('canvas').count();
const address = (page: Page) => page.evaluate(() => location.hash.slice(1));

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('the homepage shows the library, with all four games playable', async ({ page }) => {
  await openHome(page);
  await expect(page.locator('.card h3')).toHaveText(['TRACETTO', 'SORTETTO', 'WOBBLETTO', 'NUDGETTO', 'Future games']);
  await expect(page.locator('.card a')).toHaveCount(4);
  await expect(page.locator('.card .status')).toHaveText(['Released', 'Released', 'Released', 'Released']);
  await expect(page.locator('.card .closed')).toHaveCount(0);
  const pictures = await page.locator('#platform img').evaluateAll((images) => images.map((image) => (image as HTMLImageElement).naturalWidth));
  expect(pictures.every((width) => width > 0)).toBe(true);
  expect(await canvases(page), 'no game runs behind the homepage').toBe(0);
});

test('a finished game from version 0.2.0 arrives complete: 30/30, all stars, old save untouched', async ({ page }) => {
  const save = oldSave(30, { sound: false, language: 'en' });
  await openHome(page, save);
  await expect(page.locator('.featured .figure strong')).toHaveText('30/30');
  await expect(page.locator('.featured .bar span')).toHaveText('Replay');
  await expect(page.locator('[data-figure=released] dd')).toHaveText('4');
  await expect(page.locator('[data-figure=completed] dd')).toHaveText('30');
  // 30 of the 120 levels in all four games.
  await expect(page.locator('[data-figure=rate] dd')).toHaveText('25%');
  await expect(page.locator('.progress .notice')).toHaveCount(0);

  await page.reload();
  await expect(page.locator('.featured .figure strong')).toHaveText('30/30');
  const stored = await page.evaluate(() => [localStorage.getItem('one-line:save'), localStorage.getItem('puzzles:game:one-line')]);
  expect(JSON.parse(stored[0]!)).toEqual(save);
  expect(JSON.parse(stored[1]!)).toMatchObject({ schema: 1, game: 'one-line', records: save.levels, settings: { sound: false, music: true } });
});

test('playing a level updates the homepage, and the way back is one tap from the result', async ({ page }) => {
  await openHome(page);
  await expect(page.locator('[data-figure=recent] dd')).toHaveText('Nothing yet');
  const player = await Player.attach(page);
  await page.locator('.featured .bar').tap();
  await player.scene('Home');
  await player.tap('play');
  await player.scene('Game');
  await player.draw(routeFor(1));
  await player.scene('Complete');
  await page.waitForTimeout(600);
  await player.tap('exit');

  await expect(page.locator('.featured .figure strong')).toHaveText('1/30');
  await expect(page.locator('.featured .bar span')).toHaveText('Continue playing');
  await expect(page.locator('[data-figure=recent] dd')).toHaveText('TRACETTOtoday');
  expect([await address(page), await canvases(page)]).toEqual(['', 0]);
});

test('the browser back button retraces every step, and leaves the game last', async ({ page }) => {
  await openHome(page, oldSave(10));
  const player = await Player.attach(page);
  await page.locator('.card[data-game=one-line] a').tap();
  await player.scene('Home');
  await player.tap('levels');
  await player.scene('Levels');
  await player.tap('level-7');
  await player.scene('Game');
  expect(await address(page)).toBe('one-line-level-7');

  await page.goBack();
  await player.scene('Levels');
  await page.goBack();
  await player.scene('Home');
  await page.goBack();
  await expect(page.locator('.featured')).toBeVisible();
  expect([await address(page), await canvases(page)]).toEqual(['', 0]);
  await page.goForward();
  await player.scene('Home');
});

test('going on to the next level does not pile up history', async ({ page }) => {
  await openHome(page, oldSave(10));
  const player = await Player.attach(page);
  await page.locator('.card[data-game=one-line] a').tap();
  await player.scene('Home');
  await player.tap('levels');
  await player.scene('Levels');
  await player.tap('level-1');
  await player.scene('Game');
  await player.draw(routeFor(1));
  await player.scene('Complete');
  await player.tap('next');
  await player.scene('Game');
  expect(await address(page)).toBe('one-line-level-2');
  await page.goBack();
  await player.scene('Levels');
  await player.tap('back');
  await player.scene('Home');
  await player.tap('back');
  await expect(page.locator('.featured')).toBeVisible();
});

test('a half-drawn line is still there after back and forward, and after a reload', async ({ page }) => {
  await openHome(page);
  const player = await Player.attach(page);
  await page.locator('.card[data-game=one-line] a').tap();
  await player.scene('Home');
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 2), at(1, 3)]);

  await page.goBack();
  await player.scene('Home');
  await page.goForward();
  await player.scene('Game');
  expect((await player.state()).trail).toBe('11 12 13');

  await page.reload();
  await player.scene('Game');
  expect((await player.state()).trail).toBe('11 12 13');

  // Opened again from the menu, it starts fresh, as it always has.
  await player.tap('back');
  await player.scene('Levels');
  await player.tap('level-1');
  await player.scene('Game');
  expect((await player.state()).moves).toBe(0);
});

test('back closes the settings first and keeps the line', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 2)]);
  await player.tap('settings');
  await player.scene('Settings');
  await page.goBack();
  await player.scene('Game');
  expect((await player.state()).trail).toBe('11 12');
  await player.draw([at(1, 2), at(1, 3)]);
  expect((await player.state()).trail).toBe('11 12 13');
});

test('the card for future games opens nothing, and every other card its own game', async ({ page }) => {
  await openHome(page);
  await page.locator('.card[data-game="future"]').tap();
  expect(await address(page)).toBe('');
  for (const id of ['one-line', 'sort-it', 'tilt', 'unblock']) {
    await page.goto('/#games');
    await page.locator(`.card[data-game="${id}"] a`).tap();
    await expect.poll(() => address(page)).toBe(id);
    await expect(page.locator('#game canvas, #game section').first()).toBeVisible();
  }
});

test('broken and locked addresses lead somewhere sensible', async ({ page }) => {
  await openHome(page, oldSave(3));
  await page.goto('/#no-such-page');
  await expect.poll(() => address(page)).toBe('');
  await expect(page.locator('.featured')).toBeVisible();

  const player = await Player.attach(page);
  await page.goto('/#one-line-level-20');
  await player.scene('Levels');
  expect(await address(page)).toBe('one-line-levels');
  await page.goto('/#one-line-level-99');
  await player.scene('Home');
  await page.goto('/#one-line-level-4');
  await player.scene('Game');
});

test('there is never more than one game, however hastily it is opened and closed', async ({ page }) => {
  await openHome(page, oldSave(5));
  const player = await Player.attach(page);
  await page.evaluate(() => {
    const link = document.querySelector<HTMLAnchorElement>('.card[data-game=one-line] a')!;
    link.click();
    link.click();
  });
  await player.scene('Home');
  expect(await canvases(page)).toBe(1);

  for (let i = 0; i < 4; i++) {
    await page.goBack();
    await expect(page.locator('.featured')).toBeVisible();
    await page.goForward();
    if (i % 2) await player.scene('Home');
  }
  await player.scene('Home');
  expect(await canvases(page)).toBe(1);

  await page.goBack();
  await expect(page.locator('.featured')).toBeVisible();
  await page.waitForTimeout(500);
  expect(await canvases(page)).toBe(0);
  expect(await page.evaluate(() => window.__ONE_LINE__ === undefined)).toBe(true);
});

test('music stops when the game is left, and settings stay with the game', async ({ page }) => {
  const player = await Player.start(page);
  const state = () =>
    page.evaluate(async () => {
      const path = '/src/games/one-line/services.ts';
      const { music } = (await import(/* @vite-ignore */ path)) as typeof import('../../src/games/one-line/services');
      return (music as unknown as { engine: { context: AudioContext | null } }).engine.context?.state ?? 'none';
    });
  await player.tap('settings');
  await player.scene('Settings');
  await expect.poll(state).toBe('running');
  await player.tap('effects-off');
  await player.tap('back');
  await player.scene('Home');
  await player.tap('back');
  await expect(page.locator('.featured')).toBeVisible();
  await expect.poll(state).toBe('suspended');
  const saved = await page.evaluate(() => ({ ...localStorage }));
  expect(JSON.parse(saved['puzzles:game:one-line']!).settings).toEqual({ sound: false });
});

test('one language for everything: changing it in the game changes the platform, and the reverse', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('settings');
  await player.scene('Settings');
  await player.tap('language-zh');
  await player.tap('back');
  await player.scene('Home');
  await player.tap('back');
  await expect(page.locator('.library > h2')).toHaveText('所有遊戲');

  await page.locator('.top .icon').tap();
  await page.locator('[data-language=en]').tap();
  await expect(page.locator('h1')).toHaveText('Settings');
  await page.locator('.top .back').tap();
  await expect(page.locator('.library > h2')).toHaveText('Games');
  await page.reload();
  await expect(page.locator('.library > h2')).toHaveText('Games');
});

test('all cards in the library are the same height, with their texts and buttons in line', async ({ page }) => {
  await openHome(page, oldSave(12));
  for (const language of ['en', 'zh']) {
    if (language === 'zh') {
      await page.goto('/#preferences');
      await page.locator('[data-language=zh]').tap();
      await page.goto('/#');
    }
    const cards = await page.locator('.card').evaluateAll((all) =>
      all.map((card) => {
        const { top, height } = card.getBoundingClientRect();
        const inside = (part: string): number => Math.round(card.querySelector(part)!.getBoundingClientRect().top - top);
        return { height: Math.round(height), title: inside('h3'), about: inside('.about'), action: inside('.action') };
      }),
    );
    expect(cards).toHaveLength(5);
    for (const card of cards) expect(card, language).toEqual(cards[0]);
    // Nothing in a card is cut off or pushed out of its slot.
    const spilled = await page.locator('.card *').evaluateAll((all) => all.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.className));
    expect(spilled).toEqual([]);
  }
});

test('coming back to the homepage returns to the same place on it', async ({ page }) => {
  await openHome(page);
  await page.locator('.card[data-game=one-line] a').scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => window.scrollY);
  const player = await Player.attach(page);
  await page.locator('.card[data-game=one-line] a').tap();
  await player.scene('Home');
  await player.tap('back');
  await expect(page.locator('.featured')).toBeVisible();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThanOrEqual(2);
});

test('a game that fails to load says so and can be tried again', async ({ page }) => {
  await page.route('**/games/one-line/game.ts*', (route) => route.abort());
  await openHome(page);
  await page.locator('.card[data-game=one-line] a').tap();
  await expect(page.locator('#game .waiting')).toContainText('TRACETTO could not be opened');
  await page.goBack();
  await expect(page.locator('.featured')).toBeVisible();

  await page.goForward();
  await expect(page.locator('#game .waiting button')).toHaveText('Try again');
  await page.unroute('**/games/one-line/game.ts*');
  await page.locator('#game .waiting button').tap();
  const player = await Player.attach(page);
  await player.scene('Home');
});

for (const language of ['en', 'zh'] as const) {
  test(`platform pages fit the screen in ${language}: nothing wider, controls finger-sized`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(2026, 8, 26, 10));
    await openHome(page, oldSave(30, { language }));
    for (const where of ['', 'daily', 'progress', 'preferences']) {
      await page.goto(`/#${where}`);
      await page.waitForTimeout(250);
      const report = await page.evaluate(() => {
        const wide = [...document.querySelectorAll<HTMLElement>('#platform *')].filter((e) => {
          const { left, right } = e.getBoundingClientRect();
          return right > innerWidth + 0.5 || left < -0.5 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline');
        });
        const small = [...document.querySelectorAll<HTMLElement>('#platform a, #platform button')].filter((e) => {
          const { width, height } = e.getBoundingClientRect();
          return width < 44 || height < 44;
        });
        return { wide: wide.map((e) => e.className || e.tagName), small: small.map((e) => e.textContent), page: document.documentElement.scrollWidth - innerWidth };
      });
      expect(report, where || 'home').toEqual({ wide: [], small: [], page: 0 });
    }
    await page.goto('/#');
    const button = await page.locator('.featured .bar').boundingBox();
    expect(button!.y + button!.height, 'the main button is on the first screen').toBeLessThanOrEqual(page.viewportSize()!.height);
  });
}
