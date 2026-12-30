import { LevelProgress } from '../../../shared/game/LevelProgress';

export type { Outcome } from '../../../shared/game/LevelProgress';

/** SORTETTO's view of its own saved progress. */
export class ProgressStore extends LevelProgress {
  /** Marks on the balls, for telling the colours apart by shape. */
  get marks(): boolean {
    return this.saved.setting('marks', false);
  }

  set marks(on: boolean) {
    this.saved.saveSetting('marks', on);
  }
}
