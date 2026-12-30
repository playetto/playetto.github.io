import type { Colour } from '../data/types';

/** Soft Laboratory: warm paper, clear glass, six quiet colours. */
export const COLORS = {
  ivory: '#f5f2ea',
  charcoal: '#252722',
  stone: '#d9d2c4',
  /** Stone, deepened with charcoal until an empty tube is easy to see on ivory. */
  glass: '#8c877c',
  /** Secondary text, above 4.5:1 on ivory. */
  muted: '#686862',
} as const;

export interface BallPaint {
  /** The colour of the ball. */
  readonly base: string;
  /** The same hue where the light falls. */
  readonly light: string;
  /** The same hue, deeper: the shaded side, the rim and the mark. It keeps pale neighbours apart. */
  readonly deep: string;
}

/** The order is the order of the numbers used by the rules: colour 0 is terracotta. */
export const BALLS: Readonly<Record<Colour, BallPaint>> = {
  T: { base: '#e5a16f', light: '#f3c4a0', deep: '#b4683a' },
  G: { base: '#91a995', light: '#b7c9ba', deep: '#56745c' },
  B: { base: '#e8d98d', light: '#f5edbd', deep: '#b0982f' },
  S: { base: '#d8c9b7', light: '#ebe2d6', deep: '#97806a' },
  M: { base: '#a8b9c0', light: '#ccd8dc', deep: '#557a8b' },
  R: { base: '#c4a8b8', light: '#dfccd7', deep: '#8f5877' },
};

export const COLOURS = Object.keys(BALLS) as Colour[];
export const paintOf = (ball: number): BallPaint => BALLS[COLOURS[ball]!];

/**
 * A different mark for every colour, for players who cannot tell some of them apart.
 * Drawn on a ball of radius 100 around the origin.
 */
export const MARKS: Readonly<Record<Colour, string>> = {
  T: 'M0 -46L43 32H-43Z',
  G: 'M-46 0H46M0 -46V46',
  B: 'M0 -42A42 42 0 1 1 -0.1 -42Z',
  S: 'M-40 -18H40M-40 18H40',
  M: 'M0 -48L42 0L0 48L-42 0Z',
  R: 'M-34 -34L34 34M34 -34L-34 34',
};
export const markOf = (ball: number): string => MARKS[COLOURS[ball]!];
