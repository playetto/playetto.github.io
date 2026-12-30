import { isLevelResult } from '../../shared/game/LevelProgress';
import { gameText } from '../../shared/i18n';
import type { ReleasedGame } from '../types';
import cover from './cover.svg';
import { LEVEL_IDS, LEVELS, minimumOf } from './data/levels';

const unblock: ReleasedGame = {
  id: 'unblock',
  title: 'NUDGETTO',
  category: gameText('unblock', 'category'),
  description: gameText('unblock', 'description'),
  cover,
  status: 'released',
  levelIds: LEVEL_IDS,
  starsPerLevel: 3,
  isRecord: isLevelResult,
  bests: {
    note: gameText('unblock', 'bests'),
    list: (record) =>
      LEVELS.map((level, i) => {
        const best = record(level.id);
        return { label: String(i + 1), value: best?.bestMoves ?? null, stars: best?.stars ?? 0, perfect: best !== null && best.bestMoves! <= minimumOf(level) };
      }),
  },
  load: () => import('./game'),
};

export default unblock;
