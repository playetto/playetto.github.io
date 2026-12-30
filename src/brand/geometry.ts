/**
 * The PLAYETTO logo as geometry. Everything that shows it, on screen, on share cards and in the
 * exported files, is made from these numbers, so there is only one logo.
 *
 * The symbol sits on a grid of squares, 20 wide and 19 high. A module is 9 squares, the space between
 * modules is 1. The sage module is one square wider: it is the shoulder under the circle's head.
 */
const U = 20;
/** Softens the square corners. */
const SOFT = U / 4;

type Corner = 'top-left' | 'top-right' | 'bottom-right';

/** A module with one large round corner. Sizes are in grid squares. */
function module(x: number, y: number, w: number, h: number, round: number, corner: Corner): string {
  const [left, top, right, bottom] = [x * U, y * U, (x + w) * U, (y + h) * U];
  const radius = (at: string): number => (at === corner ? round * U : SOFT);
  const [tl, tr, br, bl] = [radius('top-left'), radius('top-right'), radius('bottom-right'), SOFT];
  const arc = (r: number, toX: number, toY: number): string => `A${r} ${r} 0 0 1 ${toX} ${toY}`;
  return `M${left + tl} ${top}H${right - tr}${arc(tr, right, top + tr)}V${bottom - br}${arc(br, right - br, bottom)}H${left + bl}${arc(bl, left, bottom - bl)}V${top + tl}${arc(tl, left + tl, top)}Z`;
}

/** A circle needs to be slightly larger than a square to look the same size. */
const circle = (cx: number, cy: number, r: number): string => `M${cx - r} ${cy}a${r} ${r} 0 1 1 ${r * 2} 0a${r} ${r} 0 1 1 ${-r * 2} 0Z`;

export type Part = 'circle' | 'butter' | 'sage' | 'terracotta';

export const SYMBOL = {
  width: 20 * U,
  height: 19 * U,
  parts: {
    circle: circle(5.5 * U, 4.5 * U, 4.6 * U),
    butter: module(11, 0, 9, 9, 8, 'top-right'),
    sage: module(0, 10, 10, 9, 8, 'top-left'),
    terracotta: module(11, 10, 9, 9, 6, 'bottom-right'),
  } satisfies Record<Part, string>,
} as const;

/**
 * The letters are drawn, not typed. Uprights are 48 wide and bars 42, under a cap height of 204.
 * Each letter starts at 0,0 and `x` is where it stands in the word.
 */
const LETTERS: readonly { readonly x: number; readonly path: string }[] = [
  { x: 0, path: 'M0 0H84A68 68 0 0 1 84 136H48V204H0ZM48 42V94H78A26 26 0 0 0 78 42Z' }, // P
  { x: 174, path: 'M0 0H48V162H126V204H0Z' }, // L
  { x: 310, path: 'M0 204L98.7 1.6A7 7 0 0 1 111.3 1.6L210 204ZM105 78L64 162H146Z' }, // A, the triangle
  { x: 478, path: 'M0 0H50L97 74L144 0H194L121 115V204H73V115Z' }, // Y
  { x: 690, path: 'M0 0H130V42H48V81H120V122H48V162H130V204H0Z' }, // E
  { x: 833, path: 'M0 0H150V42H99V204H51V42H0Z' }, // T
  { x: 996, path: 'M0 0H150V42H99V204H51V42H0Z' }, // T
  { x: 1156, path: 'M0 102a106 106 0 1 1 212 0a106 106 0 1 1 -212 0ZM46 102a60 60 0 1 0 120 0a60 60 0 1 0 -120 0Z' }, // O
];

export const WORDMARK = { width: 1368, height: 204, letters: LETTERS } as const;

/** Symbol, a space of four squares, and the wordmark, centred on each other. */
export const LOCKUP = {
  width: SYMBOL.width + 4 * U + WORDMARK.width,
  height: SYMBOL.height,
  wordmark: { x: SYMBOL.width + 4 * U, y: (SYMBOL.height - WORDMARK.height) / 2 },
} as const;
