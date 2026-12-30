import type Phaser from 'phaser';
import { COLORS, css, FONT_FAMILY } from '../config/theme';
import { pixelRatio } from '../render/display';
import { isChinese, wrapText } from './wrap';

export interface TextStyle {
  readonly size: number;
  readonly weight?: 400 | 500 | 700 | 800;
  readonly color?: number;
  /** 0 left or top, 0.5 middle, 1 right or bottom. */
  readonly originX?: number;
  readonly originY?: number;
  /** Letter spacing as a share of the font size. */
  readonly tracking?: number;
  readonly wrap?: number;
  readonly leading?: number;
}

/**
 * Adds text laid out in CSS pixels. The glyphs are drawn at device resolution and the object
 * is scaled down to match, so measure it with displayWidth and displayHeight.
 */
export function addText(scene: Phaser.Scene, x: number, y: number, content: string, style: TextStyle): Phaser.GameObjects.Text {
  const { size, weight = 400, color = COLORS.charcoal, originX = 0, originY = 0, tracking = 0, wrap, leading = 0 } = style;
  const ratio = pixelRatio();
  const text = scene.add.text(x, y, content, {
    fontFamily: FONT_FAMILY,
    fontSize: `${size * ratio}px`,
    fontStyle: String(weight),
    color: css(color),
    lineSpacing: leading * ratio,
    ...(wrap
      ? {
          wordWrap: {
            callback: (value: string, self: Phaser.GameObjects.Text) =>
              wrapText(value, wrap * ratio, (part) => self.context.measureText(part).width),
          },
        }
      : {}),
  });
  // Chinese characters are already evenly spaced. Tight tracking would make them touch.
  if (tracking && !isChinese(content)) text.setLetterSpacing(size * ratio * tracking);
  return text.setScale(1 / ratio).setOrigin(originX, originY);
}
