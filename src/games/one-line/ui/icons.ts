import type { Pen, Point } from '../render/Pen';

export type IconName = 'back' | 'undo' | 'restart' | 'hint' | 'settings' | 'share' | 'levels' | 'next';

/** Thin line icons on a 24-unit square, drawn around (x, y). */
export function drawIcon(pen: Pen, name: IconName, x: number, y: number, size: number, color: number): void {
  const unit = size / 24;
  const width = 1.75 * unit;
  const at = (px: number, py: number): Point => ({ x: x + (px - 12) * unit, y: y + (py - 12) * unit });
  const line = (...points: [number, number][]): void => pen.line(points.map(([px, py]) => at(px, py)), width, color);
  const arc = (cx: number, cy: number, r: number, from: number, to: number): void => {
    const steps = Math.ceil(Math.abs(to - from) / 9);
    pen.line(
      Array.from({ length: steps + 1 }, (_, i) => {
        const angle = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
        return at(cx + r * Math.cos(angle), cy + r * Math.sin(angle));
      }),
      width,
      color,
    );
  };

  switch (name) {
    case 'back':
      line([14.5, 5], [7.5, 12], [14.5, 19]);
      break;
    case 'next':
      line([9.5, 5], [16.5, 12], [9.5, 19]);
      break;
    case 'undo':
      line([8.5, 4.5], [4, 9], [8.5, 13.5]);
      line([4, 9], [14.5, 9]);
      arc(14.5, 14, 5, -90, 90);
      line([14.5, 19], [9, 19]);
      break;
    case 'restart':
      arc(12, 12.5, 7.5, -50, 240);
      line([17.2, 2.6], [16.9, 6.9], [12.7, 6.6]);
      break;
    case 'hint':
      arc(12, 9.8, 6, 125, 415);
      line([8.6, 14.7], [8.9, 17.2], [15.1, 17.2], [15.4, 14.7]);
      line([10, 20.4], [14, 20.4]);
      break;
    case 'settings':
      line([3, 8], [12, 8]);
      arc(15, 8, 3, 0, 360);
      line([18, 8], [21, 8]);
      line([3, 16.5], [6, 16.5]);
      arc(9, 16.5, 3, 0, 360);
      line([12, 16.5], [21, 16.5]);
      break;
    case 'share':
      line([12, 14.5], [12, 3.5]);
      line([8, 7.3], [12, 3.5], [16, 7.3]);
      line([8, 10.5], [5, 10.5], [5, 20.5], [19, 20.5], [19, 10.5], [16, 10.5]);
      break;
    case 'levels':
      line([4, 6], [20, 6]);
      line([4, 12], [20, 12]);
      line([4, 18], [20, 18]);
      break;
  }
}
