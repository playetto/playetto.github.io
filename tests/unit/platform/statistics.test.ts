import { afterEach, describe, expect, it, vi } from 'vitest';
import { RELEASED } from '../../../src/games/registry';
import { counterFor, Statistics } from '../../../src/platform/services/Statistics';

const [oneLine, sortIt] = RELEASED;

describe('statistics', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('names what was opened and won by the order players see, not by id', () => {
    const counted: unknown[][] = [];
    const statistics = new Statistics((...count) => counted.push(count));
    statistics.opened();
    statistics.game(sortIt!);
    statistics.won(sortIt!, sortIt!.levelIds[6]!);
    // Level 15 of TRACETTO is filed as level-005.
    statistics.won(oneLine!, 'level-005');
    statistics.won(oneLine!, 'daily-2026-12-30');
    expect(counted).toEqual([
      ['/', 'PLAYETTO', false],
      ['/sortetto', 'SORTETTO', false],
      ['sortetto-level-07', 'SORTETTO 7 ✓', true],
      ['tracetto-level-15', 'TRACETTO 15 ✓', true],
      ['tracetto-daily', 'TRACETTO Daily ✓', true],
    ]);
  });

  it('counts on the public site only', () => {
    const fetch = vi.fn(async () => new Response());
    vi.stubGlobal('fetch', fetch);
    for (const host of ['localhost', '192.168.1.5', 'abc.claudeusercontent.com', 'someone.github.io', '']) new Statistics(counterFor(host)).opened();
    expect(fetch).not.toHaveBeenCalled();
    expect(new Statistics(counterFor('localhost')).counting).toBe(false);
    const statistics = new Statistics(counterFor('playetto.github.io'));
    statistics.opened();
    expect(fetch).toHaveBeenCalledOnce();
    expect(statistics.counting).toBe(true);
  });

  it('sends no more than the name of what happened, and no cookie', () => {
    const fetch = vi.fn(async (_url: string, _options: RequestInit) => new Response());
    vi.stubGlobal('fetch', fetch);
    counterFor('playetto.github.io')!('sortetto-level-07', 'SORTETTO 7 ✓', true);
    const [url, options] = fetch.mock.calls[0]!;
    expect([...new URL(url).searchParams.keys()]).toEqual(['p', 't', 'e', 'rnd']);
    expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer', keepalive: true });
  });

  it('goes unnoticed when it fails', async () => {
    vi.stubGlobal('fetch', async () => Promise.reject(new Error('blocked')));
    expect(() => counterFor('playetto.github.io')!('/', 'x', false)).not.toThrow();
    await new Promise((resolve) => setTimeout(resolve));
  });
});
