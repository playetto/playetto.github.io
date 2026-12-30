/** One step in the browser's history. */
interface Step {
  readonly id: string;
  readonly address: string;
}

export interface Entry extends Step {
  /** The steps behind this one, oldest first. */
  readonly trail: readonly Step[];
}

export type Arrival = 'load' | 'push' | 'replace' | 'traverse';

/** How long to wait for the browser to go back before doing it by hand. */
const PATIENCE = 400;

/**
 * Addresses after the #, kept in step with the browser's history. Each entry remembers the steps
 * behind it, so going "up" to a screen that is already there goes back to it instead of piling up
 * a second copy, and the back button always does what it looks like it will do.
 */
export class Router {
  private entry: Entry;
  private count = 0;
  private expected: { readonly address: string; readonly timer: ReturnType<typeof setTimeout> } | null = null;
  /** Some frames do not allow changes to the history. Navigation then lives in memory only. */
  private detached = false;

  constructor(private readonly onArrive: (entry: Entry, how: Arrival) => void) {
    this.entry = this.stored() ?? { id: this.newId(), address: this.address(), trail: [] };
  }

  get current(): Entry {
    return this.entry;
  }

  start(): void {
    try {
      history.scrollRestoration = 'manual';
    } catch {
      // Only affects where a page is scrolled to.
    }
    this.write('replaceState');
    window.addEventListener('popstate', this.onBrowser);
    window.addEventListener('hashchange', this.onBrowser);
    this.onArrive(this.entry, 'load');
  }

  /** Goes to an address: back to it if it lies behind, otherwise forward to a new entry. */
  go(address: string, { replace = false } = {}): void {
    if (this.expected) return;
    const { trail } = this.entry;
    const behind = trail.map((step) => step.address).lastIndexOf(address);
    if (address === this.entry.address) return;

    if (behind >= 0) {
      if (this.detached) {
        this.entry = { ...trail[behind]!, trail: trail.slice(0, behind) };
        this.onArrive(this.entry, 'traverse');
        return;
      }
      this.expected = { address, timer: setTimeout(() => this.settle(address), PATIENCE) };
      history.go(behind - trail.length);
      return;
    }

    const step: Step = { id: this.newId(), address };
    this.entry = { ...step, trail: replace ? trail : [...trail, { id: this.entry.id, address: this.entry.address }] };
    this.write(replace ? 'replaceState' : 'pushState');
    this.onArrive(this.entry, replace ? 'replace' : 'push');
  }

  /** The nearest step behind this one that passes the test. */
  behind(test: (address: string) => boolean): string | null {
    return [...this.entry.trail].reverse().find((step) => test(step.address))?.address ?? null;
  }

  private readonly onBrowser = (): void => {
    if (this.detached) return;
    const address = this.address();
    const stored = this.stored();
    if (stored?.id === this.entry.id && address === this.entry.address) return;

    // An address typed by hand, or a plain link: a new entry the browser has already made.
    const entry = stored?.address === address ? stored : null;
    if (entry) this.entry = entry;
    else {
      const { id, address: from, trail } = this.entry;
      this.entry = { id: this.newId(), address, trail: [...trail, { id, address: from }] };
      this.write('replaceState');
    }
    const { expected } = this;
    if (expected && expected.address !== address) {
      this.settle(expected.address);
      return;
    }
    this.clearExpected();
    this.onArrive(this.entry, entry ? 'traverse' : 'push');
  };

  /** The browser did not go where it was asked to. Put the right address in place. */
  private settle(address: string): void {
    this.clearExpected();
    if (this.entry.address === address) return;
    this.entry = { id: this.newId(), address, trail: this.entry.trail.filter((step) => step.address !== address) };
    this.write('replaceState');
    this.onArrive(this.entry, 'replace');
  }

  private clearExpected(): void {
    if (this.expected) clearTimeout(this.expected.timer);
    this.expected = null;
  }

  private write(method: 'pushState' | 'replaceState'): void {
    if (this.detached) return;
    const { address } = this.entry;
    const url = address ? `#${address}` : location.pathname + location.search;
    try {
      history[method]({ entry: this.entry }, '', url);
    } catch {
      this.detached = true;
    }
  }

  private stored(): Entry | null {
    try {
      const entry = (history.state as { entry?: Partial<Entry> } | null)?.entry;
      return entry && typeof entry.id === 'string' && Array.isArray(entry.trail) ? (entry as Entry) : null;
    } catch {
      return null;
    }
  }

  private address(): string {
    return location.hash.slice(1);
  }

  private newId(): string {
    return `${Date.now().toString(36)}-${this.count++}`;
  }
}
