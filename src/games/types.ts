import type { Localized } from '../shared/i18n/types';
import type { GameProgress } from '../shared/progress/GameProgress';
import type { DayKey } from '../shared/daily/calendar';
import type { LevelRecord, ProgressSource } from '../shared/progress/types';

/** What the platform shows about any game. */
interface GameInfo {
  /** Permanent. Used in addresses and in saved progress. Lowercase letters, digits and hyphens. */
  readonly id: string;
  /** A name, so it is the same in every language. */
  readonly title: string;
  /** The typeface the game writes its name in. The platform's is used if it has none. */
  readonly titleFont?: string;
  readonly category: Localized;
  readonly description: Localized;
  /** Address of a square picture. */
  readonly cover: string;
}

export interface PersonalBest {
  readonly label: string;
  /** Null when the level has not been cleared. */
  readonly value: number | null;
  readonly stars: number;
  /** It cannot be beaten. */
  readonly perfect: boolean;
}

/** Announced, but with nothing to launch: there is no `load`, so it cannot be opened by mistake. */
export interface ComingSoonGame extends GameInfo {
  readonly status: 'coming-soon';
}

export interface ReleasedGame extends GameInfo, ProgressSource {
  readonly status: 'released';
  /** Set when the game has a puzzle of the day. Its result is saved under `dailyRecordId(day)`. */
  readonly daily?: {
    readonly screen: string;
    /** First day the game takes part in the platform's challenge. Never change it once released. */
    readonly since: DayKey;
    /** The day's puzzle, unsolved, as SVG. The same day must always give the same puzzle. */
    readonly picture: (day: DayKey) => Promise<string>;
  };
  /** The player's best in every level, for the progress page. */
  readonly bests: {
    /** What the figures mean. */
    readonly note: Localized;
    readonly list: (record: (levelId: string) => LevelRecord | null) => readonly PersonalBest[];
  };
  /** Fetches the game's code. Called only when the game is opened. */
  readonly load: () => Promise<GameEntry>;
}

export type GameModule = ComingSoonGame | ReleasedGame;

/** What a game's code exports. */
export interface GameEntry {
  launch(host: GameHost): Promise<RunningGame>;
}

/** A launched game. The platform keeps at most one. */
export interface RunningGame {
  /** Shows a screen by name. '' is the game's own start screen; other names are the game's choice. */
  show(screen: string): void;
  /** Stops everything: loops, sound and listeners. */
  destroy(): void;
}

/** Everything a game may ask of the platform. */
export interface GameHost {
  /** An empty element that fills the window. */
  readonly container: HTMLElement;
  /** This game's saved data, and no other's. */
  readonly progress: GameProgress;
  /**
   * Opens another screen of this game and gives it an address, so the browser's back button works.
   * If the screen is already behind this one, goes back to it. `replace` leaves the current one out of the history.
   * The platform answers by calling `show`.
   */
  navigate(screen: string, options?: { readonly replace?: boolean }): void;
  /** Days in a row in the platform's daily challenge, up to and including today if it is solved. */
  streak(): number;
  /** Leaves the game for the platform. */
  exit(): void;
  /** A note attached to the current history entry, such as a half-finished puzzle. Survives a reload. */
  readonly draft: {
    get(): unknown;
    set(value: unknown): void;
  };
}
