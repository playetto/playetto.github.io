import { css } from '../config/theme';
import type { Pen, Point } from './Pen';

/** Draws the same shapes as SVG, for pages outside the game. */
export class SvgPen implements Pen {
  private readonly shapes: string[] = [];

  toString(): string {
    return this.shapes.join('');
  }

  line(points: readonly Point[], width: number, color: number, alpha = 1): void {
    const path = points.map(({ x, y }) => `${round(x)},${round(y)}`).join(' ');
    this.shapes.push(`<polyline points="${path}" fill="none" stroke="${css(color)}" stroke-width="${round(width)}" stroke-linecap="round" stroke-linejoin="round" opacity="${alpha}"/>`);
  }

  disc(x: number, y: number, radius: number, color: number, alpha = 1): void {
    this.shapes.push(`<circle cx="${round(x)}" cy="${round(y)}" r="${round(radius)}" fill="${css(color)}" opacity="${alpha}"/>`);
  }

  ring(x: number, y: number, radius: number, width: number, color: number, alpha = 1): void {
    this.shapes.push(`<circle cx="${round(x)}" cy="${round(y)}" r="${round(radius)}" fill="none" stroke="${css(color)}" stroke-width="${round(width)}" opacity="${alpha}"/>`);
  }

  rect(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    this.shapes.push(`<rect x="${round(x)}" y="${round(y)}" width="${round(w)}" height="${round(h)}" fill="${css(color)}" opacity="${alpha}"/>`);
  }

  polygon(points: readonly Point[], color: number): void {
    this.shapes.push(`<polygon points="${points.map(({ x, y }) => `${round(x)},${round(y)}`).join(' ')}" fill="${css(color)}"/>`);
  }
}

const round = (n: number): number => Math.round(n * 100) / 100;
