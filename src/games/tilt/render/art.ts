import { COLORS as C } from '../config/palette';
import { inCup, PHYSICS } from '../physics/simulate';
import { BOARD, type BallKind, type PlankSpec, type Rest, type Scene } from '../physics/types';

/** Every piece as SVG, a hundred to a unit. The board, the result and the shared card are drawn from here. */
const U = 100;
const n = (value: number): string => String(Math.round(value * U * 10) / 10);
const LINE = 4.5;
const { thickness, rim, cup, radius } = PHYSICS;

/** Shading for the balls. Put it once in any document that shows them. */
export const SHADING = `<radialGradient id="tilt-light" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="${C.terracottaLight}"/><stop offset=".5" stop-color="${C.terracotta}"/><stop offset="1" stop-color="#cf8550"/></radialGradient><radialGradient id="tilt-heavy" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#5a5d53"/><stop offset=".55" stop-color="#33362f"/><stop offset="1" stop-color="${C.charcoal}"/></radialGradient>`;

/** The part of a ball that stays upright: its body, with the light from above. */
export const ballBody = (kind: BallKind): string => `<circle r="${n(radius[kind]) }" fill="url(#tilt-${kind})" stroke="${kind === 'heavy' ? C.charcoal : C.terracottaDeep}" stroke-width="${LINE * 0.8}"/>`;

/** The part that turns with the ball, so that rolling can be seen. */
export const ballMark = (kind: BallKind): string =>
  kind === 'heavy'
    ? `<circle r="${n(radius.heavy * 0.58)}" fill="none" stroke="${C.stoneDeep}" stroke-width="5"/><path d="M${n(-radius.heavy * 0.3)} 0H${n(radius.heavy * 0.3)}M0 ${n(-radius.heavy * 0.3)}V${n(radius.heavy * 0.3)}" stroke="${C.stone}" stroke-width="7" stroke-linecap="round"/>`
    : `<path d="M${n(-radius.light * 0.62)} 0A${n(radius.light * 0.62)} ${n(radius.light * 0.62)} 0 0 1 0 ${n(-radius.light * 0.62)}" fill="none" stroke="${C.terracottaDeep}" stroke-opacity=".75" stroke-width="7" stroke-linecap="round"/>`;

/** The outline of a plank with its rims, around its middle. */
function plankOutline({ half, rim: rims }: PlankSpec): string {
  const [l, t, w, h] = [half, thickness / 2, rim.width, rim.height];
  const left = rims === 'left' || rims === 'both' ? `V${n(-t - h)}H${n(-l + w)}V${n(-t)}` : `V${n(-t)}`;
  const right = rims === 'right' || rims === 'both' ? `H${n(l - w)}V${n(-t - h)}H${n(l)}` : `H${n(l)}`;
  return `M${n(-l)} ${n(t)}${left}${right}V${n(t)}Z`;
}

/** Yellow planks are the player's. White ones swing by themselves. */
export function plankArt(plank: PlankSpec, free: boolean): string {
  const [l, t] = [plank.half, thickness / 2];
  const fill = free ? C.white : C.butter;
  const shade = free ? C.stone : C.butterDeep;
  const grip = (side: number): string => [0.2, 0.32, 0.44].map((d) => `M${n(side * (l - d - (plank.rim ? 0.12 : 0)))} ${n(-t * 0.42)}V${n(t * 0.42)}`).join('');
  return `<path d="${plankOutline(plank)}" fill="${fill}"/><path d="M${n(-l)} ${n(t * 0.35)}H${n(l)}V${n(t)}H${n(-l)}Z" fill="${shade}" fill-opacity="${free ? 0.7 : 0.35}"/><path d="${plankOutline(plank)}" fill="none" stroke="${C.charcoal}" stroke-width="${LINE}" stroke-linejoin="round"/>${free ? '' : `<path d="${grip(-1)}${grip(1)}" stroke="${C.charcoal}" stroke-width="4" stroke-linecap="round"/>`}<circle r="${free ? 9 : 12}" fill="${C.charcoal}"/><circle r="4" fill="${fill}"/>`;
}

export const ghostArt = (plank: PlankSpec): string => `<path d="${plankOutline(plank)}" fill="${C.butter}" fill-opacity=".5" stroke="${C.charcoal}" stroke-width="${LINE}" stroke-dasharray="13 10" stroke-linejoin="round"/>`;

/** A cup around the middle of its floor. The ring marks where the ball goes, and gives way when it is there. */
export function cupArt(full: boolean): string {
  const [half, wall, thick] = [cup.inside / 2, cup.wall, cup.thick];
  const shape = `M${n(-half - thick)} ${n(-wall)}V${n(thick)}H${n(half + thick)}V${n(-wall)}H${n(half)}V0H${n(-half)}V${n(-wall)}Z`;
  return `<path d="M${n(-half)} ${n(-wall)}H${n(half)}V0H${n(-half)}Z" fill="${C.sage}" fill-opacity="${full ? 0.75 : 0.28}"/>${full ? '' : `<circle cy="${n(-0.45)}" r="27" fill="none" stroke="${C.sageDeep}" stroke-width="5" stroke-dasharray="11 10.2"/><circle cy="${n(-0.45)}" r="7" fill="${C.sageDeep}"/>`}<path d="${shape}" fill="${C.sage}" stroke="${C.charcoal}" stroke-width="${LINE}" stroke-linejoin="round"/>`;
}

const barArt = (x1: number, y1: number, x2: number, y2: number): string => `<path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${C.stoneDeep}" stroke-width="${n(thickness + 0.04)}" stroke-linecap="round"/><path d="M${n(x1)} ${n(y1)}L${n(x2)} ${n(y2)}" stroke="${C.stone}" stroke-width="${n(thickness - 0.05)}" stroke-linecap="round"/>`;
const pegArt = (x: number, y: number, r: number): string => `<g transform="translate(${n(x)} ${n(y)})"><circle r="${n(r)}" fill="${C.stone}" stroke="${C.stoneDeep}" stroke-width="${LINE}"/><path d="M${n(-r * 0.62)} ${n(-r * 0.2)}A${n(r * 0.66)} ${n(r * 0.66)} 0 0 1 ${n(-r * 0.05)} ${n(-r * 0.66)}" fill="none" stroke="${C.white}" stroke-opacity=".8" stroke-width="6" stroke-linecap="round"/></g>`;

/** Everything that never moves, except the cups. */
export const sceneryArt = ({ bars = [], pegs = [] }: Scene): string => bars.map((bar) => barArt(...bar)).join('') + pegs.map((peg) => pegArt(...peg)).join('');

const turned = (x: number, y: number, angle: number, inside: string): string => `<g transform="translate(${n(x)} ${n(y)}) rotate(${Math.round((angle * 18000) / Math.PI) / 100})">${inside}</g>`;

/** The part of the board that has something on it, so a small level is not lost in an empty picture. */
function extent({ platforms, seesaws = [], bars = [], pegs = [], cups, balls }: Scene): { x: number; y: number; w: number; h: number } {
  const points = [
    ...[...platforms, ...seesaws].flatMap(({ x, y, half }) => [[x - half, y - half * 0.5], [x + half, y + half * 0.5]]),
    ...bars.flatMap(([x1, y1, x2, y2]) => [[x1, y1], [x2, y2]]),
    ...pegs.flatMap(([x, y, r]) => [[x - r, y - r], [x + r, y + r]]),
    ...cups.flatMap(({ x, y }) => [[x - 0.9, y - 1], [x + 0.9, y + 0.6]]),
    ...balls.map(({ x, y }) => [x, y]),
  ];
  const [xs, ys] = [points.map(([x]) => x!), points.map(([, y]) => y!)];
  const [left, right] = [Math.max(0, Math.min(...xs) - 0.3), Math.min(BOARD.width, Math.max(...xs) + 0.3)];
  const [top, bottom] = [Math.max(0, Math.min(...ys) - 0.3), Math.min(BOARD.height, Math.max(...ys) + 0.3)];
  return { x: Math.round(left * U), y: Math.round(top * U), w: Math.round((right - left) * U), h: Math.round((bottom - top) * U) };
}

/** A whole board as one picture. Balls that fell off are left out. */
export function boardSvg(scene: Scene, rest: Rest, angles: readonly number[], attributes = ''): string {
  const cups = scene.cups.map((goal) => turned(goal.x, goal.y, 0, cupArt(rest.balls.some((ball) => inCup(ball, goal))))).join('');
  const planks = scene.platforms.map((plank, i) => turned(plank.x, plank.y, angles[i]!, plankArt(plank, false))).join('') + (scene.seesaws ?? []).map((plank, i) => turned(plank.x, plank.y, rest.seesaws[i]!, plankArt(plank, true))).join('');
  const balls = rest.balls.map((ball, i) => (ball.lost ? '' : turned(ball.x, ball.y, 0, ballBody(scene.balls[i]!.kind ?? 'light') + `<g transform="rotate(${Math.round((ball.angle * 180) / Math.PI)})">${ballMark(scene.balls[i]!.kind ?? 'light')}</g>`))).join('');
  const { x, y, w, h } = extent(scene);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}" ${attributes}><defs>${SHADING}</defs>${sceneryArt(scene)}${cups}${planks}${balls}</svg>`;
}
