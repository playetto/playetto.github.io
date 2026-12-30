import { COLORS } from '../config/theme';
import type { Pen, Point } from '../render/Pen';

const SHAPE: readonly Point[] = Array.from({ length: 10 }, (_, i) => {
  const angle = -Math.PI / 2 + (i * Math.PI) / 5;
  const radius = i % 2 === 0 ? 1 : 0.46;
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
});

/** One star centred on (x, y). Earned stars are filled, the rest are outlines. */
export function drawStar(pen: Pen, x: number, y: number, radius: number, earned: boolean, outline = 1.25): void {
  const points = SHAPE.map((p) => ({ x: x + p.x * radius, y: y + p.y * radius }));
  if (earned) pen.polygon(points, COLORS.butter);
  pen.line([...points, points[0]!], outline, earned ? COLORS.charcoal : COLORS.stone);
}

/** A row of three, starting at `x` and centred on `y`. Returns the row's width. */
export function drawStarRow(pen: Pen, x: number, y: number, radius: number, earned: number, outline?: number): number {
  const pitch = radius * 2.5;
  for (let i = 0; i < 3; i++) drawStar(pen, x + radius + i * pitch, y, radius, i < earned, outline);
  return pitch * 2 + radius * 2;
}
