import { dailyLevel } from '../core/daily';
import { dateFromKey, dateKey } from '../core/dates';
import type { LevelDefinition } from '../core/types';
import { longDate, t } from '../i18n';
import { LEVELS } from './levels';

/** What the player is playing: a level from the pack, or the puzzle of a certain day. */
export type LevelRef = { readonly kind: 'level'; readonly index: number };
export type DailyRef = { readonly kind: 'daily'; readonly date: string };
export type PuzzleRef = LevelRef | DailyRef;

export { dailyId, LEVEL_IDS } from './ids';

const days = new Map<string, LevelDefinition>();

export const today = (): DailyRef => ({ kind: 'daily', date: dateKey(new Date()) });

export const dailyDate = (ref: DailyRef): string => longDate(dateFromKey(ref.date));

/** "Level 7", or "Daily challenge, 24 December", in the current language. */
export function puzzleTitle(ref: PuzzleRef): string {
  return ref.kind === 'level' ? t('levelTitle', { n: ref.index + 1 }) : t('dailyDated', { date: dailyDate(ref) });
}

export function resolveLevel(ref: PuzzleRef): LevelDefinition {
  if (ref.kind === 'level') {
    const level = LEVELS[ref.index];
    if (!level) throw new Error(`There is no level ${ref.index + 1}`);
    return level;
  }
  let level = days.get(ref.date);
  if (!level) {
    level = dailyLevel(dateFromKey(ref.date));
    days.set(ref.date, level);
  }
  return level;
}
