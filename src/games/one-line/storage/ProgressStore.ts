import type { Stars } from '../config/scoring';
import { dayOfRecord } from '../../../shared/daily/calendar';
import type { GameProgress } from '../../../shared/progress/GameProgress';
import type { OneLineRecord } from './records';

export type LevelRecord = OneLineRecord;

export interface RecordOutcome {
  readonly record: LevelRecord;
  readonly firstClear: boolean;
  /** Fewer moves than any earlier clear. */
  readonly newBest: boolean;
}

/** TRACETTO's view of its saved progress: what a result is worth and which levels are open. */
export class ProgressStore {
  constructor(private readonly saved: GameProgress) {}

  get sound(): boolean {
    return this.saved.setting('sound', true);
  }

  setSound(sound: boolean): void {
    this.saved.saveSetting('sound', sound);
  }

  get music(): boolean {
    return this.saved.setting('music', true);
  }

  setMusic(music: boolean): void {
    this.saved.saveSetting('music', music);
  }

  get(levelId: string): LevelRecord | null {
    return this.saved.record(levelId) as LevelRecord | null;
  }

  /** Stores a clear. Stars and moves each keep their best value. */
  record(levelId: string, moves: number, stars: Stars): RecordOutcome {
    let before: LevelRecord | null = null;
    this.saved.saveRecord(levelId, (newest) => {
      before = newest as LevelRecord | null;
      return {
        stars: before ? Math.max(before.stars, stars) : stars,
        bestMoves: before ? Math.min(before.bestMoves, moves) : moves,
        completions: (before?.completions ?? 0) + 1,
        ...this.solvedAt(levelId, before),
      };
    });
    const earlier = before as LevelRecord | null;
    return { record: this.get(levelId)!, firstClear: !earlier, newBest: earlier !== null && moves < earlier.bestMoves };
  }

  /** A daily result keeps the time of its first completion. Solving it again does not move it. */
  private solvedAt(levelId: string, before: LevelRecord | null): { solvedAt?: number } {
    if (before) return before.solvedAt ? { solvedAt: before.solvedAt } : {};
    return dayOfRecord(levelId) ? { solvedAt: Date.now() } : {};
  }

  /** Notes that a puzzle was opened. */
  played(): void {
    this.saved.touch();
  }

  /** A level is open once the one before it has been cleared. */
  isUnlocked(levelIds: readonly string[], index: number): boolean {
    if (index < 0 || index >= levelIds.length) return false;
    return index === 0 || this.get(levelIds[index - 1]!) !== null || this.get(levelIds[index]!) !== null;
  }

  /** The level to offer next: the first open one not yet cleared, or null when all are done. */
  nextIndex(levelIds: readonly string[]): number | null {
    const index = levelIds.findIndex((id) => this.get(id) === null);
    return index < 0 ? null : index;
  }

  totalStars(levelIds: readonly string[]): number {
    return levelIds.reduce((sum, id) => sum + (this.get(id)?.stars ?? 0), 0);
  }
}
