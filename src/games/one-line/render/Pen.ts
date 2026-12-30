import type Phaser from 'phaser';
import { css } from '../config/theme';

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** The few shapes the whole game is drawn with, so the board looks identical on screen and on the share card. */
export interface Pen {
  line(points: readonly Point[], width: number, color: number, alpha?: number): void;
  disc(x: number, y: number, radius: number, color: number, alpha?: number): void;
  ring(x: number, y: number, radius: number, width: number, color: number, alpha?: number): void;
  rect(x: number, y: number, w: number, h: number, color: number, alpha?: number): void;
  polygon(points: readonly Point[], color: number): void;
}

export class GraphicsPen implements Pen {
  constructor(private readonly g: Phaser.GameObjects.Graphics) {}

  line(points: readonly Point[], width: number, color: number, alpha = 1): void {
    if (points.length < 2) return;
    this.g.lineStyle(width, color, alpha);
    this.g.beginPath();
    this.g.moveTo(points[0]!.x, points[0]!.y);
    for (const p of points.slice(1)) this.g.lineTo(p.x, p.y);
    this.g.strokePath();
    // Graphics has no round caps or joins. On see-through lines the overlap would show, so skip them there.
    if (alpha === 1 && width > 1.5) for (const p of points) this.disc(p.x, p.y, width / 2, color);
  }

  disc(x: number, y: number, radius: number, color: number, alpha = 1): void {
    this.g.fillStyle(color, alpha).fillCircle(x, y, Math.max(0, radius));
  }

  ring(x: number, y: number, radius: number, width: number, color: number, alpha = 1): void {
    this.g.lineStyle(width, color, alpha).strokeCircle(x, y, Math.max(0, radius));
  }

  rect(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    this.g.fillStyle(color, alpha).fillRect(x, y, w, h);
  }

  polygon(points: readonly Point[], color: number): void {
    this.g.fillStyle(color, 1).fillPoints(points as Phaser.Math.Vector2[], true);
  }
}

export class CanvasPen implements Pen {
  constructor(private readonly c: CanvasRenderingContext2D) {
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }

  line(points: readonly Point[], width: number, color: number, alpha = 1): void {
    if (points.length < 2) return;
    this.trace(points);
    this.stroke(width, color, alpha);
  }

  disc(x: number, y: number, radius: number, color: number, alpha = 1): void {
    this.c.beginPath();
    this.c.arc(x, y, Math.max(0, radius), 0, Math.PI * 2);
    this.fill(color, alpha);
  }

  ring(x: number, y: number, radius: number, width: number, color: number, alpha = 1): void {
    this.c.beginPath();
    this.c.arc(x, y, Math.max(0, radius), 0, Math.PI * 2);
    this.stroke(width, color, alpha);
  }

  rect(x: number, y: number, w: number, h: number, color: number, alpha = 1): void {
    this.c.beginPath();
    this.c.rect(x, y, w, h);
    this.fill(color, alpha);
  }

  polygon(points: readonly Point[], color: number): void {
    this.trace(points);
    this.c.closePath();
    this.fill(color, 1);
  }

  private trace(points: readonly Point[]): void {
    this.c.beginPath();
    points.forEach((p, i) => (i === 0 ? this.c.moveTo(p.x, p.y) : this.c.lineTo(p.x, p.y)));
  }

  private stroke(width: number, color: number, alpha: number): void {
    this.c.globalAlpha = alpha;
    this.c.lineWidth = width;
    this.c.strokeStyle = css(color);
    this.c.stroke();
    this.c.globalAlpha = 1;
  }

  private fill(color: number, alpha: number): void {
    this.c.globalAlpha = alpha;
    this.c.fillStyle = css(color);
    this.c.fill();
    this.c.globalAlpha = 1;
  }
}
