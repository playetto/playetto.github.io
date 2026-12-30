import { afterEach, describe, expect, it } from 'vitest';
import { shareCard } from '../../../src/games/one-line/share/shareCard';
import { Board } from '../../../src/games/one-line/core/Board';
import { solve } from '../../../src/games/one-line/core/solver';
import { LEVELS } from '../../../src/games/one-line/data/levels';
import { setLanguage } from '../../../src/shared/i18n';
import { resultText } from '../../../src/shared/share/resultCard';

afterEach(() => setLanguage('en'));
const path = solve(Board.fromLevel(LEVELS[6]!))!.path;

describe('a shared result in words', () => {
  it('names the game, the level, the result, the moves and the platform', () => {
    const card = shareCard({ puzzle: { kind: 'level', index: 6 }, path, stars: 3, streak: 0 });
    expect(resultText(card)).toBe('TRACETTO\nLevel 7\nPerfect, 15 moves, par 15\n★★★\nPLAYETTO');
    expect(resultText(card, 'https://example.com')).toMatch(/\nhttps:\/\/example\.com$/);
  });

  it('says Completed when par was not reached', () => {
    const longer = [...path, path[0]!, path[0]!];
    expect(resultText(shareCard({ puzzle: { kind: 'level', index: 6 }, path: longer, stars: 2, streak: 0 }))).toContain('Completed, 17 moves, par 15\n★★☆');
  });

  it('adds the streak to a daily result, from the second day', () => {
    const daily = (streak: number) => resultText(shareCard({ puzzle: { kind: 'daily', date: '2026-12-24' }, path, stars: 1, streak }));
    expect(daily(3)).toMatch(/^TRACETTO\nDaily, 24 December\n.*\n★☆☆\n3 days in a row\nPLAYETTO$/);
    expect(daily(1)).not.toContain('in a row');
  });

  it('is written in the current language', () => {
    setLanguage('zh');
    const card = shareCard({ puzzle: { kind: 'level', index: 6 }, path, stars: 3, streak: 0 });
    expect(resultText(card)).toBe('TRACETTO\n第 7 關\n完美，15 步，標準 15 步\n★★★\nPLAYETTO');
  });
});
