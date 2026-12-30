/**
 * One cleared level. Every game has stars; anything else, such as fewest moves,
 * is the game's own business and is stored as it is.
 */
export interface LevelRecord {
  readonly stars: number;
  readonly [detail: string]: number;
}

export type SettingValue = string | number | boolean;

/** Everything one game has saved. Counts are never stored: they are worked out from the records. */
export interface GameSave {
  readonly game: string;
  /** ISO time, or null when it is not known. */
  readonly lastPlayed: string | null;
  readonly records: Readonly<Record<string, LevelRecord>>;
  readonly settings: Readonly<Record<string, SettingValue>>;
}

/** What the progress service needs to know about a game. */
export interface ProgressSource {
  readonly id: string;
  readonly levelIds: readonly string[];
  readonly starsPerLevel: number;
  /** Is this a record the game could have written? Anything else is treated as damage. */
  readonly isRecord: (value: unknown) => boolean;
  /** Where the game kept its save before the platform existed. */
  readonly legacy?: LegacySave;
}

export interface LegacySave {
  readonly key: string;
  /** Turns the old save into the new form, or returns null when it cannot be read. */
  readonly convert: (value: unknown) => ConvertedSave | null;
}

export interface ConvertedSave {
  readonly records: Readonly<Record<string, LevelRecord>>;
  readonly settings: Readonly<Record<string, SettingValue>>;
  readonly language?: string;
  /** Entries that could not be read. */
  readonly skipped: number;
}

export interface ProgressSummary {
  readonly completed: number;
  readonly total: number;
  readonly stars: number;
  readonly maxStars: number;
  readonly lastPlayed: Date | null;
  /** True once anything at all has been cleared, daily puzzles included. */
  readonly started: boolean;
}

/**
 * migration-incomplete  an old save was found but could not be brought over in full; it is untouched
 * damaged               a save could not be read in full; the original was copied aside
 * newer                 a save comes from a later version of the app; it is untouched
 * blocked               the browser does not allow saving
 */
export interface StorageIssue {
  readonly kind: 'migration-incomplete' | 'damaged' | 'newer' | 'blocked';
  /** Game id, or null for the platform itself. */
  readonly game: string | null;
}
