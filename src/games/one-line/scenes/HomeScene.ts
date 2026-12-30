import { COLORS, MUTED, prefersReducedMotion } from '../config/theme';
import { LEVEL_IDS, dailyDate, dailyId, today } from '../data/puzzles';
import { t } from '../i18n';
import { GraphicsPen, type Point } from '../render/Pen';
import { progress } from '../services';
import { addBarButton, addRow, barRing } from '../ui/controls';
import { addText } from '../ui/text';
import { BaseScene } from './BaseScene';

/** The wordmark, and one line that starts from its last letter, picks up its nodes and ends in the Play button. */
export class HomeScene extends BaseScene {
  constructor() {
    super('Home');
  }

  protected build(first: boolean): void {
    const { stage, margin } = this;
    const { s } = stage;
    const left = stage.x + margin;
    const right = stage.x + stage.w - margin;
    const width = right - left;
    const bottom = stage.y + stage.h - 14;

    const rowHeight = Math.max(50, 58 * s);
    const barHeight = 68 * s;
    const rows = { levels: bottom - rowHeight * 2, daily: bottom - rowHeight };
    const bar = { x: left, y: rows.levels - barHeight - 24 * s, w: width, h: barHeight };

    this.addTopBar(() => this.exit());
    // The last O is the dot that the line starts from.
    const size = Math.min(width * 0.18, stage.h * 0.13);
    const top = stage.y + 52 + 10 * s;
    const word = addText(this, left - size * 0.03, top, 'TRACETT', { size, weight: 800, tracking: -0.02 });
    const dot = size * 0.37;
    const start = { x: left + word.displayWidth + dot, y: top + word.displayHeight * 0.54 };
    const tagline = addText(this, left, top + word.displayHeight * 0.98, t('tagline'), { size: Math.max(17, 20 * s), weight: 500, color: MUTED });

    const next = this.nextLevel();
    this.add_(
      addBarButton(this, {
        name: 'play', label: t('play'), note: t('levelTitle', { n: next + 1 }), area: bar, s,
        onPress: () => this.go('Game', { puzzle: { kind: 'level', index: next } }),
      }),
    );

    const cleared = LEVEL_IDS.filter((id) => progress.get(id)).length;
    this.add_(
      addRow(this, {
        name: 'levels', label: t('levels'), note: t('levelsCleared', { done: cleared, total: LEVEL_IDS.length }), s,
        area: { x: left, y: rows.levels, w: width, h: rowHeight },
        onPress: () => this.go('Levels'),
      }),
    );

    const daily = today();
    const solved = progress.get(dailyId(daily.date));
    this.add_(
      addRow(this, {
        name: 'daily', label: t('daily'), s,
        note: solved ? t('dailySolved', { moves: solved.bestMoves }) : dailyDate(daily),
        area: { x: left, y: rows.daily, w: width, h: rowHeight },
        onPress: () => this.go('Game', { puzzle: today() }),
      }),
    );

    // The line's track: out of the wordmark, down, back across, into the ring.
    const ring = barRing(bar);
    const free = { top: tagline.y + tagline.displayHeight + 20 * s, bottom: bar.y - 26 * s };
    const upper = free.top + (free.bottom - free.top) * 0.2;
    const lower = free.top + (free.bottom - free.top) * 0.86;
    const inner = left + width * 0.3;
    const corner = left + 12 * s;
    // Short screens leave no room for the extra step, so the line returns in one run.
    const back = lower - upper > 76 * s ? (upper + lower) / 2 + 2 * s : lower;
    const track: Point[] = [
      start,
      { x: start.x, y: upper },
      { x: corner, y: upper },
      { x: corner, y: lower },
      ...(back === lower ? [] : [{ x: inner, y: lower }, { x: inner, y: back }]),
      { x: ring.x, y: back },
      { x: ring.x, y: ring.y - ring.radius },
    ];
    const nodes: Point[] = [
      { x: left + width * 0.55, y: upper },
      { x: corner, y: lower },
      { x: ring.x, y: back },
    ];
    this.drawTrack(track, dot, nodes, bar.y, first && !prefersReducedMotion());
  }

  /** Midnight: the daily challenge is a new one. */
  protected override dayChanged(): void {
    this.rebuild(false);
  }

  /** The first level not yet cleared, then the first one still missing stars. */
  private nextLevel(): number {
    const open = progress.nextIndex(LEVEL_IDS);
    if (open !== null) return open;
    const imperfect = LEVEL_IDS.findIndex((id) => (progress.get(id)?.stars ?? 0) < 3);
    return Math.max(0, imperfect);
  }

  private drawTrack(track: readonly Point[], dot: number, nodes: readonly Point[], barTop: number, animate: boolean): void {
    const { s } = this.stage;
    const g = this.add.graphics();
    const pen = new GraphicsPen(g);
    const lengths = track.slice(1).map((p, i) => Math.hypot(p.x - track[i]!.x, p.y - track[i]!.y));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const distanceTo = nodes.map((node) => {
      let run = 0;
      for (let i = 0; i < lengths.length; i++) {
        const a = track[i]!;
        const toNode = Math.hypot(node.x - a.x, node.y - a.y);
        const onward = Math.hypot(node.x - track[i + 1]!.x, node.y - track[i + 1]!.y);
        if (Math.abs(toNode + onward - lengths[i]!) < 0.5) return run + toNode;
        run += lengths[i]!;
      }
      return total;
    });

    const paint = (drawn: number): void => {
      g.clear();
      const points: Point[] = [track[0]!];
      let left = drawn;
      for (let i = 0; i < lengths.length && left > 0; i++) {
        const t = Math.min(1, left / lengths[i]!);
        const a = track[i]!;
        const b = track[i + 1]!;
        points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        left -= lengths[i]!;
      }
      const width = 5 * s;
      pen.line(points, width, COLORS.charcoal);
      // Inside the bar the line turns ivory, so it can be followed into the ring.
      const tip = points[points.length - 1]!;
      if (tip.y > barTop) pen.line([{ x: tip.x, y: barTop + width / 2 }, tip], width * 0.6, COLORS.ivory);
      pen.disc(track[0]!.x, track[0]!.y, dot, COLORS.charcoal);
      nodes.forEach((node, i) => {
        const reached = drawn >= distanceTo[i]!;
        pen.disc(node.x, node.y, 12 * s, reached ? COLORS.sage : COLORS.butter);
        pen.ring(node.x, node.y, 12 * s, 1.6 * s, COLORS.charcoal);
      });
    };

    paint(animate ? 0 : total);
    if (animate) {
      this.tweens.addCounter({
        from: 0, to: total, duration: 1700, delay: 250, ease: 'Sine.easeInOut',
        onUpdate: (tween) => paint(tween.getValue() ?? 0),
      });
    }
  }
}
