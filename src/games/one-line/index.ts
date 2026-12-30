import { gameText } from '../../shared/i18n';
import type { ConvertedSave, LevelRecord } from '../../shared/progress/types';
import type { ReleasedGame } from '../types';
import cover from './cover.svg';
import { FONT_FAMILY } from './config/type';
import { LEVEL_IDS } from './data/ids';
import { LEVELS } from './data/levels';
import { isLevelRecord, LEGACY_KEY } from './storage/records';

/** Reads a save made by TRACETTO before it joined the platform (version 1, one key for everything). */
function convertLegacySave(value: unknown): ConvertedSave | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null;
  const { levels, sound, music, language } = value as Record<string, unknown>;
  if (typeof levels !== 'object' || levels === null || Array.isArray(levels)) return null;
  const entries = Object.entries(levels);
  const good = entries.filter(([, record]) => isLevelRecord(record)) as [string, LevelRecord][];
  return {
    records: Object.fromEntries(good),
    settings: { sound: sound !== false, music: music !== false },
    ...(typeof language === 'string' ? { language } : {}),
    skipped: entries.length - good.length,
  };
}

const oneLine: ReleasedGame = {
  id: 'one-line',
  title: 'TRACETTO',
  category: gameText('one-line', 'category'),
  description: gameText('one-line', 'description'),
  titleFont: FONT_FAMILY,
  cover,
  status: 'released',
  levelIds: LEVEL_IDS,
  starsPerLevel: 3,
  isRecord: isLevelRecord,
  legacy: { key: LEGACY_KEY, convert: convertLegacySave },
  daily: {
    screen: 'daily',
    since: '2026-12-24',
    picture: async (day) => (await import('./dailyPicture')).dailyPicture(day),
  },
  bests: {
    note: gameText('one-line', 'bests'),
    list: (record) =>
      LEVELS.map((level, i) => {
        const best = record(level.id);
        return { label: String(i + 1), value: best?.bestMoves ?? null, stars: best?.stars ?? 0, perfect: best !== null && best.bestMoves! <= level.par };
      }),
  },
  load: () => import('./game'),
};

export default oneLine;
