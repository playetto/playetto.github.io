import type { Localized } from '../../../shared/i18n/types';

/** Which ball: Terracotta, saGe, Butter, Sand, Mist blue, dusty Rose. */
export type Colour = 'T' | 'G' | 'B' | 'S' | 'M' | 'R';

export interface LevelDefinition {
  /** What saved progress is filed under. Permanent: levels may move, but an id is never reused. */
  readonly id: string;
  /** One text for each tube, from the bottom ball up. An empty text is an empty tube. */
  readonly tubes: readonly string[];
  /** Length of the shortest solution, as proved by the solver. */
  readonly shortest: number;
  /** Most moves that earn three stars. */
  readonly par: number;
  /** Moves over par that still earn two. Left out, it is the usual allowance in config/scoring.ts. */
  readonly twoStarsWithin?: number;
  readonly tip?: Localized;
}

export interface Chapter {
  readonly name: Localized;
  readonly levels: readonly LevelDefinition[];
}
