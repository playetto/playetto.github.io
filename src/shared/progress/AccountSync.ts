import type { AccountStore } from '../storage/AccountStore';
import { fingerprint } from './merge';

/** Something saved in the browser that also has a copy in the account. */
export interface Kept {
  readonly name: string;
  /** Takes in the account's copy without losing anything. False if it must be left alone. */
  absorb(copy: Record<string, unknown>): boolean;
  /** What should be in the account now. */
  snapshot(): Record<string, unknown>;
}

/**
 * connecting  not known yet whether there is an account to save in
 * account     everything is in the account
 * waiting     something still has to get there, and is tried again
 * browser     there is no account here, so the browser is the only place
 */
export type KeepingStatus = 'connecting' | 'account' | 'waiting' | 'browser';

const PAUSES = [1_000, 3_000, 10_000, 30_000];

/**
 * Keeps a copy of every save in the player's account. The account is always read first and joined with
 * what is here, so an empty browser can never erase it. One document is written at a time.
 */
export class AccountSync {
  status: KeepingStatus = 'browser';
  private store: AccountStore | null = null;
  private readonly working = new Map<string, Promise<void>>();
  /** Changed since its last trip to the account began. */
  private readonly changed = new Set<string>();
  private readonly failing = new Set<string>();
  private readonly closed = new Set<string>();

  constructor(private readonly documents: readonly Kept[], private readonly onChange: () => void, private readonly pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))) {}

  /** Settles once the account's copies are here, or it is clear that there are none to be had for now. */
  async connect(opening: Promise<AccountStore | null>): Promise<void> {
    this.setStatus('connecting');
    this.store = await opening;
    if (!this.store) {
      this.setStatus('browser');
      return;
    }
    const first = this.documents.map((document) => {
      this.changed.add(document.name);
      return this.start(document);
    });
    await Promise.all(first);
  }

  /** Call after every change to a document. */
  noteChange(name: string): void {
    this.changed.add(name);
    const document = this.documents.find((one) => one.name === name);
    if (this.store && document && !this.working.has(name)) void this.start(document);
  }

  /** Runs until the document is up to date. The promise settles after the first attempt. */
  private start(document: Kept): Promise<void> {
    return new Promise((settled) => {
      const work = this.run(document, settled).finally(() => {
        this.working.delete(document.name);
        this.report();
      });
      this.working.set(document.name, work);
    });
  }

  private async run(document: Kept, settled: () => void): Promise<void> {
    const { name } = document;
    for (let failures = 0; this.changed.has(name) && !this.closed.has(name); ) {
      this.changed.delete(name);
      try {
        await this.exchange(document);
        failures = 0;
        this.failing.delete(name);
        settled();
      } catch {
        this.changed.add(name);
        this.failing.add(name);
        this.report();
        settled();
        await this.pause(PAUSES[Math.min(failures++, PAUSES.length - 1)]!);
      }
    }
    settled();
  }

  private async exchange(document: Kept): Promise<void> {
    const store = this.store!;
    const copy = await store.read(document.name);
    if (copy) {
      const before = fingerprint(document.snapshot());
      if (!document.absorb(copy)) {
        this.closed.add(document.name);
        return;
      }
      if (fingerprint(document.snapshot()) !== before) this.onChange();
    }
    const now = document.snapshot();
    if (!copy || fingerprint(copy) !== fingerprint(now)) await store.write(document.name, now);
  }

  private report(): void {
    if (this.failing.size > 0) this.setStatus('waiting');
    else if (this.working.size === 0) this.setStatus(this.closed.size > 0 ? 'browser' : 'account');
  }

  private setStatus(status: KeepingStatus): void {
    if (status === this.status) return;
    this.status = status;
    this.onChange();
  }
}
