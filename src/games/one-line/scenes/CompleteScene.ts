import type { Stars } from '../config/scoring';
import { MUTED, prefersReducedMotion } from '../config/theme';
import { Board } from '../core/Board';
import type { Cell } from '../core/types';
import { LEVELS } from '../data/levels';
import { dailyId, puzzleTitle, resolveLevel, today, type PuzzleRef } from '../data/puzzles';
import { t } from '../i18n';
import { BoardGeometry, drawSolvedLine, type Rect } from '../render/boardArt';
import { GraphicsPen } from '../render/Pen';
import { platform, progress } from '../services';
import { SharePanel } from '../../../shared/share/SharePanel';
import { shareCard } from '../share/shareCard';
import { addBarButton, addTextLink, addToolbar } from '../ui/controls';
import { drawStar } from '../ui/stars';
import { addText } from '../ui/text';
import { BaseScene } from './BaseScene';

export interface CompleteData {
  readonly puzzle: PuzzleRef;
  readonly path: readonly Cell[];
  readonly stars: Stars;
  readonly hints: number;
  readonly newBest: boolean;
  readonly firstClear: boolean;
  readonly bestMoves: number;
  /** Where the board was on the game screen, so the finished line can travel here from there. */
  readonly from: Rect;
}

export class CompleteScene extends BaseScene {
  private result!: CompleteData;
  private readonly share = new SharePanel(() => {
    this.input.enabled = true;
  });

  constructor() {
    super('Complete');
  }

  init(data: CompleteData): void {
    this.result = data;
  }

  override create(): void {
    super.create();
    this.events.once('shutdown', () => this.share.close());
  }

  /** The line arrives from the game screen in full view, so this scene does not fade in. */
  protected override fade(direction: 'in' | 'out', done?: () => void): void {
    if (direction === 'out') super.fade(direction, done);
  }

  protected build(first: boolean): void {
    const { stage, margin, result } = this;
    const { s } = stage;
    const level = resolveLevel(result.puzzle);
    const moves = result.path.length - 1;
    const { par } = level;
    const over = moves - par;
    const left = stage.x + margin;
    const width = stage.w - margin * 2;
    const animate = first && !prefersReducedMotion();
    const small = Math.max(14, 16 * s);

    const headTop = stage.y + 30 * s;
    addText(this, left, headTop, puzzleTitle(result.puzzle), { size: small, color: MUTED });
    this.add_(addTextLink(this, { name: 'exit', label: t('allGames'), right: left + width, y: headTop + small * 0.65, size: small, onPress: () => this.exit() }));
    const title = addText(this, left - 3, headTop + small * 1.35, t(over <= 0 ? 'perfect' : 'completed'), {
      size: Math.min(68 * s, width * 0.19), weight: 800, tracking: -0.025,
    });
    const line = addText(
      this, left, title.y + title.displayHeight + 2 * s,
      this.remark(over, par),
      { size: Math.max(15, 17 * s), weight: 500, wrap: width },
    );

    const starsY = line.y + line.displayHeight + 38 * s;
    const radius = 21 * s;
    for (let i = 0; i < 3; i++) {
      const g = this.add.graphics({ x: left + radius + i * radius * 2.45, y: starsY });
      drawStar(new GraphicsPen(g), 0, 0, radius, i < result.stars, 1.6 * s);
      if (animate) {
        g.setScale(0);
        this.tweens.add({ targets: g, scale: 1, duration: 420, delay: 260 + i * 110, ease: 'Back.easeOut' });
      }
    }

    const toolbarHeight = 80 * s;
    const toolbarY = stage.y + stage.h - toolbarHeight - 6;
    const bar = { x: left, y: toolbarY - 68 * s - 18 * s, w: width, h: 68 * s };

    // Artwork on the left, figures in a narrow column on the right.
    const artTop = starsY + radius + 22 * s;
    const artRoom = bar.y - artTop - 24 * s;
    const side = Math.min(width * 0.62, artRoom);
    const place: Rect = { x: left, y: artTop, w: width * 0.62, h: artRoom };
    this.addArtwork(Board.fromLevel(level), place, animate);

    const figures: [string, string][] = [
      [t('moves'), String(moves)],
      [t('par'), String(par)],
      result.puzzle.kind === 'daily'
        ? [t('streak'), String(platform.streak())]
        : [t(result.newBest ? 'newBest' : 'best'), String(result.bestMoves)],
    ];
    if (result.hints > 0) figures.push([t('hintsUsed'), String(result.hints)]);
    const column = left + width * 0.72;
    const pitch = Math.min(62 * s, side / figures.length);
    const figuresTop = artTop + (artRoom - pitch * figures.length) / 2;
    figures.forEach(([label, value], i) => {
      const y = figuresTop + i * pitch;
      addText(this, column, y + pitch * 0.34, value, { size: Math.min(30 * s, pitch * 0.54), weight: 800, originY: 0.5, tracking: -0.02 });
      addText(this, column, y + pitch * 0.77, label, { size: Math.max(13, 14 * s), color: MUTED, originY: 0.5 });
    });

    const next = this.nextAction();
    this.add_(addBarButton(this, { name: 'next', label: next.label, ...(next.note ? { note: next.note } : {}), area: bar, s, onPress: next.go }));
    addToolbar(this, { x: left, y: toolbarY, w: width, h: toolbarHeight }, s, [
      { name: 'share', label: t('shareResult'), icon: 'share', onPress: () => this.openShare() },
      { name: 'replay', label: t('playAgain'), icon: 'restart', onPress: () => this.go('Game', { puzzle: result.puzzle }) },
      { name: 'levels', label: t('levels'), icon: 'levels', onPress: () => this.go('Levels') },
    ]).forEach((button) => this.add_(button));
  }

  /** What the result means. A daily puzzle says whether it earned the day's stamp. */
  private remark(over: number, par: number): string {
    if (this.result.puzzle.kind === 'daily') return t(this.result.firstClear ? 'stampEarned' : 'stampHad');
    return over <= 0 ? t('noShorter') : t('overPar', { over, par });
  }

  private nextAction(): { label: string; note?: string; go: () => void } {
    const { puzzle } = this.result;
    if (puzzle.kind === 'level' && puzzle.index + 1 < LEVELS.length) {
      const index = puzzle.index + 1;
      return { label: t('nextLevel'), note: t('levelTitle', { n: index + 1 }), go: () => this.go('Game', { puzzle: { kind: 'level', index } }) };
    }
    const daily = today();
    if (puzzle.kind === 'level' && !progress.get(dailyId(daily.date))) {
      return { label: t('daily'), go: () => this.go('Game', { puzzle: daily }) };
    }
    return { label: t('home'), go: () => this.go('Home') };
  }

  private addArtwork(board: Board, place: Rect, animate: boolean): void {
    const g = this.add.graphics();
    const pen = new GraphicsPen(g);
    const { from, path } = this.result;
    const goal = BoardGeometry.areaForPath(board, path, place, from.w / board.cols);
    const paint = (t: number): void => {
      const blend = (a: number, b: number): number => a + (b - a) * t;
      const area = { x: blend(from.x, goal.x), y: blend(from.y, goal.y), w: blend(from.w, goal.w), h: blend(from.h, goal.h) };
      g.clear();
      drawSolvedLine(pen, new BoardGeometry(board, area, 'left'), path);
    };
    paint(animate ? 0 : 1);
    if (animate) {
      this.tweens.addCounter({ from: 0, to: 1, duration: 480, ease: 'Cubic.easeInOut', onUpdate: (tween) => paint(tween.getValue() ?? 1) });
    }
  }

  private openShare(): void {
    const { puzzle, path, stars } = this.result;
    this.input.enabled = false;
    void this.share.open(shareCard({ puzzle, path, stars, streak: platform.streak() }));
  }
}
