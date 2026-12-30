import { SCORING, type Stars } from '../config/scoring';

interface ScoringRules {
  readonly tiers: readonly { readonly stars: Stars; readonly maxOverPar: number }[];
  readonly completed: Stars;
}

export function starsFor(moves: number, par: number, rules: ScoringRules = SCORING): Stars {
  return rules.tiers.find((tier) => moves <= par + tier.maxOverPar)?.stars ?? rules.completed;
}
