import type { ProgressService } from '../progress/ProgressService';
import type { LevelRecord } from '../progress/types';
import { dailyRecordId, dayNumber, dayOfRecord, type DayKey } from './calendar';
import { streakOf, type Streak } from './streak';

export interface DailySource {
  readonly id: string;
  readonly daily?: { readonly since: DayKey };
}

/**
 * The daily challenge across the platform.
 *
 * Which puzzle: the date alone decides. It picks the game from those that offer a daily puzzle,
 * and the game builds its puzzle from the same date. `since` says when a game joined, so adding
 * a game never changes the challenge of a day that has already been.
 *
 * What is earned: one stamp for each day solved. A stamp is not stored as a count. It is the
 * existence of that day's record, so solving a day again can improve the record but never add a stamp.
 */
export class DailyService<Game extends DailySource> {
  constructor(private readonly games: readonly Game[], private readonly progress: ProgressService) {}

  /** The game that provides the challenge of a day. Null when no game offers one. */
  gameFor(day: DayKey): Game | null {
    const withDaily = this.games.filter((game) => game.daily);
    const joined = withDaily.filter((game) => dayNumber(game.daily!.since) <= dayNumber(day));
    const choice = joined.length > 0 ? joined : withDaily.slice(0, 1);
    return choice[dayNumber(day) % choice.length] ?? null;
  }

  /** The player's result for a day, or null when that day has not been solved. */
  result(day: DayKey): LevelRecord | null {
    const game = this.gameFor(day);
    return game ? this.progress.for(game.id).record(dailyRecordId(day)) : null;
  }

  /** Every day solved, oldest first. */
  history(): DayKey[] {
    const days = this.games.flatMap((game) =>
      this.progress
        .for(game.id)
        .recordIds.map(dayOfRecord)
        .filter((day): day is DayKey => day !== null && this.gameFor(day)?.id === game.id),
    );
    return [...new Set(days)].sort();
  }

  streak(today: DayKey): Streak {
    return streakOf(this.history(), today);
  }
}
