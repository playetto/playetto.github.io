import { CAPACITY } from '../core/rules';

/** Sizes of a tube in ball diameters, so the glass looks the same at any scale. */
export const TUBE = {
  /** Inside width. */
  bore: 1.14,
  /** From one ball to the next. */
  step: 1.03,
  /** Glass above the top ball of a full tube. */
  neck: 0.42,
  /** Room above the mouth for a lifted ball. */
  above: 1.3,
} as const;

/** Height of the glass, from the mouth to the bottom. */
export const GLASS_HEIGHT = TUBE.neck + TUBE.step * (CAPACITY - 1) + 1 + (TUBE.bore - 1) / 2;
/** Centre of the ball in a slot, below the mouth. Slot 0 is the bottom. */
export const slotCentre = (slot: number): number => TUBE.neck + 0.5 + TUBE.step * (CAPACITY - 1 - slot);
/** Centre of a lifted ball: just above the mouth. */
export const LIFTED = -0.66;

export interface Place {
  /** Centre of the tube. */
  readonly x: number;
  /** The mouth of the tube. */
  readonly y: number;
}

export interface BoardLayout {
  /** Diameter of a ball in pixels. */
  readonly ball: number;
  /** Width of the column a finger may touch. */
  readonly column: number;
  readonly places: readonly Place[];
}

const LARGEST_BALL = 68;
/** Narrowest column, in ball diameters: the tube and the gap beside it. */
const COLUMN = 1.5;
/** Narrowest column a finger can hit, in pixels. */
const FINGER = 48;

/** Stands the tubes in one row or two, whichever allows the larger balls. */
export function layoutBoard(count: number, width: number, height: number): BoardLayout {
  const rowHeight = TUBE.above + GLASS_HEIGHT;
  const options = [1, 2].map((rows) => {
    const columns = Math.ceil(count / rows);
    // Two rows need a little air between them.
    const air = rows === 1 ? 0.2 : 0.35;
    return { rows, columns, ball: Math.min(LARGEST_BALL, width / columns / COLUMN, height / (rows * rowHeight + air)) };
  });
  // One rack reads better than two, unless the balls would be clearly smaller.
  const oneRow = width / count >= FINGER && options[0]!.ball >= options[1]!.ball * 0.9;
  const { rows, columns, ball } = oneRow ? options[0]! : options[1]!;
  const column = Math.min(width / columns, ball * 2.1);
  const spare = Math.max(0, height - rows * rowHeight * ball);
  const gap = rows === 1 ? 0 : Math.min(spare / 2, ball * 0.8);
  const top = (spare - gap) / 2;
  const places = Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, count - row * columns);
    return {
      x: width / 2 + (i % columns - (inRow - 1) / 2) * column,
      y: top + row * (rowHeight * ball + gap) + TUBE.above * ball,
    };
  });
  return { ball, column, places };
}
