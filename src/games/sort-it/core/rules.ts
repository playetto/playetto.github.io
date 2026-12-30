/**
 * The rules of SORTETTO, with no screen in sight.
 *
 * A ball is the number of its colour. A tube is an array of balls from the bottom up, so the last
 * element is the top ball. Positions are never changed in place: a move gives a new one.
 */
export type Ball = number;
export type Tube = readonly Ball[];
export type Position = readonly Tube[];

export interface Move {
  readonly from: number;
  readonly to: number;
}

export const CAPACITY = 4;

/** Why a move is not allowed. */
export type MoveError = 'no-tube' | 'same-tube' | 'empty-source' | 'full' | 'colour';

export const topOf = (tube: Tube): Ball | undefined => tube[tube.length - 1];

export function checkMove(position: Position, { from, to }: Move): MoveError | null {
  const source = position[from];
  const target = position[to];
  if (!source || !target) return 'no-tube';
  if (from === to) return 'same-tube';
  if (source.length === 0) return 'empty-source';
  if (target.length >= CAPACITY) return 'full';
  if (target.length > 0 && topOf(target) !== topOf(source)) return 'colour';
  return null;
}

/** Moves exactly one ball. The caller checks the move first. */
export function applyMove(position: Position, { from, to }: Move): Position {
  const ball = topOf(position[from]!)!;
  return position.map((tube, i) => (i === from ? tube.slice(0, -1) : i === to ? [...tube, ball] : tube));
}

/** Four balls of one colour. */
export const isComplete = (tube: Tube): boolean => tube.length === CAPACITY && tube.every((ball) => ball === tube[0]);

/** Solved when every tube is either empty or complete. */
export const isSolved = (position: Position): boolean => position.every((tube) => tube.length === 0 || isComplete(tube));

/**
 * The moves worth making. Left out are moves that only shuffle: taking apart a complete tube,
 * moving a tube of one colour into an empty one or onto a smaller tube of the same colour, and
 * trying a second empty tube after the first.
 */
export function usefulMoves(position: Position): Move[] {
  const moves: Move[] = [];
  position.forEach((source, from) => {
    if (source.length === 0 || isComplete(source)) return;
    const single = source.every((ball) => ball === source[0]);
    let triedEmpty = false;
    position.forEach((target, to) => {
      if (checkMove(position, { from, to }) !== null) return;
      if (target.length === 0) {
        if (single || triedEmpty) return;
        triedEmpty = true;
      } else if (single && source.length > target.length && target.every((ball) => ball === source[0])) return;
      moves.push({ from, to });
    });
  });
  return moves;
}
