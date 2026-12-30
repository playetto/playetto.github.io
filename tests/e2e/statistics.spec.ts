import { expect, test, type BrowserContext } from '@playwright/test';
import { Sorter, solutionTaps } from './sorter';

/** The public address, answered by this computer, and a counter that only writes down what it is told. */
async function publicSite(context: BrowserContext, local: string, answer: 'counts' | 'blocked'): Promise<string[]> {
  const counted: string[] = [];
  await context.route('https://playetto.github.io/**', async (route) => {
    const { pathname, search } = new URL(route.request().url());
    await route.fulfill({ response: await route.fetch({ url: local + pathname + search }) });
  });
  await context.route('https://playetto.goatcounter.com/**', async (route) => {
    counted.push(new URL(route.request().url()).searchParams.get('p')!);
    expect(route.request().headers()).not.toHaveProperty('cookie');
    await (answer === 'counts' ? route.fulfill({ status: 200, contentType: 'image/gif', body: '' }) : route.abort());
  });
  return counted;
}

test('the public site counts openings and wins, once each', async ({ page, context, baseURL }) => {
  const counted = await publicSite(context, baseURL!, 'counts');
  await page.goto('https://playetto.github.io/');
  await page.locator('a[href="#sort-it"]').first().click();
  await expect(page.locator('.sort-it > section')).toBeVisible();
  await page.goto('https://playetto.github.io/#sort-it-level-1');
  await expect(page.locator('.sort-it .tubes, .sort-it [role=group]').first()).toBeVisible();
  await new Sorter(page).tapAll(solutionTaps(1));
  await expect(page.getByRole('heading', { level: 1, name: /WELL SORTED|SORTED|整理/ })).toBeVisible();
  expect(counted).toEqual(['/', '/sortetto', 'sortetto-level-01']);
});

test('a blocked counter changes nothing for the player', async ({ page, context, baseURL }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  const counted = await publicSite(context, baseURL!, 'blocked');
  await page.goto('https://playetto.github.io/#sort-it-level-1');
  await expect(page.locator('.sort-it > section')).toBeVisible();
  await new Sorter(page).tapAll(solutionTaps(1));
  await expect(page.getByRole('heading', { level: 1, name: /SORTED|整理/ })).toBeVisible();
  expect(counted).toContain('sortetto-level-01');
  expect(errors).toEqual([]);
});

test('anywhere else nothing is counted', async ({ page, context }) => {
  const outside: string[] = [];
  context.on('request', (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).hostname !== 'localhost') outside.push(request.url());
  });
  const sorter = await Sorter.open(page, 'level-1');
  await sorter.tapAll(solutionTaps(1));
  await expect(page.getByRole('heading', { level: 1, name: /SORTED|整理/ })).toBeVisible();
  expect(outside).toEqual([]);
});

test('the settings tell players about it, in both languages, where it happens and nowhere else', async ({ page, context, baseURL }) => {
  await publicSite(context, baseURL!, 'counts');
  await page.goto('https://playetto.github.io/#preferences');
  for (const [button, words] of [['English', 'We count how often games are opened and levels are won, never who is playing.'], ['中文', '我們會計算遊戲打開和過關的次數，不記錄是誰在玩。']] as const) {
    await page.getByRole('button', { name: button }).click();
    await expect(page.getByText(words)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  }
  await page.goto('/#preferences');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText(/We count how often|我們會計算/)).toHaveCount(0);
});
