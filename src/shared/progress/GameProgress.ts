import type { KeyValueStore } from '../storage/safeStorage';
import { VersionedDocument, type DocumentFormat } from '../storage/VersionedDocument';
import type { Kept } from './AccountSync';
import { mergeSaves } from './merge';
import type { ConvertedSave, GameSave, LevelRecord, ProgressSource, ProgressSummary, SettingValue, StorageIssue } from './types';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isSetting = (value: unknown): value is SettingValue => ['string', 'number', 'boolean'].includes(typeof value);

function formatFor(source: ProgressSource): DocumentFormat<GameSave> {
  return {
    schema: 1,
    empty: () => ({ game: source.id, lastPlayed: null, records: {}, settings: {} }),
    parse: (value) => {
      // A document that belongs to another game is never read as this one's.
      if (value.game !== source.id || !isObject(value.records)) return null;
      const records = Object.entries(value.records);
      const good = records.filter(([, record]) => source.isRecord(record)) as [string, LevelRecord][];
      const settings = isObject(value.settings) ? Object.entries(value.settings) : [];
      const time = typeof value.lastPlayed === 'string' && !Number.isNaN(Date.parse(value.lastPlayed)) ? value.lastPlayed : null;
      return {
        complete: good.length === records.length,
        value: {
          game: source.id,
          lastPlayed: time,
          records: Object.fromEntries(good),
          settings: Object.fromEntries(settings.filter((entry): entry is [string, SettingValue] => isSetting(entry[1]))),
        },
      };
    },
  };
}

/**
 * The saved state of a single game, in a storage key of its own.
 * A game is handed only this object, so it has no way to reach another game's data.
 */
export class GameProgress implements Kept {
  readonly issues: StorageIssue[] = [];
  /** What an old save brought with it, when one was moved over just now. */
  readonly migrated: ConvertedSave | null = null;
  private readonly document: VersionedDocument<GameSave>;
  /** Called with the level's id each time a result is saved, which is once for every win. */
  onResult: (levelId: string) => void = () => undefined;
  /** Settings the player has chosen since the page was opened. */
  private readonly chosen = new Set<string>();

  constructor(private readonly storage: KeyValueStore | null, key: string, private readonly source: ProgressSource, private readonly onChange: (name: string) => void = () => undefined) {
    this.document = new VersionedDocument(storage, key, formatFor(source));
    const { status } = this.document;
    if (status === 'blocked' || status === 'newer' || status === 'damaged') this.issues.push({ kind: status, game: source.id });
    if (status === 'missing' || (status === 'damaged' && Object.keys(this.document.current.records).length === 0)) {
      this.migrated = this.migrate();
    }
  }

  get name(): string {
    return this.source.id;
  }

  /** Takes in another copy of this save: the best of both for every level. False if it cannot be read here. */
  absorb(copy: Record<string, unknown>): boolean {
    const result = this.document.absorb(copy, (mine, other) => mergeSaves(mine, other, this.chosen));
    if (result === 'joined') return true;
    this.report(result === 'newer' ? 'newer' : 'damaged');
    return false;
  }

  snapshot(): Record<string, unknown> {
    return this.document.saved;
  }

  get lastPlayed(): Date | null {
    const { lastPlayed } = this.document.current;
    return lastPlayed ? new Date(lastPlayed) : null;
  }

  get recordIds(): string[] {
    return Object.keys(this.document.current.records);
  }

  record(levelId: string): LevelRecord | null {
    return this.document.current.records[levelId] ?? null;
  }

  /** Saves a level. `change` gets the newest saved record, which another tab may have just improved. */
  saveRecord(levelId: string, change: (before: LevelRecord | null) => LevelRecord): void {
    this.change((save) => ({
      ...save,
      lastPlayed: new Date().toISOString(),
      records: { ...save.records, [levelId]: change(save.records[levelId] ?? null) },
    }));
    this.onResult(levelId);
  }

  setting<T extends SettingValue>(name: string, fallback: T): T {
    const value = this.document.current.settings[name];
    return typeof value === typeof fallback ? (value as T) : fallback;
  }

  saveSetting(name: string, value: SettingValue): void {
    this.chosen.add(name);
    this.change((save) => ({ ...save, settings: { ...save.settings, [name]: value } }));
  }

  /** Notes that a puzzle of this game was opened now. */
  touch(now = new Date()): void {
    this.change((save) => ({ ...save, lastPlayed: now.toISOString() }));
  }

  private change(change: (save: GameSave) => GameSave): void {
    // A save that did not reach the browser's storage must not pass unnoticed.
    if (!this.document.update(change) && this.document.status !== 'newer') this.report('blocked');
    this.onChange(this.name);
  }

  private report(kind: StorageIssue['kind']): void {
    if (!this.issues.some((issue) => issue.kind === kind)) this.issues.push({ kind, game: this.source.id });
  }

  summary(): ProgressSummary {
    const { records } = this.document.current;
    const { levelIds, starsPerLevel } = this.source;
    const cleared = levelIds.filter((id) => records[id]);
    return {
      completed: cleared.length,
      total: levelIds.length,
      stars: cleared.reduce((sum, id) => sum + Math.min(starsPerLevel, records[id]!.stars), 0),
      maxStars: levelIds.length * starsPerLevel,
      lastPlayed: this.lastPlayed,
      started: Object.keys(records).length > 0,
    };
  }

  /**
   * Brings over a save from before the platform. The old save is only ever read: it stays
   * where it is, whole, whether this succeeds or not.
   */
  private migrate(): ConvertedSave | null {
    const { legacy, id } = this.source;
    if (!legacy || !this.storage) return null;
    let raw: string | null = null;
    try {
      raw = this.storage.getItem(legacy.key);
    } catch {
      return null;
    }
    if (raw === null) return null;

    let converted: ConvertedSave | null = null;
    try {
      converted = legacy.convert(JSON.parse(raw));
    } catch {
      converted = null;
    }
    if (!converted) {
      this.issues.push({ kind: 'migration-incomplete', game: id });
      return null;
    }
    const { records, settings } = converted;
    const stored = this.document.update((save) => ({ ...save, records, settings }));
    if (!stored || converted.skipped > 0) this.issues.push({ kind: 'migration-incomplete', game: id });
    return converted;
  }
}
