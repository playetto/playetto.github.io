import { COLORS, paintOf } from '../config/palette';
import { type Block, type Board, OUT, type Position, SIZE, targetOf } from '../core/rules';

/** One cell, in drawing units. */
export const U = 100;
/** Space left around a block, so that neighbours never touch. */
const GAP = 4;
const RADIUS = 13;
/** How far the frame stands off the cells. */
export const FRAME = 11;
/** How long the way out is, from the last cell. */
export const LANE = 46;

/**
 * A block lying at the origin: a flat slab with a joint between its modules, so its length can be
 * counted. The target alone carries an arrow, which points to the exit.
 */
export function blockArt({ horizontal, length }: Pick<Block, 'horizontal' | 'length'>, target: boolean): string {
  const [w, h] = horizontal ? [length * U, U] : [U, length * U];
  const { base, deep } = paintOf({ horizontal, length }, target);
  const [iw, ih] = [w - GAP * 2, h - GAP * 2];
  const slab = (y: number, height: number, fill: string): string => `<rect x="${GAP}" y="${y}" width="${iw}" height="${height}" rx="${RADIUS}" fill="${fill}"/>`;
  const joints = Array.from({ length: length - 1 }, (_, i) => (horizontal ? `M${(i + 1) * U} ${GAP + 9}V${h - GAP - 15}` : `M${GAP + 9} ${(i + 1) * U}H${w - GAP - 9}`)).join('');
  const arrow = target ? `<path d="M${w - 62} 31l19 17-19 17" fill="none" stroke="${COLORS.charcoal}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  // The lower edge is the same slab showing from underneath.
  return `${slab(GAP, ih, deep)}${slab(GAP, ih - 6, base)}<path d="${joints}" stroke="${deep}" stroke-opacity=".5" stroke-width="2.5" stroke-linecap="round"/>${arrow}`;
}

/** The floor, its cells and the frame, open at the end of the target's row. The way out leads on from there. */
export function plateArt({ line }: Block, arrows = true): string {
  const all = SIZE * U;
  const cells = Array.from({ length: SIZE * SIZE }, (_, i) => `<rect x="${(i % SIZE) * U + GAP}" y="${Math.floor(i / SIZE) * U + GAP}" width="${U - GAP * 2}" height="${U - GAP * 2}" rx="${RADIUS}"/>`).join('');
  const [near, far, r] = [-FRAME, all + FRAME, 22];
  const [top, bottom] = [line * U - 1, (line + 1) * U + 1];
  // From the way out, around the board against the clock, and back to the way out.
  const start = line === 0 ? `M${far + LANE} ${near}` : `M${far + LANE} ${top}H${far}V${near + r}A${r} ${r} 0 0 0 ${far - r} ${near}`;
  const end = line === SIZE - 1 ? `H${far + LANE}` : `H${far - r}A${r} ${r} 0 0 0 ${far} ${far - r}V${bottom}H${far + LANE}`;
  const path = `${start}H${near + r}A${r} ${r} 0 0 0 ${near} ${near + r}V${far - r}A${r} ${r} 0 0 0 ${near + r} ${far}${end}`;
  const middle = line * U + 48;
  const exit = !arrows ? '' : [0, 1].map((i) => `<path d="M${all + 16 + i * 17} ${middle - 12}l12 12-12 12" stroke-opacity="${i === 0 ? 1 : 0.5}"/>`).join('');
  return `<rect x="${near}" y="${near}" width="${all + FRAME * 2}" height="${all + FRAME * 2}" rx="${r}" fill="${COLORS.floor}"/><g fill="none" stroke="${COLORS.cell}" stroke-width="2">${cells}</g><path d="M${all} ${line * U + 1}h${FRAME + LANE}v${U - 2}h-${FRAME + LANE}z" fill="${COLORS.floor}"/><path d="${path}" fill="none" stroke="${COLORS.charcoal}" stroke-width="5" stroke-linejoin="round"/><g class="exit" fill="none" stroke="#ad6236" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${exit}</g>`;
}

/** A soft shadow under a block that lies still. */
const shadow = ({ horizontal, length }: Pick<Block, 'horizontal' | 'length'>): string => {
  const [w, h] = horizontal ? [length * U, U] : [U, length * U];
  return `<rect x="${GAP}" y="${GAP + 6}" width="${w - GAP * 2}" height="${h - GAP * 2}" rx="${RADIUS}" fill="${COLORS.charcoal}" fill-opacity=".13"/>`;
};

/** The space a whole board takes, its frame included. With the target out, there is room for it beyond the exit. */
const extent = (out: boolean): { x: number; y: number; w: number; h: number } => {
  const margin = FRAME + 4;
  return { x: -margin, y: -margin, w: SIZE * U + margin + FRAME + (out ? 2 * U + 52 : LANE) + 3, h: SIZE * U + margin * 2 };
};

export function boardInside(board: Board, position: Position): string {
  const blocks = board.blocks.map((block, i) => {
    const at = position[i]! === OUT && i === 0 ? OUT + 0.62 : position[i]!;
    const [x, y] = block.horizontal ? [at, block.line] : [block.line, at];
    return `<g transform="translate(${Math.round(x * U)} ${y * U})">${shadow(block)}${blockArt(block, i === 0)}</g>`;
  });
  return `${plateArt(targetOf(board), position[0] !== OUT)}${blocks.join('')}`;
}

/** A whole board as one picture: for the start, the result and the shared card. */
export function boardSvg(board: Board, position: Position, attributes = ''): string {
  const { x, y, w, h } = extent(position[0] === OUT);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" ${attributes}>${boardInside(board, position)}</svg>`;
}
