import type { Stars } from '../config/scoring';

/** The save key TRACETTO used on its own, up to version 0.2. Read once for migration, never written. */
export const LEGACY_KEY = 'one-line:save';

export interface OneLineRecord {
  readonly stars: Stars;
  readonly bestMoves: number;
  readonly completions: number;
  readonly [detail: string]: number;
}

export function isLevelRecord(value: unknown): value is OneLineRecord {
  if (typeof value !== 'object' || value === null) return false;
  const { stars, bestMoves } = value as Partial<OneLineRecord>;
  return (stars === 1 || stars === 2 || stars === 3) && Number.isInteger(bestMoves) && bestMoves! > 0;
}
