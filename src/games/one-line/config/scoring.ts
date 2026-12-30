export type Stars = 1 | 2 | 3;

/**
 * Star thresholds, in moves over par. Checked from top to bottom; the first match wins.
 * Finishing a level always earns `completed` stars.
 */
export const SCORING = {
  tiers: [
    { stars: 3, maxOverPar: 0 },
    { stars: 2, maxOverPar: 2 },
  ],
  completed: 1,
} as const satisfies { tiers: readonly { stars: Stars; maxOverPar: number }[]; completed: Stars };
