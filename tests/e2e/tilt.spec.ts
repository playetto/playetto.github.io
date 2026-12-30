import { expect, test, type Page } from '@playwright/test';
import { LEVELS, parOf } from '../../src/games/tilt/data/levels';
import { solutionOf, Tilter, tiltSave } from './tilter';

const address = (page: Page) => page.evaluate(() => location.hash.slice(1));
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('puzzles:game:tilt') ?? 'null'));

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('all 30 levels, one after another, by touch, with three stars each', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'long, so it plays on one size');
  test.setTimeout(400_000);
  const tilter = await Tilter.open(page);
  await tilter.press('play');
  for (const [i, level] of LEVELS.entries()) {
    await expect(page.locator('.play h1')).toContainText(`Level ${i + 1}`);
    await tilter.solve(i + 1);
    await expect(tilter.result().locator('h1')).toHaveText('BALANCED!');
    await expect(page.locator('[data-figure=tilts] dd')).toHaveText(String(parOf(level)));
    await expect(page.locator('.result .stars .on')).toHaveCount(3);
    if (i < 29) await tilter.press('next');
  }
  await expect(page.locator('.result .main')).toContainText('All 30 levels in balance');
  const save = await stored(page);
  expect(Object.values(save.records).map((r) => (r as { bestMoves: number }).bestMoves)).toEqual(LEVELS.map(parOf));
  await tilter.press('exit');
  await expect(page.locator('.card[data-game=tilt] .count')).toHaveText('30 of 30 levels');
});

test('the hardest level can be won on every screen size', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-30', { cleared: 29 });
  await tilter.solve(30);
  expect((await stored(page)).records['tilt-030']).toEqual({ stars: 3, bestMoves: 4, completions: 1 });
});

test('this browser gets the same physics as every other one, to the last bit', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'does not depend on the size');
  await page.goto('/');
  const got = await page.evaluate(async () => {
    const [{ LEVELS: levels }, { play }] = await Promise.all([import('/src/games/tilt/data/levels.ts' as string), import('/src/games/tilt/physics/search.ts' as string)]);
    let hash = 2166136261;
    for (const level of levels) {
      for (const { frames, rest } of play(level.scene, level.solution, undefined, true)) {
        for (const part of [...frames, new Float64Array(rest.balls.flatMap((b: { x: number; y: number; angle: number }) => [b.x, b.y, b.angle]))]) for (const byte of new Uint8Array(part.buffer)) hash = Math.imul(hash ^ byte, 16777619);
      }
    }
    return (hash >>> 0).toString(16);
  });
  // The same number as in tests/unit/tilt/physics.test.ts.
  expect(got).toBe('225473ed');
});

test('a platform turns with the finger, by its left end or its right, and moves only when let go', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-1');
  const before = await tilter.still();
  await tilter.aim({ platform: 0, to: 6 });
  await expect(page.locator('.guide .aimed text')).toHaveText('12°');
  await expect(tilter.count()).toHaveText('0');
  expect(await tilter.drawn(), 'nothing moves while the finger is down').toEqual(before);
  await tilter.send('touchMove', { x: 200, y: 5 });
  expect(Math.abs(await tilter.angle(0)), 'no platform turns further than its limit').toBeLessThanOrEqual(30);
  await tilter.cancel();
  await expect(tilter.count(), 'a call coming in is not a tilt').toHaveText('0');
  await tilter.aim({ platform: 0, to: 9 }, -1);
  await expect(page.locator('.guide .aimed text'), 'the left end goes the other way').toHaveText('18°');
  await tilter.letGo();
  await expect(tilter.count()).toHaveText('1');
  await expect(tilter.result()).toBeVisible({ timeout: 20_000 });
});

test('letting go where the platform already was is not a tilt, nor is a touch beside it', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-1');
  await tilter.aim({ platform: 0, to: 6 });
  await tilter.aim({ platform: 0, to: 0 });
  await tilter.letGo();
  await page.touchscreen.tap(200, page.viewportSize()!.height * 0.65);
  await expect(tilter.count()).toHaveText('0');
  await expect(page.locator('.guide .aimed')).toHaveCount(0);
  // The ball itself cannot be moved.
  const before = await tilter.still();
  const ball = (await page.locator('.ball svg').first().boundingBox())!;
  await tilter.send('touchStart', { x: ball.x, y: ball.y - 4 });
  await tilter.send('touchMove', { x: ball.x + 1, y: ball.y - 60 });
  await tilter.send('touchMove', { x: ball.x, y: ball.y - 90 });
  expect((await tilter.drawn())[1]).toBe(before[1]);
  await tilter.letGo();
});

test('a ball that falls off is put back, with nothing lost', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-1');
  const before = await tilter.still();
  await tilter.tilt({ platform: 0, to: -8 });
  await expect(tilter.count()).toHaveText('1');
  await expect(tilter.message()).toHaveText('The ball fell off. Back to where it was.', { timeout: 15_000 });
  await expect(tilter.count()).toHaveText('0');
  expect(await tilter.still()).toEqual(before);
  await tilter.solve(1);
  await expect(page.locator('.result .stars .on')).toHaveCount(3);
});

test('undo goes back one tilt at a time, restart to the beginning', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-20', { cleared: 19 });
  await expect(page.locator('[data-do=undo]')).toBeDisabled();
  await expect(page.locator('[data-do=restart]')).toBeDisabled();
  const seen = [await tilter.still()];
  for (const tilt of solutionOf(20).slice(0, 3)) {
    await tilter.tiltAll([tilt]);
    seen.push(await tilter.still());
  }
  while (seen.length > 2) {
    seen.pop();
    await tilter.press('undo');
    expect(await tilter.drawn()).toEqual(seen.at(-1));
    await expect(tilter.count()).toHaveText(String(seen.length - 1));
  }
  await tilter.press('restart');
  expect(await tilter.drawn()).toEqual(seen[0]);
  await expect(tilter.count()).toHaveText('0');
  await expect(page.locator('[data-do=undo]')).toBeDisabled();
  await tilter.solve(20);
});

test('hints alone lead to the end', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-26', { cleared: 25 });
  for (const expected of solutionOf(26)) {
    const before = await tilter.still();
    await tilter.press('hint');
    await expect(page.locator('.platform.wanted')).toHaveCount(1);
    await expect(tilter.message()).toHaveText(`Turn the marked platform to ${Math.abs(expected.to * 2)}°.`);
    expect(await tilter.drawn(), 'a hint moves nothing').toEqual(before);
    const platform = await page.locator('.platform').evaluateAll((all) => all.findIndex((e) => e.classList.contains('wanted')));
    expect(platform).toBe(expected.platform);
    await tilter.tilt(expected);
    await expect(page.locator('.wanted, .hinted')).toHaveCount(0);
  }
  await expect(tilter.result().locator('.stars .on')).toHaveCount(3, { timeout: 20_000 });
});

test('from a board the known way does not work from, a hint says how far to go back', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-17', { cleared: 16 });
  await tilter.tiltAll([{ platform: 1, to: 3 }]);
  await tilter.press('hint');
  await expect(tilter.message()).toHaveText('Undo 1, and I can show you a way.');
  await expect(page.locator('[data-do=undo].urged')).toBeVisible();
  await tilter.press('undo');
  await expect(page.locator('.urged')).toHaveCount(0);
  await tilter.press('hint');
  await expect(page.locator('.platform.wanted')).toHaveCount(1);
});

test('stars follow the tilts, and a better result replaces a worse one', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-16', { cleared: 15 });
  // The lower platform moved to and fro costs tilts and changes nothing else.
  const waste = [4, 5, 4, 5].map((to) => ({ platform: 1, to }));
  for (const [wasted, stars, best] of [[4, 1, 6], [1, 2, 3], [0, 3, 2], [2, 2, 2]] as const) {
    await tilter.tiltAll([...waste.slice(0, wasted), ...solutionOf(16)]);
    await expect(tilter.result()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-figure=tilts] dd')).toHaveText(String(2 + wasted));
    await expect(page.locator('.result .stars .on')).toHaveCount(stars);
    await expect(page.locator('[data-figure=best] dd')).toHaveText(String(best));
    await tilter.press('again');
    await expect(tilter.count()).toHaveText('0');
  }
  expect((await stored(page)).records['tilt-016']).toEqual({ stars: 3, bestMoves: 2, completions: 4 });
});

test('quick hands do no harm: a new tilt during a run, undo in mid-air, leaving at the end', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-18', { cleared: 17 });
  // No waiting at all between the tilts.
  await tilter.tiltAll(solutionOf(18).slice(0, 2));
  await tilter.press('undo');
  await expect(tilter.count()).toHaveText('1');
  expect(await tilter.angle(solutionOf(18)[1]!.platform)).toBe((LEVELS[17]!.scene.platforms[solutionOf(18)[1]!.platform]!.at ?? 0) * 2);
  await tilter.tiltAll(solutionOf(18).slice(1));
  // The ball is still rolling, but the level is won and saved.
  await tilter.press('back');
  await expect(page.locator('.levels')).toBeVisible();
  await page.waitForTimeout(3000);
  await expect(page.locator('.levels'), 'no result pops up later').toBeVisible();
  expect((await stored(page)).records['tilt-018']).toEqual({ stars: 3, bestMoves: 3, completions: 1 });
});

test('grabbing a platform that is still turning takes it from where it is going', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-26', { cleared: 25 });
  const [first] = solutionOf(26);
  await tilter.tilt(first!);
  await tilter.aim({ platform: first!.platform, to: first!.to - Math.sign(first!.to) * 2 });
  expect(await tilter.angle(first!.platform)).toBe((first!.to - Math.sign(first!.to) * 2) * 2);
  await tilter.letGo();
  await expect(tilter.count()).toHaveText('2');
});

test('progress is there after closing the page, and the next level is offered', async ({ page }) => {
  const tilter = await Tilter.open(page, 'level-1');
  await tilter.solve(1);
  await page.goto('about:blank');
  await page.goto('/#tilt');
  await expect(page.locator('.summary')).toContainText('1 of 30 levels');
  await expect(page.locator('.home .main')).toContainText('Level 2');
  await tilter.press('records');
  await expect(page.locator('[data-figure=stars] dd')).toHaveText(/3\s*\/ 90/);
  await expect(page.locator('.shelf li').first()).toHaveAttribute('aria-label', 'Level 1: fewest tilts 1, par 1');
  expect(await stored(page)).toMatchObject({ records: { 'tilt-001': { stars: 3, bestMoves: 1 } }, settings: { lastLevel: 'tilt-001' } });
});

test('locked levels stay locked, by touch and by address', async ({ page }) => {
  const tilter = await Tilter.open(page, 'levels', { cleared: 3 });
  await expect(page.locator('.level.done')).toHaveCount(3);
  await expect(page.locator('.level.locked')).toHaveCount(26);
  await page.locator('[data-level="5"]').tap({ force: true });
  await expect(page.locator('.toast')).toHaveText('Clear level 4 first.');
  expect(await address(page)).toBe('tilt-levels');
  await page.goto('/#tilt-level-20');
  await expect(page.locator('.levels')).toBeVisible();
  expect(await address(page)).toBe('tilt-levels');
  await page.goto('/#tilt-level-99');
  await expect(page.locator('.home')).toBeVisible();
  await tilter.press('levels');
  await page.locator('[data-level="4"]').tap();
  await expect(page.locator('.play h1')).toContainText('Level 4');
});

test('a level half done is still there after the settings, after back and forward, and after a reload', async ({ page }) => {
  const tilter = await Tilter.open(page, 'levels', { cleared: 19 });
  await page.locator('[data-level="20"]').tap();
  await tilter.tiltAll(solutionOf(20).slice(0, 2));
  const before = await tilter.still();
  await tilter.press('settings');
  await page.locator('[data-name=sound][data-value=off]').tap();
  await tilter.press('back');
  await expect(tilter.count()).toHaveText('2');
  expect(await tilter.still()).toEqual(before);
  await page.goBack();
  await expect(page.locator('.levels')).toBeVisible();
  await page.goForward();
  await expect(tilter.count()).toHaveText('2');
  await page.reload();
  await expect(tilter.count()).toHaveText('2');
  expect(await tilter.still()).toEqual(before);
  await tilter.press('back');
  await page.locator('[data-level="20"]').tap();
  await expect(tilter.count(), 'opened from the list, it starts fresh').toHaveText('0');
});

test('the way back leads through the levels to the platform, and nothing keeps running', async ({ page }) => {
  await page.addInitScript((save) => localStorage.setItem('puzzles:game:tilt', save), tiltSave(12));
  await page.goto('/');
  await page.locator('.card[data-game=tilt] a').tap();
  await expect(page.locator('.home')).toBeVisible();
  await expect(page).toHaveTitle('WOBBLETTO, PLAYETTO');
  const tilter = await Tilter.attach(page);
  await tilter.press('levels');
  await page.locator('[data-level="2"]').tap();
  await tilter.solve(2);
  await tilter.press('next');
  await expect(page.locator('.play h1')).toContainText('Level 3');
  await tilter.press('back');
  await tilter.press('back');
  await expect(page.locator('.home')).toBeVisible();
  await tilter.press('exit');
  await expect(page.locator('.card[data-game=tilt] .count')).toHaveText('12 of 30 levels');
  await expect(page.locator('.featured .figure strong'), 'TRACETTO is untouched').toHaveText('0/30');
  await expect(page.locator('.card[data-game=sort-it] .count'), 'so is SORTETTO').toHaveText('0 of 30 levels');
  await expect(page.locator('[data-figure=recent] dd')).toContainText('WOBBLETTO');
  expect(await address(page)).toBe('');
  await expect(page.locator('.tilt-game')).toHaveCount(0);
});

test('the three games take turns, one at a time', async ({ page }) => {
  await Tilter.open(page);
  await page.goto('/#one-line');
  await expect(page.locator('#game canvas')).toHaveCount(1);
  await expect(page.locator('.tilt-game')).toHaveCount(0);
  await page.goto('/#tilt-level-1');
  await expect(page.locator('.play')).toBeVisible();
  await expect(page.locator('#game canvas')).toHaveCount(0);
  await page.goto('/#sort-it-levels');
  await expect(page.locator('.sort-it .levels')).toBeVisible();
  await expect(page.locator('.tilt-game')).toHaveCount(0);
});

test('the result can be shared as a picture and as words', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const tilter = await Tilter.open(page, 'level-1');
  await tilter.solve(1);
  await tilter.press('share');
  const picture = page.locator('.share img');
  await expect(picture).toBeVisible();
  // The board is on the card, large enough to see: the yellow platform and the green cup.
  const card = await picture.evaluate(async (img) => {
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
    return { size: [image.naturalWidth, image.naturalHeight], butter: count(0xe8, 0xd9, 0x8d), sage: count(0x91, 0xa9, 0x95) };
  });
  expect(card.size).toEqual([1080, 1350]);
  expect(Math.min(card.butter, card.sage)).toBeGreaterThan(3000);
  await page.locator('.share [data-action=copy]').tap();
  await expect(page.locator('.share [role=status]')).toHaveText('Copied. Paste it anywhere.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('WOBBLETTO\nLevel 1\nBALANCED!, Tilts: 1, par 1\n★★★\nPLAYETTO');
  await page.locator('.share [data-action=close]').tap();
  await expect(tilter.result()).toBeVisible();
});

test('settings belong to this game, and the language to the whole platform', async ({ page }) => {
  const tilter = await Tilter.open(page, 'options');
  await page.locator('[data-name=sound][data-value=off]').tap();
  await page.locator('[data-name=language][data-value=zh]').tap();
  await expect(page.locator('.settings h1')).toHaveText('設定');
  const saved = await page.evaluate(() => ({ ...localStorage }));
  expect(JSON.parse(saved['puzzles:game:tilt']!).settings).toEqual({ sound: false });
  expect(`${saved['puzzles:game:one-line'] ?? ''}${saved['puzzles:game:sort-it'] ?? ''}`).not.toContain('"sound":false');
  await tilter.press('back');
  await expect(page.locator('.home .main')).toContainText('開始遊戲');
  await tilter.press('exit');
  await expect(page.locator('.library > h2')).toHaveText('所有遊戲');
});

test('works without motion, for players who turn it off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const tilter = await Tilter.open(page, 'level-9', { cleared: 8 });
  await tilter.solve(9);
  await expect(tilter.result().locator('.stars .on')).toHaveCount(3);
});

for (const language of ['en', 'zh'] as const) {
  test(`every screen fits in ${language}: nothing cut off, controls finger-sized`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('puzzles:preferences', JSON.stringify({ schema: 1, language: value })), language);
    const tilter = await Tilter.open(page, '', { cleared: 29 });
    const check = async (where: string, scrolls: boolean): Promise<void> => {
      await page.waitForTimeout(250);
      const report = await page.evaluate(() => {
        const inside = [...document.querySelectorAll<HTMLElement>('.tilt-game *')].filter((e) => !e.closest('svg, .toast, .stage, .beam') && !e.matches('.head, .board') && getComputedStyle(e).position !== 'absolute');
        const wide = inside.filter((e) => {
          const { left, right } = e.getBoundingClientRect();
          return right > innerWidth + 0.5 || left < -0.5 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.querySelector('.stage, .beam'));
        });
        const small = [...document.querySelectorAll<HTMLElement>('.tilt-game button')].filter((e) => e.offsetWidth < 44 || e.offsetHeight < 44);
        const screen = document.querySelector('.tilt-game > section')!;
        return { wide: wide.map((e) => e.className || e.tagName), small: small.map((e) => e.ariaLabel ?? e.textContent), over: screen.scrollHeight - screen.clientHeight, side: screen.scrollWidth - screen.clientWidth };
      });
      expect(report.wide, where).toEqual([]);
      expect(report.small, where).toEqual([]);
      expect(report.side, `${where} does not scroll sideways`).toBeLessThanOrEqual(0);
      if (!scrolls) expect(report.over, `${where} fits without scrolling`).toBeLessThanOrEqual(0);
    };
    await check('home', false);
    for (const [screen, scrolls] of [['levels', true], ['records', true], ['options', false], ['level-1', false], ['level-24', false], ['level-30', false]] as const) {
      await page.goto(`/#tilt-${screen}`);
      await check(screen, scrolls);
      if (!screen.startsWith('level-')) continue;
      // Every piece lies between the bar at the top and the message, and inside the screen.
      const [head, message] = [(await page.locator('.head').boundingBox())!, (await page.locator('.message').boundingBox())!];
      const stage = (await page.locator('.stage').boundingBox())!;
      expect(stage.y).toBeGreaterThanOrEqual(head.y + head.height - 1);
      expect(stage.y + stage.height).toBeLessThanOrEqual(message.y + 1);
      expect(stage.x).toBeGreaterThanOrEqual(-0.5);
      expect(stage.x + stage.width).toBeLessThanOrEqual(page.viewportSize()!.width + 0.5);
    }
    await tilter.solve(30);
    await page.waitForTimeout(900);
    await check('result', false);
  });
}
