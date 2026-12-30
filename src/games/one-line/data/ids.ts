import { dailyRecordId } from '../../../shared/daily/calendar';
import { LEVELS } from './levels';

/** Kept apart from the game code, so the platform can count progress without loading the game. */
export const LEVEL_IDS: readonly string[] = LEVELS.map((level) => level.id);

export const dailyId = dailyRecordId;
