import type { Block } from '../core/rules';

/** Modular Blocks: flat, quiet colours on warm paper. Terracotta belongs to the block that has to get out. */
export const COLORS = {
  ivory: '#f5f2ea',
  charcoal: '#252722',
  /** The floor of the board and its cells. */
  floor: '#ece6d9',
  cell: '#dcd4c4',
  star: '#e5a16f',
  starLine: '#b4683a',
  starEmpty: '#8c877c',
} as const;

export interface Paint {
  readonly base: string;
  /** The same hue, deeper: outline, joints and the lower edge. */
  readonly deep: string;
}

export const TARGET_PAINT: Paint = { base: '#e5a16f', deep: '#ad6236' };

/** Cool colours slide sideways, earthy ones up and down. The second of each pair is three cells long. */
export const PAINTS = {
  lavender: { base: '#a9a4c8', deep: '#6f699b' },
  blue: { base: '#8da8bd', deep: '#527189' },
  sand: { base: '#d8c7ad', deep: '#9c8560' },
  sage: { base: '#91a995', deep: '#56745c' },
} as const satisfies Readonly<Record<string, Paint>>;

export function paintOf({ horizontal, length }: Pick<Block, 'horizontal' | 'length'>, target: boolean): Paint {
  if (target) return TARGET_PAINT;
  if (horizontal) return length === 2 ? PAINTS.lavender : PAINTS.blue;
  return length === 2 ? PAINTS.sand : PAINTS.sage;
}
