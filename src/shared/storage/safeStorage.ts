export type KeyValueStore = Pick<Storage, 'getItem' | 'setItem'>;

/** The browser's storage, or null where it is blocked, as in some private windows and frames. */
export function browserStorage(kind: 'localStorage' | 'sessionStorage' = 'localStorage'): KeyValueStore | null {
  try {
    const storage = window[kind];
    storage.getItem('');
    return storage;
  } catch {
    return null;
  }
}
