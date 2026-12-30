import { dayNumber, type DayKey } from './calendar';

export interface Streak {
  /** Days in a row up to today. It holds through today until midnight, even before today's puzzle is solved. */
  readonly current: number;
  readonly longest: number;
  /** Stamps: one for each day solved. */
  readonly total: number;
}

export function streakOf(solved: Iterable<DayKey>, today: DayKey): Streak {
  const days = [...new Set([...solved].map(dayNumber))].sort((a, b) => a - b);
  const known = new Set(days);

  let current = 0;
  const now = dayNumber(today);
  for (let day = known.has(now) ? now : now - 1; known.has(day); day--) current++;

  let longest = 0;
  let run = 0;
  days.forEach((day, i) => {
    run = i > 0 && days[i - 1] === day - 1 ? run + 1 : 1;
    longest = Math.max(longest, run);
  });
  return { current, longest, total: days.length };
}
