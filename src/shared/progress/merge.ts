import type { GameSave, LevelRecord } from './types';

/** For every other detail of a record, more is better. */
const LESS_IS_BETTER = new Set(['bestMoves', 'solvedAt']);

/** The best of two records of one level. Nothing either of them holds is lost or made worse. */
export function mergeRecord(a: LevelRecord, b: LevelRecord): LevelRecord {
  const merged: Record<string, number> = { ...b, ...a };
  for (const detail of Object.keys(merged)) {
    const [x, y] = [a[detail], b[detail]];
    if (x !== undefined && y !== undefined) merged[detail] = LESS_IS_BETTER.has(detail) ? Math.min(x, y) : Math.max(x, y);
  }
  return merged as LevelRecord;
}

/**
 * Two saves of one game as one. Records are joined level by level. For settings `mine` gives way,
 * except for the ones in `chosen`, which the player has just set here.
 */
export function mergeSaves(mine: GameSave, other: GameSave, chosen: ReadonlySet<string>): GameSave {
  const records: Record<string, LevelRecord> = { ...other.records };
  for (const [id, record] of Object.entries(mine.records)) records[id] = records[id] ? mergeRecord(record, records[id]) : record;
  const kept = Object.fromEntries(Object.entries(mine.settings).filter(([name]) => chosen.has(name)));
  return {
    game: mine.game,
    lastPlayed: [mine.lastPlayed, other.lastPlayed].filter((time) => time !== null).sort((a, b) => Date.parse(a) - Date.parse(b)).at(-1) ?? null,
    records,
    settings: { ...mine.settings, ...other.settings, ...kept },
  };
}

/** The same content gives the same text, whatever order it was put together in. */
export function fingerprint(value: unknown): string {
  return JSON.stringify(value, (_, part: unknown) =>
    typeof part === 'object' && part !== null && !Array.isArray(part) ? Object.fromEntries(Object.entries(part).sort(([a], [b]) => (a < b ? -1 : 1))) : part,
  );
}
