import type { KeyValueStore } from '../../shared/storage/safeStorage';

const KEY = 'puzzles:drafts';
const LIMIT = 30;

/** Notes attached to history entries. They last as long as the tab, reloads included. */
export class Drafts {
  private notes: [string, unknown][];

  constructor(private readonly storage: KeyValueStore | null) {
    try {
      const saved: unknown = JSON.parse(storage?.getItem(KEY) ?? '[]');
      this.notes = Array.isArray(saved) ? (saved as unknown[]).filter((note): note is [string, unknown] => Array.isArray(note) && note.length === 2) : [];
    } catch {
      this.notes = [];
    }
  }

  get(entry: string): unknown {
    return this.notes.find(([id]) => id === entry)?.[1] ?? null;
  }

  set(entry: string, value: unknown): void {
    const others = this.notes.filter(([id]) => id !== entry);
    if (value === null && others.length === this.notes.length) return;
    this.notes = value === null ? others : [...others.slice(1 - LIMIT), [entry, value]];
    try {
      this.storage?.setItem(KEY, JSON.stringify(this.notes));
    } catch {
      // The note still works until the page is closed.
    }
  }
}
