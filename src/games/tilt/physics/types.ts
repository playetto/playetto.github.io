/** Lengths are in units of a tenth of the board's width. x goes right, y goes down, angles go clockwise. */
export const BOARD = { width: 10, height: 13 } as const;

/** One notch of a platform, in degrees. Platforms only ever stop on a notch. */
export const NOTCH = 2;

/** Light balls belong in the cups. Heavy ones do not fit, they only push and weigh. */
export type BallKind = 'light' | 'heavy';

export interface BallSpec {
  readonly x: number;
  readonly y: number;
  readonly kind?: BallKind;
}

/** A plank that turns about its middle. */
export interface PlankSpec {
  readonly x: number;
  readonly y: number;
  /** From the middle to one end. */
  readonly half: number;
  /** Where it stands at the start, in notches. */
  readonly at?: number;
  /** How far it turns to either side, in notches. */
  readonly max?: number;
  /** Which ends have a rim that stops a ball. */
  readonly rim?: 'left' | 'right' | 'both';
}

/** A straight piece that never moves, given by its two ends. */
export type Bar = readonly [x1: number, y1: number, x2: number, y2: number];
export type Peg = readonly [x: number, y: number, radius: number];

/** A cup that a ball has to end up in. x is its middle and y its floor. */
export interface CupSpec {
  readonly x: number;
  readonly y: number;
}

export interface Scene {
  readonly balls: readonly BallSpec[];
  /** Planks the player sets. */
  readonly platforms: readonly PlankSpec[];
  /** Planks that swing freely under the weight of the balls. */
  readonly seesaws?: readonly PlankSpec[];
  readonly bars?: readonly Bar[];
  readonly pegs?: readonly Peg[];
  readonly cups: readonly CupSpec[];
}

/** What the player does: turn one platform to a notch. */
export interface Tilt {
  readonly platform: number;
  readonly to: number;
}

export interface BallState {
  readonly x: number;
  readonly y: number;
  readonly angle: number;
  /** It fell off the board. */
  readonly lost: boolean;
}

/** The board at rest, between two tilts. */
export interface Rest {
  readonly balls: readonly BallState[];
  /** In notches. */
  readonly platforms: readonly number[];
  /** In radians. */
  readonly seesaws: readonly number[];
}

export interface Hit {
  /** Seconds since the tilt. */
  readonly at: number;
  /** How hard, from 0 to 1. */
  readonly force: number;
  readonly kind: BallKind;
  readonly on: 'plank' | 'peg' | 'cup' | 'wall';
}

export interface Run {
  readonly rest: Rest;
  /** Every cup holds a ball and no light ball is lost. */
  readonly solved: boolean;
  /** A light ball fell off the board. Heavy ones may. */
  readonly lost: boolean;
  /** Seconds until everything lies still. */
  readonly time: number;
  /**
   * Positions sixty times a second, if asked for: x, y and angle of each ball, then the angle of each
   * platform and each seesaw.
   */
  readonly frames: readonly Float32Array[];
  readonly hits: readonly Hit[];
  /** Platforms that a moving ball touched, so a search knows which ones made a difference. */
  readonly touched: ReadonlySet<number>;
}
