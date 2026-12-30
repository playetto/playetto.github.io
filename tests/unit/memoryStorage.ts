import type { KeyValueStore } from '../../src/shared/storage/safeStorage';

/** localStorage, without a browser. */
export class MemoryStorage implements KeyValueStore {
  readonly values = new Map<string, string>();
  /** Set to make every write fail, like a full disk. */
  full = false;

  constructor(entries: Readonly<Record<string, unknown>> = {}) {
    for (const [key, value] of Object.entries(entries)) this.values.set(key, typeof value === 'string' ? value : JSON.stringify(value));
  }

  getItem(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    if (this.full) throw new Error('QuotaExceededError');
    this.values.set(key, value);
  }

  json(key: string): any {
    return JSON.parse(this.values.get(key) ?? 'null');
  }
}

export const blockedStorage: KeyValueStore = {
  getItem: () => {
    throw new Error('denied');
  },
  setItem: () => {
    throw new Error('denied');
  },
};
