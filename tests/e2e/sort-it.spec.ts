import { expect, test, type Page } from '@playwright/test';
import { usefulMoves, type Position } from '../../src/games/sort-it/core/rules';
import { solve } from '../../src/games/sort-it/core/solver';
import { SortGame } from '../../src/games/sort-it/core/SortGame';
import { LEVELS } from '../../src/games/sort-it/data/levels';
import { solutionTaps, Sorter, sortSave, startOf } from './sorter';

const address = (page: Page) => page.evaluate(() => location.hash.slice(1));
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('puzzles:game:sort-it') ?? 'null'));
/** Long enough for any ball to land. */
const settle = (page: Page) => page.waitForTimeout(700);

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('all 30 levels, one after another, by touch, with three stars each', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'long, so it plays on one size');
  test.setTimeout(300_000);
  const sorter = await Sorter.open(page);
  await sorter.press('play');
  for (const [i, level] of LEVELS.entries()) {
    await expect(page.locator('.play h1')).toContainText(`Level ${i + 1}`);
    expect(await sorter.position(), level.id).toEqual(startOf(i + 1));
    await sorter.tapAll(solutionTaps(i + 1));
    await expect(sorter.result().locator('h1')).toHaveText('WELL SORTED!');
    await expect(page.locator('[data-figure=moves] dd')).toHaveText(String(level.shortest));
    await expect(page.locator('.result .stars .on')).toHaveCount(3);
    if (i < 29) await sorter.press('next');
  }
  await expect(page.locator('.result .main')).toContainText('All 30 levels sorted');
  const save = await stored(page);
  expect(Object.values(save.records).map((r) => (r as { stars: number; bestMoves: number }).bestMoves)).toEqual(LEVELS.map((l) => l.shortest));
  await sorter.press('exit');
  await expect(page.locator('.card[data-game=sort-it] .count')).toHaveText('30 of 30 levels');
});

test('level 30 can be won on every screen size', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-30', { cleared: 29 });
  await sorter.tapAll(solutionTaps(30));
  await expect(sorter.result()).toBeVisible();
  expect((await stored(page)).records['sort-030']).toEqual({ stars: 3, bestMoves: 27, completions: 1 });
});

test('a ball goes onto its own colour or into an empty tube, one at a time', async ({ page }) => {
  // BTTT, TGGG, BBBG and two empty tubes.
  const sorter = await Sorter.open(page, 'level-5', { cleared: 4 });
  const [B, T, G] = [2, 0, 1];
  await sorter.tap(0);
  await expect(page.locator('.tube.selected')).toHaveCount(1);
  await sorter.tap(3);
  await expect(sorter.moves()).toHaveText('1');
  expect(await sorter.position()).toEqual([[B, T, T], [T, G, G, G], [B, B, B, G], [T], []]);
  await sorter.tapAll([0, 3]);
  expect((await sorter.position())[3]).toEqual([T, T]);
  await settle(page);
  expect(await sorter.drawn()).toEqual([2, 4, 4, 2, 0].map((count) => ({ count, tidy: true })));
});

test('moves against the rules are refused at once and change nothing', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-5', { cleared: 4 });
  await sorter.tapAll([0, 3]);
  const before = await sorter.position();
  for (const [from, to, reason] of [
    [1, 3, 'That ball only goes onto its own color.'],
    [3, 1, 'That tube is full.'],
  ] as const) {
    await sorter.tapAll([from, to]);
    await expect(sorter.message()).toHaveText(reason);
    await expect(page.locator('.tube.refused')).toHaveCount(1);
    await expect(page.locator('.tube.selected')).toHaveCount(0);
    expect(await sorter.position()).toEqual(before);
    await expect(sorter.moves()).toHaveText('1');
    await page.waitForTimeout(450);
  }
  await sorter.tap(4);
  await expect(sorter.message()).toHaveText('There is no ball in that tube.');
  await sorter.tap(0);
  await page.waitForTimeout(300);
  await sorter.tap(0);
  await expect(page.locator('.tube.selected'), 'a second tap puts the ball back').toHaveCount(0);
  expect(await sorter.position()).toEqual(before);
});

test('undo takes back one move at a time, restart takes back all', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-5', { cleared: 4 });
  await expect(page.locator('[data-do=undo]')).toBeDisabled();
  const seen: Position[] = [await sorter.position()];
  for (const pair of [[0, 3], [1, 4], [0, 3], [1, 4]]) {
    await sorter.tapAll(pair);
    seen.push(await sorter.position());
  }
  while (seen.length > 3) {
    seen.pop();
    await sorter.press('undo');
    expect(await sorter.position()).toEqual(seen.at(-1));
    await expect(sorter.moves()).toHaveText(String(seen.length - 1));
  }
  await sorter.press('restart');
  expect(await sorter.position()).toEqual(startOf(5));
  await expect(sorter.moves()).toHaveText('0');
  await expect(page.locator('[data-do=undo]')).toBeDisabled();
  await settle(page);
  expect(await sorter.drawn()).toEqual([4, 4, 4, 0, 0].map((count) => ({ count, tidy: true })));
});

test('a hint shows one move, and hints alone lead to the end', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-7', { cleared: 6 });
  for (let i = 0; i < LEVELS[6]!.shortest; i++) {
    const before = await sorter.position();
    await sorter.press('hint');
    await expect(page.locator('.wanted')).toHaveCount(1);
    await expect(page.locator('.goal')).toHaveCount(1);
    expect(await sorter.position(), 'a hint moves nothing').toEqual(before);
    const [from, to] = await page.locator('.tube').evaluateAll((tubes) => [tubes.findIndex((t) => t.querySelector('.wanted')), tubes.findIndex((t) => t.querySelector('.goal'))]);
    await expect(sorter.message()).toHaveText(`Move the marked ball to tube ${to! + 1}.`);
    await sorter.tapAll([from!, to!]);
    await expect(page.locator('.wanted, .goal')).toHaveCount(0);
  }
  await expect(sorter.result().locator('.stars .on')).toHaveCount(3);
});

test('from a dead end, a hint says how far to go back', async ({ page }) => {
  // Walks into a position that cannot be solved any more.
  const game = new SortGame(startOf(30));
  let good = 0;
  while (solve(game.position).status === 'solved') {
    good = game.moves;
    const wrong = usefulMoves(game.position).find((move) => {
      const trial = new SortGame(game.position);
      trial.move(move.from, move.to);
      return solve(trial.position).status !== 'solved';
    });
    const { from, to } = wrong ?? (solve(game.position) as Extract<ReturnType<typeof solve>, { status: 'solved' }>).moves[0]!;
    game.move(from, to);
  }
  const sorter = await Sorter.open(page, 'level-30', { cleared: 29 });
  await sorter.tapAll(game.history.flatMap(({ from, to }) => [from, to]));
  await sorter.press('hint');
  await expect(sorter.message()).toHaveText('This can’t be finished from here. Undo 1.');
  await expect(page.locator('[data-do=undo].urged')).toBeVisible();
  await sorter.press('undo');
  await expect(sorter.moves()).toHaveText(String(good));
  await sorter.press('hint');
  await expect(page.locator('.goal')).toHaveCount(1);
});

test('stars follow the moves, and a better result replaces a worse one', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-1');
  // A ball over to the empty tube and back again wastes two moves each time.
  const waste = (times: number) => Array.from({ length: times }, () => [2, 3, 3, 2]).flat();
  const solution = solutionTaps(1);
  for (const [wasted, stars, best] of [[2, 1, 7], [1, 2, 5], [0, 3, 3], [1, 2, 3]] as const) {
    await sorter.tapAll([...solution.slice(0, 2), ...waste(wasted), ...solution.slice(2)]);
    await expect(page.locator('[data-figure=moves] dd')).toHaveText(String(3 + wasted * 2));
    await expect(page.locator('.result .stars .on')).toHaveCount(stars);
    await expect(page.locator('[data-figure=best] dd')).toHaveText(String(best));
    await sorter.press('again');
    await expect(sorter.moves()).toHaveText('0');
  }
  expect((await stored(page)).records['sort-001']).toEqual({ stars: 3, bestMoves: 3, completions: 4 });
});

test('progress is there after closing the page, and the next level is offered', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-1');
  await sorter.tapAll(solutionTaps(1));
  await expect(sorter.result()).toBeVisible();
  await page.goto('about:blank');
  await page.goto('/#sort-it');
  await expect(page.locator('.summary')).toContainText('1 of 30 levels');
  await expect(page.locator('.home .main')).toContainText('Level 2');
  await sorter.press('records');
  await expect(page.locator('[data-figure=stars] dd')).toHaveText('3 / 90');
  await expect(page.locator('.shelf li').first()).toHaveAttribute('aria-label', 'Level 1: 3 moves, par 3');
  await expect(page.locator('.shelf .done')).toHaveCount(1);
  expect(await stored(page)).toMatchObject({ records: { 'sort-001': { stars: 3, bestMoves: 3 } }, settings: { lastLevel: 'sort-001' } });
});

test('locked levels stay locked, by touch and by address', async ({ page }) => {
  const sorter = await Sorter.open(page, 'levels', { cleared: 3 });
  await expect(page.locator('.level.done')).toHaveCount(3);
  await expect(page.locator('.level.locked')).toHaveCount(26);
  await page.locator('[data-level="5"]').tap({ force: true });
  await expect(page.locator('.toast')).toHaveText('Clear level 4 first.');
  expect(await address(page)).toBe('sort-it-levels');
  await page.goto('/#sort-it-level-20');
  await expect(page.locator('.levels')).toBeVisible();
  expect(await address(page)).toBe('sort-it-levels');
  await page.goto('/#sort-it-level-99');
  await expect(page.locator('.home')).toBeVisible();
  await sorter.press('levels');
  await page.locator('[data-level="4"]').tap();
  await expect(page.locator('.play h1')).toContainText('Level 4');
});

test('hasty fingers do no harm: double taps, taps in mid-air, drumming', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-5', { cleared: 4 });
  /** Taps with no pause at all, as fast as the browser takes them. */
  const drum = (tubes: number[]): Promise<void> =>
    page.evaluate((list) => {
      for (const tube of list) document.querySelector(`[data-tube="${tube}"]`)!.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    }, tubes);

  await drum([0, 0]);
  await expect(page.locator('.tube.selected'), 'a double tap still lifts the ball').toHaveCount(1);
  await drum([3, 3]);
  await expect(sorter.moves()).toHaveText('1');
  await expect(page.locator('.tube.selected'), 'the second tap does not pick the ball up again').toHaveCount(0);

  await settle(page);
  await drum([0, 3, 0, 3, 1, 4, 1, 4]);
  await expect(sorter.moves(), 'quick but clear moves all count').toHaveText('5');
  await settle(page);
  expect(await sorter.position()).toEqual([[2], [0, 1], [2, 2, 2, 1], [0, 0, 0], [1, 1]]);
  expect(await sorter.drawn()).toEqual([1, 2, 4, 3, 2].map((count) => ({ count, tidy: true })));

  // Any order of taps leaves a board with every ball on it, and as many moves as were made.
  await drum(Array.from({ length: 200 }, (_, i) => (i * 7 + (i >> 2)) % 5));
  await page.evaluate(() => document.querySelector<HTMLButtonElement>('[data-do=undo]')!.click());
  await settle(page);
  if (await sorter.result().isVisible()) return;
  const position = await sorter.position();
  expect(position.flat().sort()).toEqual(startOf(5).flat().sort());
  expect((await sorter.drawn()).map(({ count }) => count)).toEqual(position.map((tube) => tube.length));
});

test('a finished level takes no more taps, and is saved even when left at once', async ({ page }) => {
  const sorter = await Sorter.open(page, 'level-1');
  const taps = solutionTaps(1);
  await sorter.tapAll(taps);
  await page.evaluate(() => {
    for (const tube of [0, 1, 2, 0]) document.querySelector(`[data-tube="${tube}"]`)?.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
    document.querySelector<HTMLButtonElement>('.play [data-do=back]')?.click();
  });
  await expect(page.locator('.levels')).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.locator('.levels'), 'no result pops up later').toBeVisible();
  expect((await stored(page)).records['sort-001']).toEqual({ stars: 3, bestMoves: 3, completions: 1 });
});

test('a level half done is still there after the settings, after back and forward, and after a reload', async ({ page }) => {
  const sorter = await Sorter.open(page, 'levels', { cleared: 4 });
  await page.locator('[data-level="5"]').tap();
  await sorter.tapAll([0, 3, 1, 4]);
  const before = await sorter.position();
  await sorter.press('settings');
  await page.locator('[data-name=marks][data-value=on]').tap();
  await sorter.press('back');
  await expect(sorter.moves()).toHaveText('2');
  expect(await sorter.position()).toEqual(before);

  await page.goBack();
  await expect(page.locator('.levels')).toBeVisible();
  await page.goForward();
  await expect(sorter.moves()).toHaveText('2');
  await page.reload();
  await expect(sorter.moves()).toHaveText('2');
  expect(await sorter.position()).toEqual(before);
  await sorter.press('undo');
  await expect(sorter.moves()).toHaveText('1');

  await sorter.press('back');
  await page.locator('[data-level="5"]').tap();
  await expect(sorter.moves(), 'opened from the list, it starts fresh').toHaveText('0');
});

test('the way back leads through the levels to the platform, and nothing keeps running', async ({ page }) => {
  await page.addInitScript((save) => localStorage.setItem('puzzles:game:sort-it', save), sortSave(12));
  await page.goto('/');
  await page.locator('.card[data-game=sort-it] a').tap();
  await expect(page.locator('.home')).toBeVisible();
  await expect(page).toHaveTitle('SORTETTO, PLAYETTO');
  const sorter = new Sorter(page);
  await sorter.press('levels');
  await page.locator('[data-level="2"]').tap();
  await sorter.tapAll(solutionTaps(2));
  await expect(sorter.result()).toBeVisible();
  await sorter.press('next');
  await expect(page.locator('.play h1')).toContainText('Level 3');
  await sorter.press('back');
  await expect(page.locator('.levels')).toBeVisible();
  await sorter.press('back');
  await expect(page.locator('.home')).toBeVisible();
  await sorter.press('exit');
  await expect(page.locator('.card[data-game=sort-it] .count')).toHaveText('12 of 30 levels');
  await expect(page.locator('.featured .figure strong'), 'TRACETTO is untouched').toHaveText('0/30');
  await expect(page.locator('[data-figure=recent] dd')).toContainText('SORTETTO');
  expect(await address(page)).toBe('');
  await expect(page.locator('.sort-it')).toHaveCount(0);
});

test('the result can be shared as a picture and as words', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const sorter = await Sorter.open(page, 'level-1');
  await sorter.tapAll(solutionTaps(1));
  await sorter.press('share');
  const picture = page.locator('.share img');
  await expect(picture).toBeVisible();
  // The tubes are on the card: terracotta and mist blue in the middle, not only ivory.
  const colours = await picture.evaluate(async (img) => {
    const image = img as HTMLImageElement;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(84, 244, 912, 690);
    const count = (r: number, g: number, b: number): number => {
      let n = 0;
      for (let i = 0; i < data.length; i += 4) if (Math.abs(data[i]! - r) + Math.abs(data[i + 1]! - g) + Math.abs(data[i + 2]! - b) < 12) n++;
      return n;
    };
    return { size: [image.naturalWidth, image.naturalHeight], terracotta: count(0xe5, 0xa1, 0x6f), mist: count(0xa8, 0xb9, 0xc0) };
  });
  expect(colours.size).toEqual([1080, 1350]);
  expect(Math.min(colours.terracotta, colours.mist)).toBeGreaterThan(5000);
  await page.locator('.share [data-action=copy]').tap();
  await expect(page.locator('.share [role=status]')).toHaveText('Copied. Paste it anywhere.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('SORTETTO\nLevel 1\nWELL SORTED!, 3 moves, par 3\n★★★\nPLAYETTO');
  await page.locator('.share [data-action=close]').tap();
  await expect(sorter.result()).toBeVisible();
});

test('settings belong to this game, and the language to the whole platform', async ({ page }) => {
  const sorter = await Sorter.open(page, 'options');
  await page.locator('[data-name=sound][data-value=off]').tap();
  await page.locator('[data-name=marks][data-value=on]').tap();
  await expect(page.locator('[data-name=marks][data-value=on]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('[data-name=language][data-value=zh]').tap();
  await expect(page.locator('.settings h1')).toHaveText('設定');
  const saved = await page.evaluate(() => ({ ...localStorage }));
  expect(JSON.parse(saved['puzzles:game:sort-it']!).settings).toEqual({ sound: false, marks: true });
  expect(saved['puzzles:game:one-line'] ?? '').not.toContain('"sound":false');
  await sorter.press('back');
  await expect(page.locator('.home .main')).toContainText('開始遊戲');
  await sorter.press('play');
  await expect(page.locator('.ball').first().locator('path'), 'every ball carries its mark').toHaveCount(1);
  await sorter.press('back');
  await sorter.press('back');
  await sorter.press('exit');
  await expect(page.locator('.library > h2')).toHaveText('所有遊戲');
});

test('works without motion, for players who turn it off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const sorter = await Sorter.open(page, 'level-1');
  await sorter.tapAll(solutionTaps(1));
  await expect(sorter.result().locator('.stars .on')).toHaveCount(3);
});

test('the two games take turns, one at a time', async ({ page }) => {
  await Sorter.open(page);
  await page.goto('/#one-line');
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await expect(page.locator('.sort-it')).toHaveCount(0);
  await page.goto('/#sort-it-levels');
  await expect(page.locator('.levels')).toBeVisible();
  await expect(page.locator('#game canvas')).toHaveCount(0);
});

for (const language of ['en', 'zh'] as const) {
  test(`every screen fits in ${language}: nothing cut off, controls finger-sized`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('puzzles:preferences', JSON.stringify({ schema: 1, language: value })), language);
    const sorter = await Sorter.open(page, '', { cleared: 29 });
    const check = async (where: string, scrolls: boolean): Promise<void> => {
      await page.waitForTimeout(250);
      const report = await page.evaluate(() => {
        const inside = [...document.querySelectorAll<HTMLElement>('.sort-it *')].filter((e) => !e.closest('svg, .toast') && !e.matches('.head') && getComputedStyle(e).position !== 'absolute');
        const wide = inside.filter((e) => {
          const { left, right } = e.getBoundingClientRect();
          return right > innerWidth + 0.5 || left < -0.5 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.querySelector('.tube'));
        });
        const small = [...document.querySelectorAll<HTMLElement>('.sort-it button')].filter((e) => {
          const { width, height } = e.getBoundingClientRect();
          return width < 44 || height < 44;
        });
        const screen = document.querySelector('.sort-it > section')!;
        return { wide: wide.map((e) => e.className || e.tagName), small: small.map((e) => e.ariaLabel ?? e.textContent), over: screen.scrollHeight - screen.clientHeight };
      });
      expect(report.wide, where).toEqual([]);
      expect(report.small, where).toEqual([]);
      if (!scrolls) expect(report.over, `${where} fits without scrolling`).toBeLessThanOrEqual(0);
    };
    await check('home', false);
    for (const [screen, scrolls] of [['levels', true], ['records', true], ['options', false], ['level-1', false], ['level-16', false], ['level-21', false], ['level-29', false], ['level-30', false]] as const) {
      await page.goto(`/#sort-it-${screen}`);
      await check(screen, scrolls);
      if (!screen.startsWith('level-')) continue;
      const { height } = page.viewportSize()!;
      const inside = await page.locator('.tube .glass').evaluateAll((all, bottom) => all.every((glass) => glass.getBoundingClientRect().bottom <= bottom && glass.getBoundingClientRect().top >= 0), (await page.locator('.message').boundingBox())!.y + 8);
      expect(inside, `${screen}: the tubes stand clear of the message at ${height}`).toBe(true);
    }
    await sorter.tapAll(solutionTaps(30));
    await expect(sorter.result()).toBeVisible();
    await page.waitForTimeout(900);
    await check('result', false);
  });
}
