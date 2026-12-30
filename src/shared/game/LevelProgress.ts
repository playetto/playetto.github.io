import type { GameProgress } from '../progress/GameProgress';

export type Stars = 1 | 2 | 3;

/** What is saved for a finished level. `bestMoves` counts whatever the game counts: moves or tilts. */
export interface LevelResult {
  readonly stars: Stars;
  readonly bestMoves: number;
  readonly completions: number;
  readonly [detail: string]: number;
}

export function isLevelResult(value: unknown): value is LevelResult {
  if (typeof value !== 'object' || value === null) return false;
  const { stars, bestMoves } = value as Partial<LevelResult>;
  return (stars === 1 || stars === 2 || stars === 3) && Number.isInteger(bestMoves) && bestMoves! > 0;
}

export interface Outcome {
  readonly record: LevelResult;
  /** Fewer moves than any earlier finish. */
  readonly newBest: boolean;
}

/** Progress through a list of levels, each of which opens the next. One game's own, out of reach of the others. */
export class LevelProgress {
  constructor(protected readonly saved: GameProgress, private readonly levelIds: readonly string[]) {}

  get sound(): boolean {
    return this.saved.setting('sound', true);
  }

  set sound(on: boolean) {
    this.saved.saveSetting('sound', on);
  }

  /** The level opened last, by position, or null. */
  get lastLevel(): number | null {
    const index = this.levelIds.indexOf(this.saved.setting('lastLevel', ''));
    return index < 0 ? null : index;
  }

  /** Notes that a level was opened. */
  opened(index: number): void {
    this.saved.saveSetting('lastLevel', this.levelIds[index]!);
    this.saved.touch();
  }

  get(index: number): LevelResult | null {
    return this.saved.record(this.levelIds[index] ?? '') as LevelResult | null;
  }

  /** Stores a finish. Stars and moves each keep their best value. */
  record(index: number, moves: number, stars: Stars): Outcome {
    let before: LevelResult | null = null;
    this.saved.saveRecord(this.levelIds[index]!, (newest) => {
      before = newest as LevelResult | null;
      return {
        stars: before ? (Math.max(before.stars, stars) as Stars) : stars,
        bestMoves: before ? Math.min(before.bestMoves, moves) : moves,
        completions: (before?.completions ?? 0) + 1,
      };
    });
    const earlier = before as LevelResult | null;
    return { record: this.get(index)!, newBest: earlier !== null && moves < earlier.bestMoves };
  }

  /** A level is open once the one before it has been finished. */
  isUnlocked(index: number): boolean {
    if (index < 0 || index >= this.levelIds.length) return false;
    return index === 0 || this.get(index - 1) !== null || this.get(index) !== null;
  }

  /** The first level not finished yet, or null when all are. */
  get next(): number | null {
    const index = this.levelIds.findIndex((_, i) => this.get(i) === null);
    return index < 0 ? null : index;
  }

  /** What has been done in a run of levels: a chapter, or the whole game. */
  tally(from = 0, count = this.levelIds.length): { readonly done: number; readonly stars: number } {
    const records = Array.from({ length: count }, (_, i) => this.get(from + i));
    return { done: records.filter(Boolean).length, stars: records.reduce((sum, record) => sum + (record?.stars ?? 0), 0) };
  }
}
