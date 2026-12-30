import { COLORS, mix, MUTED } from '../config/theme';
import { CHAPTERS, LEVELS } from '../data/levels';
import { LEVEL_IDS } from '../data/puzzles';
import { pick, t } from '../i18n';
import { GraphicsPen } from '../render/Pen';
import type { Rect } from '../render/boardArt';
import { progress, sound } from '../services';
import { Pressable } from '../ui/Pressable';
import { drawStarRow } from '../ui/stars';
import { addText } from '../ui/text';
import { BaseScene } from './BaseScene';

const LOCKED_LINE = COLORS.stone;
const LOCKED_TEXT = mix(COLORS.charcoal, COLORS.ivory, 0.45);

/**
 * Each chapter is a line with a node for every level, in the colours of the board:
 * sage is cleared, yellow is next, and the line is drawn as far as the player has come.
 */
export class LevelSelectScene extends BaseScene {
  private status!: Phaser.GameObjects.Text;
  private restoreStatus: Phaser.Time.TimerEvent | null = null;

  constructor() {
    super('Levels');
  }

  protected build(): void {
    const { stage, margin } = this;
    const { s } = stage;
    const left = stage.x + margin;
    const width = stage.w - margin * 2;

    this.addTopBar(() => this.go('Home'));
    const title = addText(this, left - 2, stage.y + 54, t('levels'), { size: 46 * s, weight: 800, tracking: -0.02 });
    this.restoreStatus = null;
    this.status = addText(this, left + width, title.y + title.displayHeight * 0.77, this.starCount(), {
      size: Math.max(14, 16 * s), color: MUTED, originX: 1, originY: 1,
    });

    const top = title.y + title.displayHeight + 8 * s;
    const height = Math.min(124 * s, (stage.y + stage.h - 8 - top) / CHAPTERS.length);
    let first = 0;
    CHAPTERS.forEach((chapter, i) => {
      this.addChapter(pick(chapter.name), first, chapter.levels.length, { x: left, y: top + i * height, w: width, h: height });
      first += chapter.levels.length;
    });
  }

  private starCount(): string {
    return t('starCount', { got: progress.totalStars(LEVEL_IDS), all: LEVELS.length * 3 });
  }

  private addChapter(name: string, first: number, count: number, area: Rect): void {
    const { s } = this.stage;
    const pen = new GraphicsPen(this.add.graphics());
    pen.rect(area.x, area.y, area.w, 1, COLORS.charcoal);
    const headSize = Math.max(14, 16 * s);
    addText(this, area.x, area.y + 7 * s, name, { size: headSize, weight: 700 });

    const starRadius = Math.max(4, 5.2 * s);
    const headHeight = 7 * s + headSize * 1.3;
    const row: Rect = { x: area.x, y: area.y + headHeight, w: area.w, h: area.h - headHeight };
    const radius = Math.min(24 * s, (row.h - starRadius * 2 - 14 * s) / 2, (area.w / count) * 0.38);
    const y = row.y + Math.max(radius + 2, (row.h - starRadius * 2 - 5 * s) / 2);
    const x = (i: number): number => area.x + radius + (i * (area.w - radius * 2)) / Math.max(1, count - 1);

    const next = progress.nextIndex(LEVEL_IDS) ?? LEVELS.length;
    const drawn = Math.min(count - 1, next - first);
    pen.line([{ x: x(0), y }, { x: x(count - 1), y }], 1.5, LOCKED_LINE);
    if (drawn > 0) pen.line([{ x: x(0), y }, { x: x(drawn), y }], Math.max(3, 4 * s), COLORS.charcoal);

    for (let i = 0; i < count; i++) {
      this.addLevel(first + i, next, x(i), y, radius, starRadius, {
        x: x(i) - area.w / count / 2, y: row.y, w: area.w / count, h: row.h,
      });
    }
  }

  private addLevel(index: number, next: number, x: number, y: number, radius: number, starRadius: number, touch: Rect): void {
    const { s } = this.stage;
    const record = progress.get(LEVEL_IDS[index]!);
    const open = progress.isUnlocked(LEVEL_IDS, index);
    const g = this.add.graphics();
    const pen = new GraphicsPen(g);
    addText(this, x, y, String(index + 1), {
      size: radius * 0.92, weight: 700, color: open ? COLORS.charcoal : LOCKED_TEXT, originX: 0.5, originY: 0.5,
    });
    if (record) {
      const width = starRadius * 7;
      drawStarRow(new GraphicsPen(this.add.graphics()), x - width / 2, y + radius + starRadius + 4 * s, starRadius, record.stars, 1);
    }

    const fill = record ? COLORS.sage : index === next ? COLORS.butter : COLORS.ivory;
    this.add_(
      new Pressable(this, {
        name: `level-${index + 1}`,
        area: touch,
        onPress: () => {
          if (open) this.go('Game', { puzzle: { kind: 'level', index } });
          else this.refuse(next);
        },
        paint: ({ down }) => {
          g.clear();
          if (down) pen.disc(x, y, radius + 5 * s, open ? mix(COLORS.ivory, COLORS.stone, 0.8) : COLORS.orange, open ? 1 : 0.5);
          pen.disc(x, y, radius, fill);
          pen.ring(x, y, radius, open ? 1.6 : 1.25, open ? COLORS.charcoal : LOCKED_LINE);
        },
      }),
    );
  }

  /** A locked level says what opens it, in place of the star count. */
  private refuse(next: number): void {
    sound.refused();
    this.status.setText(t('lockedLevel', { n: next + 1 }));
    this.restoreStatus?.remove();
    this.restoreStatus = this.time.delayedCall(1800, () => this.status.setText(this.starCount()));
  }
}
