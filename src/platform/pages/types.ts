import type { ReleasedGame } from '../../games/types';
import type { DailyService } from '../../shared/daily/DailyService';
import type { ProgressService } from '../../shared/progress/ProgressService';
import type { Raw } from '../components/html';

/** What a page may read. */
export interface PageData {
  readonly progress: ProgressService;
  readonly daily: DailyService<ReleasedGame>;
  /** Openings and wins are being counted here. */
  readonly counting: boolean;
}

export interface Page {
  readonly content: (data: PageData) => Raw;
  /** Brings the page to life once it is on screen. Returns how to stop it. */
  readonly bind?: (root: HTMLElement, data: PageData) => (() => void) | void;
}
