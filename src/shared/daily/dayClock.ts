import { dayKey, nextMidnight, type DayKey } from './calendar';

/**
 * Notices when the day changes while the page is open: at midnight, and again whenever the page
 * comes back into view, since phones stop timers in the background.
 */
class DayClock {
  private day = dayKey(new Date());
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<(day: DayKey) => void>();

  get today(): DayKey {
    return dayKey(new Date());
  }

  onChange(listener: (day: DayKey) => void): () => void {
    if (this.listeners.size === 0) this.start();
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) this.stop();
    };
  }

  private start(): void {
    this.day = this.today;
    this.schedule();
    document.addEventListener('visibilitychange', this.check);
    window.addEventListener('pageshow', this.check);
    window.addEventListener('focus', this.check);
  }

  private stop(): void {
    if (this.timer) clearTimeout(this.timer);
    document.removeEventListener('visibilitychange', this.check);
    window.removeEventListener('pageshow', this.check);
    window.removeEventListener('focus', this.check);
  }

  private schedule(): void {
    if (this.timer) clearTimeout(this.timer);
    const now = new Date();
    // A moment past midnight, because timers may fire slightly early.
    this.timer = setTimeout(this.check, nextMidnight(now).getTime() - now.getTime() + 200);
  }

  private readonly check = (): void => {
    this.schedule();
    const day = this.today;
    if (day === this.day) return;
    this.day = day;
    for (const listener of [...this.listeners]) listener(day);
  };
}

export const dayClock = new DayClock();
