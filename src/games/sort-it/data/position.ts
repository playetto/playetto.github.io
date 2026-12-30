import { COLOURS } from '../config/palette';
import type { Position } from '../core/rules';
import type { Colour, LevelDefinition } from './types';

/** The starting position of a level. The colours keep their own numbers, so a ball always looks the same. */
export const positionOf = (level: LevelDefinition): Position => level.tubes.map((tube) => [...tube].map((letter) => COLOURS.indexOf(letter as Colour)));
