import { gameText } from '../../shared/i18n';
import type { ReleasedGame } from '../types';
import cover from './cover.svg';
import { LEVELS, LEVEL_IDS } from './data/levels';
import { isLevelRecord } from './storage/records';

const sortIt: ReleasedGame = {
  id: 'sort-it',
  title: 'SORTETTO',
  category: gameText('sort-it', 'category'),
  description: gameText('sort-it', 'description'),
  cover,
  status: 'released',
  levelIds: LEVEL_IDS,
  starsPerLevel: 3,
  isRecord: isLevelRecord,
  bests: {
    note: gameText('sort-it', 'bests'),
    list: (record) =>
      LEVELS.map((level, i) => {
        const best = record(level.id);
        return { label: String(i + 1), value: best?.bestMoves ?? null, stars: best?.stars ?? 0, perfect: best !== null && best.bestMoves! <= level.shortest };
      }),
  },
  load: () => import('./game'),
};

export default sortIt;
