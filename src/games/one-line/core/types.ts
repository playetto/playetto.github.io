import type { Localized } from '../../../shared/i18n/types';

/** A position on the board. Row 0 is the top row, column 0 the left column. */
export interface Cell {
  readonly row: number;
  readonly col: number;
}

/**
 * A level as written by a designer. The map is plain text, one string per row:
 *
 *   S start   E end   o target   # obstacle   . empty
 *
 * Spaces are ignored, so rows can be spaced out to look like the board.
 */
export interface LevelDefinition {
  /** Stable key used for saved progress. Never reuse or rename one that has shipped. */
  readonly id: string;
  readonly map: readonly string[];
  /** Fewest moves that solve the level. Checked against the solver by the tests. */
  readonly par: number;
  /** One short line shown under the board, in each language. */
  readonly tip?: Localized;
}

/** Why a single step is not allowed. */
export type MoveError =
  | 'out-of-bounds'
  | 'diagonal'
  | 'not-adjacent'
  | 'obstacle'
  | 'revisited'
  | 'end-locked'
  | 'already-complete';

/** Why a whole path does not solve the level. */
export type PathErrorCode =
  | Exclude<MoveError, 'end-locked' | 'already-complete'>
  | 'empty'
  | 'wrong-start'
  | 'passed-end'
  | 'missing-targets'
  | 'wrong-end';

export interface PathError {
  readonly code: PathErrorCode;
  /** Index in the path where the problem occurs, when there is one. */
  readonly index?: number;
}
