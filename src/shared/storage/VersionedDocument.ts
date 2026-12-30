import type { KeyValueStore } from './safeStorage';

export interface DocumentFormat<T> {
  /** Version written by this build. */
  readonly schema: number;
  readonly empty: () => T;
  /** Reads a document of the current schema. `complete` is false when some of it had to be left out. */
  readonly parse: (value: Record<string, unknown>) => { readonly value: T; readonly complete: boolean } | null;
  /** How to bring schema N up to N + 1, filed under N. */
  readonly upgrades?: Readonly<Record<number, (old: Record<string, unknown>) => Record<string, unknown>>>;
}

/**
 * missing  nothing saved yet
 * ok       read in full
 * damaged  unreadable, or partly so; the original text was copied aside
 * newer    written by a later version of the app; it is left alone and never overwritten
 * blocked  the browser does not allow storage
 */
export type DocumentStatus = 'missing' | 'ok' | 'damaged' | 'newer' | 'blocked';

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/**
 * One saved document under one storage key. Nothing is ever overwritten unless it was first
 * read successfully or copied aside, and data that cannot be stored stays available in memory.
 */
export class VersionedDocument<T extends object> {
  readonly status: DocumentStatus;
  private value: T;
  /** True while memory holds something that storage does not. */
  private unsaved = false;

  constructor(private readonly storage: KeyValueStore | null, readonly key: string, private readonly format: DocumentFormat<T>) {
    const loaded = this.load();
    this.status = loaded.status;
    this.value = loaded.value;
  }

  get current(): T {
    return this.value;
  }

  /** Applies a change and saves it. Returns whether it reached storage. */
  update(change: (value: T) => T): boolean {
    // Another tab may have saved since. Build on the newest copy, so neither tab undoes the other.
    if (!this.unsaved && this.status !== 'newer') {
      const stored = this.read();
      if (stored) this.value = stored.value;
    }
    this.value = change(this.value);
    this.unsaved = !this.write();
    return !this.unsaved;
  }

  /**
   * Joins another copy of this document, such as a backup, with the one here. `newer` and `unreadable`
   * change nothing. The text that was stored before the first change of this kind is kept beside it.
   */
  absorb(other: Record<string, unknown>, join: (mine: T, other: T) => T): 'joined' | 'newer' | 'unreadable' {
    const result = this.decode(JSON.stringify(other));
    if (result === 'newer') return 'newer';
    // Joining only the readable part would drop the rest from wherever the copy came from.
    if (!result?.complete) return 'unreadable';
    try {
      const raw = this.storage?.getItem(this.key) ?? null;
      const key = `${this.key}:before-join`;
      if (raw !== null && this.storage!.getItem(key) === null) this.storage!.setItem(key, raw);
    } catch {
      // Joining only ever adds, so it goes on without the copy.
    }
    this.update((mine) => join(mine, result.value));
    return 'joined';
  }

  /** The document as it is saved. */
  get saved(): Record<string, unknown> {
    return { schema: this.format.schema, ...this.value };
  }

  private load(): { status: DocumentStatus; value: T } {
    const { storage, format } = this;
    if (!storage) return { status: 'blocked', value: format.empty() };
    let raw: string | null;
    try {
      raw = storage.getItem(this.key);
    } catch {
      return { status: 'blocked', value: format.empty() };
    }
    if (raw === null) return { status: 'missing', value: format.empty() };

    const result = this.decode(raw);
    if (result === 'newer') return { status: 'newer', value: format.empty() };
    if (result?.complete) return { status: 'ok', value: result.value };
    this.setAside(raw);
    return { status: 'damaged', value: result?.value ?? format.empty() };
  }

  private read(): { value: T } | null {
    try {
      const raw = this.storage?.getItem(this.key);
      const result = raw ? this.decode(raw) : null;
      return result && result !== 'newer' ? result : null;
    } catch {
      return null;
    }
  }

  private decode(raw: string): { value: T; complete: boolean } | 'newer' | null {
    const { schema, upgrades = {}, parse } = this.format;
    try {
      let value: unknown = JSON.parse(raw);
      if (!isObject(value) || !Number.isInteger(value.schema)) return null;
      if ((value.schema as number) > schema) return 'newer';
      for (let from = value.schema as number; from < schema; from++) {
        const upgrade = upgrades[from];
        if (!upgrade) return null;
        value = { ...upgrade(value as Record<string, unknown>), schema: from + 1 };
      }
      return parse(value as Record<string, unknown>);
    } catch {
      return null;
    }
  }

  /** Keeps the first unreadable copy. Later ones could only be poorer. */
  private setAside(raw: string): void {
    try {
      const key = `${this.key}:damaged`;
      if (this.storage!.getItem(key) === null) this.storage!.setItem(key, raw);
    } catch {
      // No room for a copy. The original stays in place until the next save.
    }
  }

  private write(): boolean {
    if (!this.storage || this.status === 'newer') return false;
    try {
      const text = JSON.stringify(this.saved);
      this.storage.setItem(this.key, text);
      return this.storage.getItem(this.key) === text;
    } catch {
      return false;
    }
  }
}
