import { BALLS, COLORS, COLOURS, markOf, paintOf } from '../config/palette';
import { isComplete, type Tube } from '../core/rules';
import { GLASS_HEIGHT, slotCentre, TUBE } from './layout';

/**
 * Every tube and ball in the game, as SVG in ball diameters of 100. The board, the start screen, the
 * result, the shared card and the cover are all drawn from here, so they cannot drift apart.
 */
const U = 100;
const HALF = (TUBE.bore * U) / 2;
const DEPTH = GLASS_HEIGHT * U;

/** Shading for each colour. Put it once in any document that shows balls. */
export const BALL_SHADING = COLOURS.map((colour) => {
  const { base, light, deep } = BALLS[colour];
  return `<radialGradient id="sort-it-${colour}" cx=".35" cy=".28" r=".82"><stop offset="0" stop-color="${light}"/><stop offset=".42" stop-color="${base}"/><stop offset=".78" stop-color="${base}"/><stop offset="1" stop-color="${deep}" stop-opacity=".62"/></radialGradient>`;
}).join('');

/** A ball around the origin. */
export function ballArt(ball: number, marks = false): string {
  const { base, deep } = paintOf(ball);
  const mark = marks ? `<path d="${markOf(ball)}" transform="scale(.5)" fill="none" stroke="${deep}" stroke-width="19" stroke-linecap="round" stroke-linejoin="round"/>` : '';
  return `<circle r="49" fill="${base}"/><circle r="49" fill="url(#sort-it-${COLOURS[ball]})"/><circle r="47.8" fill="none" stroke="${deep}" stroke-width="2.4" stroke-opacity=".7"/><ellipse cx="-17" cy="-24" rx="12" ry="6.5" transform="rotate(-34 -17 -24)" fill="#fff" fill-opacity=".6"/>${mark}`;
}

const WALL = `M${-HALF} 0V${DEPTH - HALF}A${HALF} ${HALF} 0 0 0 ${HALF} ${DEPTH - HALF}V0`;

/** The glass behind the balls, around a mouth at the origin. The marks on the wall show the four places. */
export const GLASS_BACK = `<ellipse cy="${DEPTH + 7}" rx="${HALF * 0.66}" ry="6" fill="${COLORS.charcoal}" fill-opacity=".07"/><path d="${WALL}Z" fill="#fff" fill-opacity=".62"/><path d="${[1, 2, 3].map((slot) => `M${HALF - 20} ${(slotCentre(slot) + 0.515) * U}H${HALF - 6}`).join('')}" stroke="${COLORS.stone}" stroke-width="4" stroke-linecap="round"/>`;

/** The glass in front of the balls: the outline, the lip and one soft reflection. */
export const GLASS_FRONT = `<path d="${WALL}" fill="none" stroke="${COLORS.glass}" stroke-width="4.5"/><path d="M${-HALF - 7} 0H${HALF + 7}" stroke="${COLORS.glass}" stroke-width="8" stroke-linecap="round"/><path d="M${-HALF + 13} 34V${DEPTH - HALF - 8}" stroke="#fff" stroke-opacity=".7" stroke-width="7" stroke-linecap="round"/>`;

/** The stopper that closes a finished tube. */
export function stopperArt(ball: number): string {
  const { base, deep } = paintOf(ball);
  return `<path d="M${-HALF + 6} 2H${HALF - 6}L${HALF - 11} 27H${-HALF + 11}Z" fill="${base}"/><rect x="${-HALF - 3}" y="-25" width="${HALF * 2 + 6}" height="27" rx="7" fill="${base}"/><path d="M${-HALF - 1.5} -4H${HALF + 1.5}" stroke="${deep}" stroke-opacity=".35" stroke-width="5"/><rect x="${-HALF - 3}" y="-25" width="${HALF * 2 + 6}" height="27" rx="7" fill="none" stroke="${deep}" stroke-opacity=".8" stroke-width="3"/>`;
}

/** A whole tube around a mouth at the origin. */
export function tubeArt(tube: Tube, { marks = false, stopper = isComplete(tube) } = {}): string {
  const balls = tube.map((ball, slot) => `<g transform="translate(0 ${slotCentre(slot) * U})">${ballArt(ball, marks)}</g>`).join('');
  return GLASS_BACK + balls + GLASS_FRONT + (stopper ? stopperArt(tube[0]!) : '');
}

/** Width and height of `rackArt` for a number of tubes, in the same units. */
export const rackSize = (count: number): { readonly width: number; readonly height: number } => ({ width: count * 160 - 26, height: DEPTH + 52 });

/** Tubes side by side, as a picture of their own. */
export function rackSvg(tubes: readonly Tube[], { marks = false, attributes = '' } = {}): string {
  const { width, height } = rackSize(tubes.length);
  const inside = tubes.map((tube, i) => `<g class="rack-tube" transform="translate(${67 + i * 160} 34)">${tubeArt(tube, { marks })}</g>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" ${attributes}><defs>${BALL_SHADING}</defs>${inside}</svg>`;
}
