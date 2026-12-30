import { expect, test, type Page } from '@playwright/test';
import { LEVELS, minimumOf } from '../../src/games/unblock/data/levels';
import { boardAt, solutionOf, Unblocker, unblockSave } from './unblocker';

const address = (page: Page) => page.evaluate(() => location.hash.slice(1));
const stored = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('puzzles:game:unblock') ?? 'null'));

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('all 30 levels, one after another, by touch, with three stars each', async ({ page }) => {
  test.skip(page.viewportSize()!.width !== 390, 'long, so it plays on one size');
  test.setTimeout(400_000);
  const player = await Unblocker.open(page);
  await player.press('play');
  for (const [i, level] of LEVELS.entries()) {
    await expect(page.locator('.play h1')).toContainText(`Level ${i + 1}`);
    await player.solve(i + 1);
    await expect(player.result().locator('h1')).toHaveText('PATH CLEARED!');
    await expect(page.locator('[data-figure=moves] dd')).toHaveText(String(minimumOf(level)));
    await expect(page.locator('[data-figure=minimum] dd')).toHaveText(String(minimumOf(level)));
    await expect(page.locator('.result .stars .on')).toHaveCount(3);
    if (i < LEVELS.length - 1) await player.press('next');
  }
  await expect(page.locator('.result .main')).toContainText('All 30 levels cleared');
  const save = await stored(page);
  expect(Object.values(save.records).map((r) => (r as { bestMoves: number }).bestMoves)).toEqual(LEVELS.map(minimumOf));
  await player.press('exit');
  await expect(page.locator('.card[data-game=unblock] .count')).toHaveText('30 of 30 levels');
});

test('a tall block slides up and down and never sideways, a wide one sideways and never up or down', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-3', { cleared: 2 });
  const start = await player.drawn();
  for (const [id, right, down, axis] of [['A', 3, 0.3, 1], ['B', -0.3, -3, 0]] as const) {
    await player.pull(id, right, down);
    const now = await player.drawn();
    expect(now[id]![1 - axis], `${id} stays in its line`).toBeCloseTo(start[id]![1 - axis]!, 2);
    expect(Math.abs(now[id]![axis]! - start[id]![axis]!), 'it gives only as far as it is free to').toBeLessThan(0.32);
    await player.cancel();
  }
  // Slantwise, only the part along the line counts.
  await player.pull('B', -2, 2);
  await player.letGo();
  expect((await player.drawn()).B).toEqual([expect.closeTo(1, 2), expect.closeTo(4, 2)]);
  await expect(player.count()).toHaveText('1');
});

test('a block stops at whatever is in its way, however far the finger goes', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-4', { cleared: 3 });
  // B is shut in between the blocks above and below it.
  for (const cells of [-5, 5]) {
    await player.pull('B', 0, cells);
    const { B } = await player.drawn();
    expect(Math.abs(B![1] - 1), 'less than the gap between two blocks').toBeLessThan(0.05);
    await player.letGo();
    expect((await player.drawn()).B).toEqual([expect.closeTo(4, 2), expect.closeTo(1, 2)]);
  }
  await expect(player.count(), 'nothing has moved, so nothing counts').toHaveText('0');
  // C has one free cell below it. In one jump of the finger, the edge of the board still holds it.
  await player.slide('C', 9, 1);
  expect((await player.drawn()).C).toEqual([expect.closeTo(3, 2), expect.closeTo(3, 2)]);
  await expect(player.count()).toHaveText('1');
  // The target runs into C, wherever that is, and never through it.
  await player.press('restart');
  await player.pull('X', 6, 0, 1);
  expect((await player.drawn()).X![0]).toBeLessThan(1.05);
  await player.letGo();
  await expect(player.result()).toHaveCount(0);
});

test('blocks snap to whole cells, and only another cell is a move', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-3', { cleared: 2 });
  await player.slide('B', -0.4);
  expect((await player.drawn()).B).toEqual([expect.closeTo(3, 2), expect.closeTo(4, 2)]);
  await expect(player.count()).toHaveText('0');
  await player.slide('B', -0.6);
  expect((await player.drawn()).B).toEqual([expect.closeTo(2, 2), expect.closeTo(4, 2)]);
  await expect(player.count()).toHaveText('1');
  await player.slide('B', -2.2);
  expect((await player.drawn()).B).toEqual([expect.closeTo(0, 2), expect.closeTo(4, 2)]);
  await expect(player.count(), 'two cells in one go are one move').toHaveText('2');
  // There and back under one finger is no move, nor is a tap.
  await player.pull('B', 2, 0);
  const box = (await player.block('B').boundingBox())!;
  await player.send('touchMove', box.x - (await player.unit()), box.y + 20);
  await player.letGo();
  await player.block('A').tap();
  await expect(player.count()).toHaveText('2');
});

test('the hardest level can be won on every screen size', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-30', { cleared: 29 });
  await player.solve(30);
  expect((await stored(page)).records['unblock-030']).toEqual({ stars: 3, bestMoves: 39, completions: 1 });
});

test('the target leaves as soon as it touches the exit, and the level is over', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-1');
  await player.slide('A', -1);
  // From the second column, two and a half cells bring its front to the exit.
  await player.slide('X', 2.4);
  await expect(player.result(), 'not quite there yet').toHaveCount(0);
  expect((await player.drawn()).X![0]).toBeCloseTo(3, 2);
  await player.press('undo');
  await player.slide('X', 2.6);
  await expect(player.result()).toBeVisible();
  await expect(page.locator('[data-figure=moves] dd')).toHaveText('2');
});

test('undo goes back one move at a time, restart to the beginning', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-12', { cleared: 11 });
  await expect(page.locator('[data-do=undo]')).toBeDisabled();
  await expect(page.locator('[data-do=restart]')).toBeDisabled();
  const board = boardAt(12);
  const seen = [await player.drawn()];
  for (const move of solutionOf(12).slice(0, 5)) {
    await player.play(board, [move]);
    seen.push(await player.drawn());
  }
  while (seen.length > 3) {
    seen.pop();
    await player.press('undo');
    expect(await player.drawn()).toEqual(seen.at(-1));
    await expect(player.count()).toHaveText(String(seen.length - 1));
  }
  await player.press('restart');
  expect(await player.drawn()).toEqual(seen[0]);
  await expect(player.count()).toHaveText('0');
  await expect(page.locator('[data-do=undo]')).toBeDisabled();
  await player.solve(12);
});

test('hints show one move at a time, move nothing, and lead to the end', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-9', { cleared: 8 });
  const board = boardAt(9);
  const words = { left: /to the left\.$/, right: /to the right\.$/, up: / up\.$/, down: / down\.$/ };
  const moves = solutionOf(9);
  for (const [i, move] of moves.entries()) {
    const before = await player.drawn();
    await player.press('hint');
    const { id, horizontal } = board.blocks[move.block]!;
    await expect(page.locator('.block.wanted')).toHaveCount(1);
    await expect(player.block(id)).toHaveClass(/wanted/);
    await expect(page.locator('.goal')).toBeVisible();
    await expect(player.message()).toHaveText(i === moves.length - 1 ? 'The way is clear. Take the orange block out.' : words[horizontal ? (move.to > move.from ? 'right' : 'left') : move.to > move.from ? 'down' : 'up']);
    expect(await player.drawn()).toEqual(before);
    await expect(player.count()).toHaveText(String(i));
    await player.play(board, [move]);
    await expect(page.locator('.wanted')).toHaveCount(0);
  }
  await expect(player.result().locator('.stars .on')).toHaveCount(3);
});

test('a hint need not be taken: the player goes another way, and the next hint starts from there', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-4', { cleared: 3 });
  await player.press('hint');
  await expect(player.block('A')).toHaveClass(/wanted/);
  await player.slide('C', 1);
  await expect(page.locator('.wanted')).toHaveCount(0);
  await expect(player.count()).toHaveText('1');
  await player.press('hint');
  await expect(page.locator('.block.wanted')).toHaveCount(1);
  await expect(player.block('C')).not.toHaveClass(/wanted/);
});

test('stars follow the moves, and a better result replaces a worse one', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-2', { cleared: 1 });
  const board = boardAt(2);
  const X = 0;
  for (const [wasted, stars, best] of [[4, 1, 7], [2, 2, 5], [0, 3, 3], [2, 2, 3]] as const) {
    // To and fro with the target costs moves and changes nothing else.
    for (let i = 0; i < wasted; i++) await player.play(board, [{ block: X, from: i % 2, to: 1 - (i % 2) }]);
    await player.play(board, solutionOf(2));
    await expect(player.result()).toBeVisible();
    await expect(page.locator('[data-figure=moves] dd')).toHaveText(String(3 + wasted));
    await expect(page.locator('.result .stars .on')).toHaveCount(stars);
    await expect(page.locator('[data-figure=best] dd')).toHaveText(String(best));
    await player.press('again');
    await expect(player.count()).toHaveText('0');
  }
  expect((await stored(page)).records['unblock-002']).toEqual({ stars: 3, bestMoves: 3, completions: 4 });
});

test('quick hands do no harm: moves on top of each other, undo and restart in mid-slide, a second finger', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-16', { cleared: 15 });
  const board = boardAt(16);
  const moves = solutionOf(16);
  // Nothing is waited for, not even the counter.
  for (const { block, from, to } of moves.slice(0, 6)) await player.slide(board.blocks[block]!.id, to - from, 1);
  await expect(player.count()).toHaveText('6');
  for (let i = 0; i < 3; i++) await player.press('undo');
  await expect(player.count()).toHaveText('3');
  // The rest of the solution fits, so every block is where the game has it.
  await player.play(board, moves.slice(3, 8));

  // Undo while a finger holds a block: the block is let go of, and the last move is taken back.
  const held = board.blocks[moves[8]!.block]!.id;
  await player.pull(held, board.blocks[moves[8]!.block]!.horizontal ? -1 : 0, board.blocks[moves[8]!.block]!.horizontal ? 0 : -1);
  await page.locator('[data-do=undo]').evaluate((button) => (button as HTMLElement).click());
  await expect(player.count()).toHaveText('7');
  await player.letGo();
  await expect(player.count(), 'the finger that is still down holds nothing any more').toHaveText('7');
  await player.play(board, moves.slice(7));
  await expect(player.result()).toBeVisible();

  // Two fingers on two blocks: only the first one holds.
  await page.goto('/#unblock-level-4');
  await player.unit();
  const [a, c] = [(await player.block('A').boundingBox())!, (await player.block('C').boundingBox())!];
  const touch = await page.context().newCDPSession(page);
  const points = (dx: number, dy: number) => [
    { x: a.x + 20 + dx, y: a.y + 20, id: 1 },
    { x: c.x + 20, y: c.y + 60 + dy, id: 2 },
  ];
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(0, 0).slice(0, 1) });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: points(0, 0) });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: points(-a.width, a.height) });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect(player.count()).toHaveText('1');
  expect(await player.at('A')).toBe(2);
  expect(await player.at('C')).toBe(2);
});

test('a call coming in puts the held block back, and is not a move', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-3', { cleared: 2 });
  const before = await player.drawn();
  await player.pull('B', -2, 0);
  await player.cancel();
  expect(await player.drawn()).toEqual(before);
  await expect(player.count()).toHaveText('0');
});

test('leaving at the very end still saves the level, and no result pops up later', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-2', { cleared: 1 });
  await player.play(boardAt(2), solutionOf(2).slice(0, 2));
  await player.slide('X', 5, 1);
  await page.locator('.play [data-do=back]').evaluate((button) => (button as HTMLElement).click());
  await expect(page.locator('.levels')).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.locator('.levels')).toBeVisible();
  expect((await stored(page)).records['unblock-002']).toEqual({ stars: 3, bestMoves: 3, completions: 1 });
});

test('progress is there after closing the page, and the next level is offered', async ({ page }) => {
  const player = await Unblocker.open(page, 'level-1');
  await player.solve(1);
  await page.goto('about:blank');
  await page.goto('/#unblock');
  await expect(page.locator('.summary')).toContainText('1 of 30 levels');
  await expect(page.locator('.home .main')).toContainText('Level 2');
  await player.press('records');
  await expect(page.locator('[data-figure=stars] dd')).toHaveText(/3\s*\/ 90/);
  await expect(page.locator('.fewest-moves li').first()).toHaveAttribute('aria-label', 'Level 1: fewest moves 2, minimum 2');
  await expect(page.locator('.fewest-moves .fewest')).toHaveCount(1);
  expect(await stored(page)).toMatchObject({ records: { 'unblock-001': { stars: 3, bestMoves: 2 } }, settings: { lastLevel: 'unblock-001' } });
});

test('locked levels stay locked, by touch and by address', async ({ page }) => {
  const player = await Unblocker.open(page, 'levels', { cleared: 3 });
  await expect(page.locator('.level.done')).toHaveCount(3);
  await expect(page.locator('.level.locked')).toHaveCount(26);
  await page.locator('[data-level="5"]').tap({ force: true });
  await expect(page.locator('.toast')).toHaveText('Clear level 4 first.');
  expect(await address(page)).toBe('unblock-levels');
  await page.goto('/#unblock-level-20');
  await expect(page.locator('.levels')).toBeVisible();
  expect(await address(page)).toBe('unblock-levels');
  await page.goto('/#unblock-level-99');
  await expect(page.locator('.home')).toBeVisible();
  await player.press('levels');
  await page.locator('[data-level="4"]').tap();
  await expect(page.locator('.play h1')).toContainText('Level 4');
});

test('a level half done is still there after the settings, after back and forward, and after a reload', async ({ page }) => {
  const player = await Unblocker.open(page, 'levels', { cleared: 14 });
  await page.locator('[data-level="15"]').tap();
  await player.play(boardAt(15), solutionOf(15).slice(0, 4));
  const before = await player.drawn();
  await player.press('settings');
  await page.locator('[data-name=sound][data-value=off]').tap();
  await player.press('back');
  await expect(player.count()).toHaveText('4');
  expect(await player.drawn()).toEqual(before);
  await page.goBack();
  await expect(page.locator('.levels')).toBeVisible();
  await page.goForward();
  await expect(player.count()).toHaveText('4');
  await page.reload();
  await expect(player.count()).toHaveText('4');
  expect(await player.drawn()).toEqual(before);
  await player.press('back');
  await page.locator('[data-level="15"]').tap();
  await expect(player.count(), 'opened from the list, it starts fresh').toHaveText('0');
});

test('the way back leads through the levels to the platform, and nothing keeps running', async ({ page }) => {
  await page.addInitScript((save) => localStorage.setItem('puzzles:game:unblock', save), unblockSave(12));
  await page.goto('/');
  await page.locator('.card[data-game=unblock] a').tap();
  await expect(page.locator('.home')).toBeVisible();
  await expect(page).toHaveTitle('NUDGETTO, PLAYETTO');
  const player = await Unblocker.attach(page);
  await player.press('levels');
  await page.locator('[data-level="2"]').tap();
  await player.solve(2);
  await player.press('next');
  await expect(page.locator('.play h1')).toContainText('Level 3');
  await player.press('back');
  await player.press('back');
  await expect(page.locator('.home')).toBeVisible();
  await player.press('exit');
  await expect(page.locator('.card[data-game=unblock] .count')).toHaveText('12 of 30 levels');
  await expect(page.locator('.featured .figure strong'), 'TRACETTO is untouched').toHaveText('0/30');
  for (const id of ['sort-it', 'tilt']) await expect(page.locator(`.card[data-game=${id}] .count`), `so is ${id}`).toHaveText('0 of 30 levels');
  await expect(page.locator('[data-figure=recent] dd')).toContainText('NUDGETTO');
  expect(await address(page)).toBe('');
  await expect(page.locator('.unblock-game')).toHaveCount(0);
});

test('the four games take turns, one at a time', async ({ page }) => {
  await Unblocker.open(page);
  for (const [screen, there] of [['one-line', '#game canvas'], ['unblock-level-1', '.unblock-game .play'], ['sort-it-levels', '.sort-it .levels'], ['unblock-records', '.unblock-game .records'], ['tilt-level-1', '.tilt-game .play'], ['unblock', '.unblock-game .home']] as const) {
    await page.goto(`/#${screen}`);
    await expect(page.locator(there)).toBeVisible();
    await expect(page.locator('#game > *')).toHaveCount(1);
  }
});

test('the result can be shared as a picture and as words', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const player = await Unblocker.open(page, 'level-1');
  await player.solve(1);
  await player.press('share');
  const picture = page.locator('.share img');
  await expect(picture).toBeVisible();
  // The board is on the card, large enough to see: its floor, and the target outside it.
  const card = await picture.evaluate(async (img) => {
    const image = img as HTMLImageElement;
    await image.decode();
    const canvas = Object.assign(document.createElement('canvas'), { width: image.naturalWidth, height: image.naturalHeight });
    const context2d = canvas.getContext('2d')!;
    context2d.drawImage(image, 0, 0);
    const { data } = context2d.getImageData(84, 244, 912, 690);
    const count = (r: number, g: number, b: number): number => {
      let n = 0;
      for (let i = 0; i < data.length; i += 4) if (Math.abs(data[i]! - r) + Math.abs(data[i + 1]! - g) + Math.abs(data[i + 2]! - b) < 12) n++;
      return n;
    };
    return { size: [image.naturalWidth, image.naturalHeight], target: count(0xe5, 0xa1, 0x6f), sand: count(0xd8, 0xc7, 0xad) };
  });
  expect(card.size).toEqual([1080, 1350]);
  expect(Math.min(card.target, card.sand)).toBeGreaterThan(6000);
  await page.locator('.share [data-action=copy]').tap();
  await expect(page.locator('.share [role=status]')).toHaveText('Copied. Paste it anywhere.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('NUDGETTO\nLevel 1\nPATH CLEARED!, Moves: 2, minimum 2\n★★★\nPLAYETTO');
  await page.locator('.share [data-action=close]').tap();
  await expect(player.result()).toBeVisible();
});

test('settings belong to this game, and the language to the whole platform', async ({ page }) => {
  const player = await Unblocker.open(page, 'options');
  await page.locator('[data-name=sound][data-value=off]').tap();
  await page.locator('[data-name=language][data-value=zh]').tap();
  await expect(page.locator('.settings h1')).toHaveText('設定');
  const saved = await page.evaluate(() => ({ ...localStorage }));
  expect(JSON.parse(saved['puzzles:game:unblock']!).settings).toEqual({ sound: false });
  for (const id of ['one-line', 'sort-it', 'tilt']) expect(saved[`puzzles:game:${id}`] ?? '').not.toContain('"sound":false');
  await player.press('back');
  await expect(page.locator('.home .main')).toContainText('開始遊戲');
  await player.press('exit');
  await expect(page.locator('.library > h2')).toHaveText('所有遊戲');
});

test('works without motion, for players who turn it off', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const player = await Unblocker.open(page, 'level-5', { cleared: 4 });
  await player.solve(5);
  await expect(player.result().locator('.stars .on')).toHaveCount(3);
});

for (const language of ['en', 'zh'] as const) {
  test(`every screen fits in ${language}: nothing cut off, controls finger-sized`, async ({ page }) => {
    await page.addInitScript((value) => localStorage.setItem('puzzles:preferences', JSON.stringify({ schema: 1, language: value })), language);
    const player = await Unblocker.open(page, '', { cleared: 29 });
    const check = async (where: string, scrolls: boolean): Promise<void> => {
      await page.waitForTimeout(250);
      const report = await page.evaluate(() => {
        const inside = [...document.querySelectorAll<HTMLElement>('.unblock-game *')].filter((e) => !e.closest('svg, .toast, .stage') && !e.matches('.head, .board') && getComputedStyle(e).position !== 'absolute');
        const wide = inside.filter((e) => {
          const { left, right } = e.getBoundingClientRect();
          return right > innerWidth + 0.5 || left < -0.5 || (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline' && !e.querySelector('.stage'));
        });
        const small = [...document.querySelectorAll<HTMLElement>('.unblock-game button, .block')].filter((e) => e.offsetWidth < 44 || e.offsetHeight < 44);
        const screen = document.querySelector('.unblock-game > section')!;
        return { wide: wide.map((e) => e.className || e.tagName), small: small.map((e) => e.ariaLabel ?? e.textContent), over: screen.scrollHeight - screen.clientHeight, side: screen.scrollWidth - screen.clientWidth };
      });
      expect(report.wide, where).toEqual([]);
      expect(report.small, where).toEqual([]);
      expect(report.side, `${where} does not scroll sideways`).toBeLessThanOrEqual(0);
      if (!scrolls) expect(report.over, `${where} fits without scrolling`).toBeLessThanOrEqual(0);
    };
    await check('home', false);
    for (const [screen, scrolls] of [['levels', true], ['records', true], ['options', false], ['level-1', false], ['level-16', false], ['level-30', false]] as const) {
      await page.goto(`/#unblock-${screen}`);
      await check(screen, scrolls);
      if (!screen.startsWith('level-')) continue;
      // The whole board lies between the bar at the top and the message, and inside the screen.
      const [head, message] = [(await page.locator('.head').boundingBox())!, (await page.locator('.message').boundingBox())!];
      const stage = (await page.locator('.stage').boundingBox())!;
      const frame = (await player.unit()) * 0.14;
      expect(stage.y - frame).toBeGreaterThanOrEqual(head.y + head.height - 1);
      expect(stage.y + stage.height + frame).toBeLessThanOrEqual(message.y + 1);
      expect(stage.x - frame).toBeGreaterThanOrEqual(0);
      expect(stage.x + stage.width + frame * 4).toBeLessThanOrEqual(page.viewportSize()!.width + 0.5);
    }
    await page.goto('/#unblock-level-1');
    await player.solve(1);
    await page.waitForTimeout(900);
    await check('result', false);
  });
}
