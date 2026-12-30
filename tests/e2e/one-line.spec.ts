import { expect, test } from '@playwright/test';
import type { Cell } from '../../src/games/one-line/core/types';
import { LEVELS } from '../../src/games/one-line/data/levels';
import { Player, routeFor } from './player';

const at = (row: number, col: number): Cell => ({ row, col });
/** A save with levels 1 to `upTo` cleared. */
const cleared = (upTo: number, extra: object = {}) => ({
  version: 1,
  sound: true,
  levels: Object.fromEntries(LEVELS.slice(0, upTo).map((level) => [level.id, { stars: 3, bestMoves: level.par, completions: 1 }])),
  ...extra,
});

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

async function openLevel(player: Player, level: number): Promise<void> {
  await player.scene('Home');
  await player.tap('levels');
  await player.scene('Levels');
  await player.tap(`level-${level}`);
  await player.scene('Game');
}

test('all 30 levels can be won by touch, one after another, and progress survives a reload', async ({ page }, info) => {
  test.skip(info.project.name !== 'phone 390x844', 'The full run is long, so it plays on one screen. The next test covers the rest.');
  test.setTimeout(300_000);
  const player = await Player.start(page);
  await player.tap('play');
  for (let level = 1; level <= LEVELS.length; level++) {
    await player.scene('Game');
    await player.draw(routeFor(level), 2);
    await player.scene('Complete');
    if (level < LEVELS.length) await player.tap('next');
  }
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('puzzles:game:one-line')!));
  expect(Object.keys(saved.records)).toHaveLength(LEVELS.length);
  expect(Object.values(saved.records).every((r) => (r as { stars: number }).stars === 3)).toBe(true);

  await page.reload();
  await player.home();
  await openLevel(player, LEVELS.length);
});

test('the last level of every chapter can be won by touch', async ({ page }) => {
  const player = await Player.start(page, cleared(LEVELS.length - 1));
  for (const level of [5, 10, 15, 20, 25, 30]) {
    await openLevel(player, level);
    await player.draw(routeFor(level), 2);
    await player.scene('Complete');
    await player.tap('levels');
    await player.scene('Levels');
    await player.tap('back');
    await player.scene('Home');
  }
});

test('a fast flick with almost no touch events still draws every cell', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 4), at(4, 4)], 1);
  expect((await player.state()).trail).toBe('11 12 13 14 24 34 44');
});

test('illegal moves are refused and leave the line as it was', async ({ page }) => {
  const player = await Player.start(page, cleared(2));
  await openLevel(player, 3);

  await player.draw([at(0, 1), at(1, 1)]);
  expect((await player.state()).moves, 'obstacle').toBe(0);

  await player.draw([at(0, 1), at(0, 2)]);
  expect(await player.state(), 'end before targets').toMatchObject({ moves: 0, status: 'drawing', missing: 3 });

  await player.draw([at(0, 1), at(0, 0), at(1, 0), at(2, 0), at(2, 1)]);
  await player.down(at(2, 1));
  await player.slide([at(1, 1)]);
  await player.up();
  expect((await player.state()).trail, 'obstacle mid-line').toBe('01 00 10 20 21');
});

test('the line cannot cross itself', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 2), at(1, 3), at(2, 3), at(2, 2), at(1, 2)]);
  expect((await player.state()).trail).toBe('11 12 13 23 22');
});

test('undo, restart, sliding back, and lifting then carrying on', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 2), at(1, 3)]);
  await player.tap('undo');
  await expect.poll(async () => (await player.state()).trail).toBe('11 12');

  await player.draw([at(1, 2), at(1, 3), at(2, 3), at(1, 3)]);
  expect((await player.state()).trail).toBe('11 12 13');

  await player.tap('restart');
  await expect.poll(async () => (await player.state()).moves).toBe(0);

  const route = routeFor(1);
  await player.draw(route.slice(0, 4));
  await player.draw(route.slice(3));
  await player.scene('Complete');
});

test('a dead end is recognised and does not count as a win', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 2), at(0, 2), at(0, 1), at(0, 0), at(1, 0), at(2, 0), at(2, 1), at(2, 2), at(3, 2), at(3, 1), at(3, 0), at(4, 0)]);
  expect(await player.state()).toMatchObject({ moves: 12, status: 'stuck', missing: 1 });
});

test('hints finish the level from a line that began with a detour', async ({ page }) => {
  const player = await Player.start(page, cleared(14));
  await openLevel(player, 15);
  await player.draw([at(3, 2), at(2, 2), at(1, 2)]);
  for (let i = 0; i < 12 && (await page.evaluate(() => window.__ONE_LINE__!.scene.isActive('Game'))); i++) {
    if ((await player.state()).status === 'complete') break;
    await player.tap('hint');
    await page.waitForTimeout(150);
    const { head, next } = await page.evaluate(() => {
      const scene = window.__ONE_LINE__!.scene.getScene('Game') as unknown as { path: { head: Cell }; view: { hint: Cell[] } };
      return { head: { ...scene.path.head }, next: scene.view.hint.map((c) => ({ ...c })) };
    });
    await player.draw([head, ...next]);
  }
  await player.scene('Complete');
  // The hint keeps a line that can still be finished, so the detour stays: 18 moves, par is 16.
  const result = await page.evaluate(() => JSON.parse(localStorage.getItem('puzzles:game:one-line')!).records['level-005']);
  expect(result).toMatchObject({ bestMoves: 18, stars: 2 });
});

test('locked levels stay shut until the one before is cleared', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('levels');
  await player.scene('Levels');
  await player.tap('level-2');
  await page.waitForTimeout(500);
  expect(await page.evaluate(() => window.__ONE_LINE__!.scene.isActive('Levels'))).toBe(true);
  await player.tap('level-1');
  await player.scene('Game');
});

test('the daily challenge is playable and its result can be shared', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const player = await Player.start(page);
  await player.tap('daily');
  await player.scene('Game');
  for (let i = 0; i < 20 && (await player.state()).status !== 'complete'; i++) {
    await player.tap('hint');
    await page.waitForTimeout(150);
    const cells = await page.evaluate(() => {
      const scene = window.__ONE_LINE__!.scene.getScene('Game') as unknown as { path: { head: Cell }; view: { hint: Cell[] } };
      return [{ ...scene.path.head }, ...scene.view.hint.map((c) => ({ ...c }))];
    });
    await player.draw(cells);
  }
  await player.scene('Complete');
  await page.waitForTimeout(700);
  await player.tap('share');
  const picture = page.locator('.share img');
  await expect(picture).toBeVisible();
  expect(await picture.evaluate((img: HTMLImageElement) => [img.naturalWidth, img.naturalHeight])).toEqual([1080, 1350]);
  await page.locator('[data-action=copy]').tap();
  await expect(page.locator('.share [role=status]')).toHaveText('Copied. Paste it anywhere.');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^TRACETTO\nDaily, .+\nPerfect, \d+ moves, par \d+\n★★★\nPLAYETTO$/);
  await page.locator('[data-action=close]').tap();
  await expect(picture).toHaveCount(0);
  await player.tap('next');
  await player.scene('Home');
});

for (const [language, name] of [['en', 'English'], ['zh', 'Chinese']] as const) {
  test(`in ${name}, text never collides or leaves the screen, and controls are finger-sized`, async ({ page }) => {
    // The longest date, and a Saturday, when the daily board is at its largest.
    await page.clock.setFixedTime(new Date(2026, 8, 26, 10));
    const player = await Player.start(page, cleared(LEVELS.length, { language }));
    const audit = async (scene: string, where = scene): Promise<void> => {
      await player.scene(scene);
      const report = await page.evaluate((key) => {
        const { controls, children } = window.__ONE_LINE__!.scene.getScene(key) as unknown as {
          controls: Map<string, { area: { x: number; y: number; w: number; h: number } }>;
          children: { list: { type: string; text?: string; getBounds(): { x: number; y: number; right: number; bottom: number } }[] };
        };
        const labels = children.list.filter((o) => o.type === 'Text' && o.text);
        const outside = labels
          .filter((o) => {
            const b = o.getBounds();
            return b.x < 0 || b.y < 0 || b.right > innerWidth || b.bottom > innerHeight;
          })
          .map((o) => o.text);
        // A text box has empty space above and below its letters. Compare the part the letters fill.
        const texts = labels.map((o) => {
          const { x, y, right, bottom } = o.getBounds();
          const height = bottom - y;
          return { text: o.text!, x, right, y: y + height * 0.2, bottom: bottom - height * 0.18 };
        });
        const collisions = texts.flatMap((a, i) =>
          texts
            .slice(i + 1)
            .filter((c) => Math.min(a.right, c.right) - Math.max(a.x, c.x) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.y, c.y) > 1)
            .map((c) => `${a.text} / ${c.text}`),
        );
        const small = [...controls].filter(([, c]) => c.area.w < 44 || c.area.h < 44).map(([n]) => n);
        return { outside, collisions, small, scrolled: document.scrollingElement!.scrollTop };
      }, scene);
      expect(report, where).toEqual({ outside: [], collisions: [], small: [], scrolled: 0 });
    };
    const board = () =>
      page.evaluate(() => {
        const scene = window.__ONE_LINE__!.scene.getScene('Game') as unknown as {
          message: { getBounds(): { bottom: number } }; controls: Map<string, { area: { y: number } }>; view: { geometry: { cell: number } };
        };
        return { gap: scene.controls.get('undo')!.area.y - scene.message.getBounds().bottom, cell: scene.view.geometry.cell };
      });

    await audit('Home');
    await player.tap('settings');
    await audit('Settings');
    await player.tap('back');
    await player.scene('Home');
    await player.tap('daily');
    await audit('Game', 'Daily');
    await player.tap('back');
    await player.scene('Home');

    await player.tap('levels');
    await audit('Levels');
    await player.tap('level-30');
    await audit('Game', 'Level 30');
    expect((await board()).cell).toBeGreaterThanOrEqual(36);
    // The longest message there is, after a line that cannot be finished.
    const route = routeFor(30);
    await player.draw([route[0]!, { row: route[0]!.row + 1, col: route[0]!.col }]);
    await player.tap('hint');
    await page.waitForTimeout(100);
    await audit('Game', 'Hint');
    expect((await board()).gap).toBeGreaterThanOrEqual(0);
    await player.tap('restart');
    await player.draw(route, 2);
    await audit('Complete', 'Level 30 complete');
  });
}

test('settings switch the language mid-puzzle without losing the line, and remember it', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 2), at(1, 3)]);
  const words = (scene: string) =>
    page.evaluate((key) => {
      const { children } = window.__ONE_LINE__!.scene.getScene(key);
      return children.list.map((o) => (o as { text?: string }).text).filter(Boolean);
    }, scene);
  expect(await words('Game')).toContain('Level 1');

  await player.tap('settings');
  await player.scene('Settings');
  // The board underneath must not react while settings are open.
  await page.touchscreen.tap(195, 330);
  await player.tap('language-zh');
  await expect.poll(() => words('Settings')).toEqual(expect.arrayContaining(['設定', '語言', '音樂', '音效']));
  await player.tap('back');
  await player.scene('Game');
  expect(await words('Game')).toEqual(expect.arrayContaining(['第 1 關', '復原', '重來', '提示']));
  expect((await player.state()).trail).toBe('11 12 13');

  await page.reload();
  await player.home();
  expect(await words('Home')).toContain('開始遊戲');
  expect(await page.evaluate(() => document.documentElement.lang)).toBe('zh-Hant-TW');
});

test.describe('on a device set to Chinese', () => {
  test.use({ locale: 'zh-TW' });
  test('the game starts in Chinese, in its own font', async ({ page }) => {
    await Player.start(page);
    expect(await page.evaluate(() => document.documentElement.lang)).toBe('zh-Hant-TW');
    // Every bundled face is ready before the first word is drawn, so none falls back to a system font.
    expect(await page.evaluate(() => [...document.fonts].filter((face) => face.status !== 'loaded').length)).toBe(0);
  });
});

test('music and sound effects switch on and off separately, and remember it', async ({ page }) => {
  const player = await Player.start(page);
  const audio = () =>
    page.evaluate(async () => {
      const path = '/src/games/one-line/services.ts';
      const { music, sound } = (await import(/* @vite-ignore */ path)) as typeof import('../../src/games/one-line/services');
      const { engine } = music as unknown as { engine: { running: boolean; music: GainNode | null } };
      return { running: engine.running, music: music.enabled, effects: sound.enabled, volume: engine.music?.gain.value ?? 0 };
    });
  expect(await audio()).toMatchObject({ running: false, music: true, effects: true });
  await player.tap('settings');
  await player.scene('Settings');
  await expect.poll(async () => (await audio()).volume, 'music fades in after the first touch').toBeGreaterThan(0.2);

  await player.tap('music-off');
  await expect.poll(async () => (await audio()).volume, 'music fades out').toBeLessThan(0.01);
  expect(await audio()).toMatchObject({ running: true, music: false, effects: true });
  await player.tap('effects-off');
  await player.tap('music-on');
  await expect.poll(async () => (await audio()).volume).toBeGreaterThan(0.2);
  expect(await audio()).toMatchObject({ music: true, effects: false });

  await page.reload();
  await player.home();
  expect(await audio()).toMatchObject({ music: true, effects: false });
});

test('resizing mid-puzzle keeps the line', async ({ page }) => {
  const player = await Player.start(page);
  await player.tap('play');
  await player.scene('Game');
  await player.draw([at(1, 1), at(1, 2), at(1, 3)]);
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: height - 60 });
  await page.waitForTimeout(300);
  await player.draw([at(1, 3), at(2, 3)]);
  expect((await player.state()).trail).toBe('11 12 13 23');
});
