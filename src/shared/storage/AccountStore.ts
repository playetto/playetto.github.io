/** A place for saves outside this browser. Reading or writing rejects when it cannot be reached right now. */
export interface AccountStore {
  /** The saved document, or null when there is none for certain. */
  read(name: string): Promise<Record<string, unknown> | null>;
  write(name: string, value: Record<string, unknown>): Promise<void>;
}

interface Snapshot {
  readonly exists: boolean;
  data(): Record<string, unknown> | undefined;
  readonly metadata?: { readonly fromCache?: boolean };
}

/** The part of the Claude artifact runtime that is used here. */
interface ClaudeRuntime {
  use(name: 'db'): Promise<{ doc(path: string): { get(): Promise<Snapshot>; set(value: Record<string, unknown>): Promise<void> } } | null>;
  use(name: 'user'): Promise<{ id(): Promise<string | null> } | null>;
}

/**
 * The database of a Claude artifact, in the part that belongs to this player alone. Null anywhere else,
 * or when the app that shows the page does not offer it.
 */
export async function openAccountStore(runtime = (globalThis as { claude?: Partial<ClaudeRuntime> }).claude): Promise<AccountStore | null> {
  if (typeof runtime?.use !== 'function') return null;
  const { use } = runtime as ClaudeRuntime;
  try {
    const [db, user] = await Promise.all([use('db'), use('user')]);
    const player = db && (await user?.id());
    if (!db || !player) return null;
    const at = (name: string) => db.doc(`data/users/${player}/${name}`);
    return {
      read: async (name) => {
        const found = await at(name).get();
        // A copy from an earlier visit does not prove that nothing newer, or nothing at all, is there.
        if (found.metadata?.fromCache) throw new Error('not confirmed yet');
        return found.exists ? { ...found.data() } : null;
      },
      write: (name, value) => at(name).set(value),
    };
  } catch {
    return null;
  }
}
