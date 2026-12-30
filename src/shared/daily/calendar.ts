/**
 * What "a day" means everywhere on the platform: the calendar day where the player is.
 * It begins at local midnight. A day is written as YYYY-MM-DD, and every count of days is done
 * on that text, never on hours, so daylight saving and time zones cannot lose or repeat one.
 */
export type DayKey = string;

const PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;

export function dayKey(date: Date): DayKey {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local midnight at the start of a day. */
export function dateOfDay(day: DayKey): Date {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year!, month! - 1, date!);
}

/** Days since a fixed point, so that consecutive days are consecutive numbers. */
export function dayNumber(day: DayKey): number {
  const [year, month, date] = day.split('-').map(Number);
  return Date.UTC(year!, month! - 1, date!) / MS_PER_DAY;
}

export function shiftDay(day: DayKey, by: number): DayKey {
  return new Date((dayNumber(day) + by) * MS_PER_DAY).toISOString().slice(0, 10);
}

export function isDayKey(text: string): boolean {
  return PATTERN.test(text) && shiftDay(text, 0) === text;
}

/** The moment the next day begins. */
export const nextMidnight = (now: Date): Date => new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

/**
 * A daily result is saved with the game's other records, under this id. One id per day
 * is what makes a second completion impossible to count twice.
 */
export const dailyRecordId = (day: DayKey): string => `daily-${day}`;

export function dayOfRecord(recordId: string): DayKey | null {
  const day = recordId.startsWith('daily-') ? recordId.slice(6) : '';
  return isDayKey(day) ? day : null;
}
