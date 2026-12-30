import { isLevelResult } from '../../shared/game/LevelProgress';
import { gameText } from '../../shared/i18n';
import type { ReleasedGame } from '../types';
import cover from './cover.svg';
import { LEVELS, LEVEL_IDS, parOf } from './data/levels';

const tilt: ReleasedGame = {
  id: 'tilt',
  title: 'WOBBLETTO',
  category: gameText('tilt', 'category'),
  description: gameText('tilt', 'description'),
  cover,
  status: 'released',
  levelIds: LEVEL_IDS,
  starsPerLevel: 3,
  isRecord: isLevelResult,
  bests: {
    note: gameText('tilt', 'bests'),
    list: (record) =>
      LEVELS.map((level, i) => {
        const best = record(level.id);
        return { label: String(i + 1), value: best?.bestMoves ?? null, stars: best?.stars ?? 0, perfect: best !== null && best.bestMoves! <= parOf(level) };
      }),
  },
  load: () => import('./game'),
};

export default tilt;
