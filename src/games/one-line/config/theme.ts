/** The palette from the art direction. Nothing in the game uses a colour that is not mixed from these. */
export const COLORS = {
  ivory: 0xf5f2ea,
  charcoal: 0x252722,
  sage: 0x91a995,
  orange: 0xe5a16f,
  stone: 0xd9d2c4,
  butter: 0xe8d98d,
} as const;

/** Blends two palette colours. `amount` 0 gives `a`, 1 gives `b`. */
export function mix(a: number, b: number, amount: number): number {
  const channel = (shift: number): number => {
    const from = (a >> shift) & 0xff;
    const to = (b >> shift) & 0xff;
    return Math.round(from + (to - from) * amount) << shift;
  };
  return channel(16) | channel(8) | channel(0);
}

/** Secondary text. Charcoal softened towards ivory, still above 4.5:1 contrast. */
export const MUTED = mix(COLORS.charcoal, COLORS.ivory, 0.32);

export const css = (color: number): string => `#${color.toString(16).padStart(6, '0')}`;

export { FONT_FAMILY } from './type';

/** Sizes as a share of one board cell, so the board looks the same at every scale. */
export const BOARD_STYLE = {
  line: 0.085,
  start: 0.17,
  target: 0.19,
  end: 0.21,
  outline: 0.026,
} as const;

/** Milliseconds. */
export const MOTION = {
  /** Time constant of the line catching up with the finger. */
  lineFollow: 28,
  pop: 320,
  refused: 420,
  winPerCell: 70,
  winHold: 420,
  sceneFade: 150,
} as const;

export const prefersReducedMotion = (): boolean =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
