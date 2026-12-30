import { detectLanguage } from '../i18n';
import { isLanguage, type Language } from '../i18n/types';
import type { KeyValueStore } from '../storage/safeStorage';
import type { AccountStore } from '../storage/AccountStore';
import { VersionedDocument, type DocumentFormat } from '../storage/VersionedDocument';
import { AccountSync, type KeepingStatus, type Kept } from './AccountSync';
import { GameProgress } from './GameProgress';
import type { ProgressSource, ProgressSummary, StorageIssue } from './types';

/** What a backup calls itself. Any word is taken when it comes back: the version and the records tell whether it is one. */
const BACKUP = 'playetto';

interface Preferences {
  /** Null until the player chooses. */
  readonly language: Language | null;
}

const PREFERENCES: DocumentFormat<Preferences> = {
  schema: 1,
  empty: () => ({ language: null }),
  parse: ({ language }) => ({ value: { language: isLanguage(language) ? language : null }, complete: true }),
};

/** Totals over the released games only. Announced games have no levels yet and count for nothing here. */
export interface Overview {
  readonly releasedGames: number;
  readonly completedLevels: number;
  /** Levels in all released games. */
  readonly playableLevels: number;
  /** Completed out of playable, as a whole percentage. 100 only when nothing is left. */
  readonly completionRate: number;
  readonly stars: number;
  readonly maxStars: number;
}

export interface RecentGame {
  readonly id: string;
  /** Null for a game last played before the platform kept track. */
  readonly lastPlayed: Date | null;
}

/**
 * The one place that knows what is saved. Each game has a document of its own:
 *
 *   puzzles:game:one-line     records, settings and last played time of TRACETTO
 *   puzzles:preferences       what belongs to the platform
 *
 * The prefix is deliberately not the platform's name: it can never change, whatever the platform is called.
 *
 * The browser may forget these at any time, and in some apps it always does. Where the player has an
 * account to save in, `connect` keeps a copy there under the same names.
 */
export class ProgressService {
  static readonly PREFIX = 'puzzles';
  private readonly games = new Map<string, GameProgress>();
  private readonly preferences: VersionedDocument<Preferences>;
  private readonly sync: AccountSync;
  private readonly listeners = new Set<() => void>();
  private languageChosen = false;
  /** Settles when the account's copies are here, or when there is nothing to wait for. */
  ready: Promise<void> = Promise.resolve();

  constructor(storage: KeyValueStore | null, private readonly sources: readonly ProgressSource[]) {
    this.preferences = new VersionedDocument(storage, `${ProgressService.PREFIX}:preferences`, PREFERENCES);
    for (const source of sources) {
      const progress = new GameProgress(storage, `${ProgressService.PREFIX}:game:${source.id}`, source, (name) => this.sync.noteChange(name));
      this.games.set(source.id, progress);
      const language = progress.migrated?.language;
      if (this.preferences.current.language === null && isLanguage(language)) this.preferences.update(() => ({ language }));
    }
    this.sync = new AccountSync([...this.games.values(), this.keptPreferences()], () => this.listeners.forEach((listener) => listener()));
  }

  /** Starts keeping a copy of everything in the player's account, if there is one. */
  connect(opening: Promise<AccountStore | null>): void {
    this.ready = this.sync.connect(opening);
  }

  /** Where saves are being kept. */
  get keeping(): KeepingStatus {
    return this.sync.status;
  }

  /** Calls back when something saved elsewhere has arrived, or when `keeping` changes. Returns how to stop it. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Everything that is saved, as text for the player to keep. */
  backup(now = new Date()): string {
    const games = Object.fromEntries([...this.games].map(([id, progress]) => [id, progress.snapshot()]));
    return JSON.stringify({ backup: BACKUP, version: 1, made: now.toISOString(), games });
  }

  /**
   * Joins a backup with what is here: the best of both for every level, so it can never cost anything.
   * Returns how many levels it added or improved, or null if the text is not a backup.
   */
  restore(text: string): number | null {
    let games: unknown;
    try {
      const value = JSON.parse(text) as { backup?: unknown; version?: unknown; games?: unknown };
      if (typeof value.backup !== 'string' || value.version !== 1) return null;
      games = value.games;
    } catch {
      return null;
    }
    if (typeof games !== 'object' || games === null) return null;
    let gained = 0;
    for (const [id, progress] of this.games) {
      const copy = (games as Record<string, unknown>)[id];
      if (typeof copy !== 'object' || copy === null) continue;
      const before = new Map(progress.recordIds.map((level) => [level, JSON.stringify(progress.record(level))]));
      if (!progress.absorb(copy as Record<string, unknown>)) continue;
      gained += progress.recordIds.filter((level) => JSON.stringify(progress.record(level)) !== before.get(level)).length;
      this.sync.noteChange(id);
    }
    return gained;
  }

  for(gameId: string): GameProgress {
    const progress = this.games.get(gameId);
    if (!progress) throw new Error(`"${gameId}" is not a playable game`);
    return progress;
  }

  overview(): Overview {
    const all = this.sources.map(({ id }) => this.for(id).summary());
    const add = (value: (summary: ProgressSummary) => number): number => all.reduce((sum, summary) => sum + value(summary), 0);
    const completedLevels = add((s) => s.completed);
    const playableLevels = add((s) => s.total);
    return {
      releasedGames: this.sources.length,
      completedLevels,
      playableLevels,
      completionRate: playableLevels === 0 ? 0 : Math.floor((completedLevels / playableLevels) * 100),
      stars: add((s) => s.stars),
      maxStars: add((s) => s.maxStars),
    };
  }

  /** Every game that has been played, latest first. Games without a date come last. */
  recentGames(): RecentGame[] {
    return this.sources
      .map(({ id }) => ({ id, summary: this.for(id).summary() }))
      .filter(({ summary }) => summary.started || summary.lastPlayed)
      .map(({ id, summary }) => ({ id, lastPlayed: summary.lastPlayed }))
      .sort((a, b) => (b.lastPlayed?.getTime() ?? 0) - (a.lastPlayed?.getTime() ?? 0));
  }

  /** The player's language, or the device's until they choose. */
  language(preferred: readonly string[]): Language {
    return this.preferences.current.language ?? detectLanguage(preferred);
  }

  saveLanguage(language: Language): void {
    if (this.preferences.current.language === language) return;
    this.languageChosen = true;
    this.preferences.update((preferences) => ({ ...preferences, language }));
    this.sync.noteChange('preferences');
  }

  private keptPreferences(): Kept {
    const { preferences } = this;
    return {
      name: 'preferences',
      absorb: (copy) =>
        preferences.absorb(copy, (mine, other) => ({ language: this.languageChosen ? mine.language : (other.language ?? mine.language) })) === 'joined',
      snapshot: () => preferences.saved,
    };
  }

  get issues(): StorageIssue[] {
    return [...this.games.values()].flatMap((progress) => progress.issues);
  }
}
