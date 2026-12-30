import { describe, expect, it } from 'vitest';
import { GAMES, RELEASED } from '../../../src/games/registry';
import type { ComingSoonGame } from '../../../src/games/types';
import { gameCard } from '../../../src/platform/components/gameCard';
import { html } from '../../../src/platform/components/html';
import { parseAddress, PAGES } from '../../../src/platform/navigation/routes';
import { homePage } from '../../../src/platform/pages/home';
import { Drafts } from '../../../src/platform/services/drafts';
import { DailyService } from '../../../src/shared/daily/DailyService';
import { ProgressService } from '../../../src/shared/progress/ProgressService';
import { MemoryStorage } from '../memoryStorage';

/** No game is announced at the moment. The next one will be, so it stays tested. */
const { id, title, cover, category, description } = GAMES[2]!;
const ANNOUNCED: ComingSoonGame = { id: `${id}-two`, title: `${title} 2`, cover, category, description, status: 'coming-soon' };

describe('game registry', () => {
  it('lists all four games as playable', () => {
    expect(GAMES.map((game) => [game.title, game.status])).toEqual([
      ['TRACETTO', 'released'],
      ['SORTETTO', 'released'],
      ['WOBBLETTO', 'released'],
      ['NUDGETTO', 'released'],
    ]);
    expect(RELEASED.map((game) => [game.id, game.levelIds.length])).toEqual([['one-line', 30], ['sort-it', 30], ['tilt', 30], ['unblock', 30]]);
  });

  it('gives every game a permanent id that works as an address, and full details', () => {
    const ids = GAMES.map((game) => game.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const game of GAMES) {
      expect(game.id).toMatch(/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/);
      expect(PAGES as readonly string[]).not.toContain(game.id);
      expect(game.cover).toMatch(/svg/);
      expect(game.category.en && game.category.zh && game.description.en && game.description.zh).toBeTruthy();
    }
  });

  it('gives a coming soon game nothing to launch', () => {
    const progress = new ProgressService(null, RELEASED);
    expect('load' in ANNOUNCED).toBe(false);
    expect(gameCard(ANNOUNCED, progress).markup).not.toMatch(/<a |<button/);
  });
});

describe('addresses', () => {
  const parse = (address: string) => parseAddress(address, [...GAMES, ANNOUNCED]);

  it('lead to pages and to screens of a game', () => {
    expect(parse('')).toEqual({ kind: 'page', page: 'home' });
    expect(parse('daily')).toEqual({ kind: 'page', page: 'daily' });
    expect(parse('one-line')).toMatchObject({ kind: 'game', screen: '' });
    expect(parse('one-line-level-12')).toMatchObject({ kind: 'game', game: { id: 'one-line' }, screen: 'level-12' });
    expect(parse('sort-it-level-3')).toMatchObject({ kind: 'game', game: { id: 'sort-it' }, screen: 'level-3' });
    expect(parse('unblock-level-30')).toMatchObject({ kind: 'game', game: { id: 'unblock' }, screen: 'level-30' });
    expect(parse('tilt-level-30')).toMatchObject({ kind: 'game', game: { id: 'tilt' }, screen: 'level-30' });
  });

  it.each(['tilt-two', 'tilt-two-level-1'])('send a coming soon game to the library: %s', (address) => {
    expect(parse(address)).toEqual({ kind: 'redirect', instead: 'games' });
  });

  it.each(['nope', 'one-liner', 'ONE-LINE', '<b>', 'home'])('send anything unknown to the homepage: %s', (address) => {
    expect(parse(address)).toEqual({ kind: 'redirect', instead: '' });
  });
});

describe('homepage', () => {
  const page = (levels: number) => {
    const progress = new ProgressService(new MemoryStorage(), RELEASED);
    for (const id of RELEASED[0]!.levelIds.slice(0, levels)) progress.for('one-line').saveRecord(id, () => ({ stars: 3, bestMoves: 9, completions: 1 }));
    return homePage.content({ progress, daily: new DailyService(RELEASED, progress), counting: false }).markup;
  };
  const figure = (markup: string, name: string): string | undefined => new RegExp(`data-figure="${name}"><dt>[^<]*</dt><dd class="[^"]*">([^<]*)`).exec(markup)?.[1];

  it.each([
    [0, 'Start playing', '0/30', '0%'],
    [12, 'Continue playing', '12/30', '10%'],
    [29, 'Continue playing', '29/30', '24%'],
    [30, 'Replay', '30/30', '25%'],
  ])('with %i levels of TRACETTO cleared, offers "%s" and shows real figures', (levels, action, count, rate) => {
    const markup = page(levels);
    expect(markup).toContain(action);
    expect(markup).toContain(`<strong>${count}</strong>`);
    // Four separate figures. The rate is out of the 120 levels of all four games.
    expect([figure(markup, 'released'), figure(markup, 'completed'), figure(markup, 'rate')]).toEqual(['4', String(levels), rate]);
    expect(figure(markup, 'recent')).toBe(levels ? 'TRACETTO' : 'Nothing yet');
  });

  it('marks each card with its status', () => {
    const status = [...page(0).matchAll(/data-game="([^"]+)" data-status="([^"]+)"/g)].map((m) => [m[1], m[2]]);
    expect(status).toEqual([['one-line', 'released'], ['sort-it', 'released'], ['tilt', 'released'], ['unblock', 'released'], ['future', 'none']]);
  });

  it('escapes every value put into it', () => {
    expect(html`<p>${'<img src=x>'}</p>`.markup).toBe('<p>&lt;img src=x&gt;</p>');
  });
});

describe('drafts', () => {
  it('belong to one history entry and survive a reload', () => {
    const storage = new MemoryStorage();
    const drafts = new Drafts(storage);
    drafts.set('a', { cells: [1] });
    drafts.set('b', 2);
    drafts.set('b', null);
    const reloaded = new Drafts(storage);
    expect([reloaded.get('a'), reloaded.get('b')]).toEqual([{ cells: [1] }, null]);
  });

  it('start empty from a damaged note', () => {
    expect(new Drafts(new MemoryStorage({ 'puzzles:drafts': '{{' })).get('a')).toBeNull();
  });
});
