import type Phaser from 'phaser';
import { BOARD_STYLE, COLORS, MOTION, MUTED } from '../config/theme';
import { Board, sameCell } from '../core/Board';
import { DragTracer } from '../core/DragTracer';
import { findHint } from '../core/hint';
import { PathManager, type StepResult } from '../core/PathManager';
import { checkMove } from '../core/PathValidator';
import { starsFor } from '../core/scoring';
import { solve } from '../core/solver';
import type { Cell, LevelDefinition } from '../core/types';
import { dailyDate, puzzleTitle, resolveLevel, today, type PuzzleRef } from '../data/puzzles';
import { screenFor } from '../navigation';
import { pick, t } from '../i18n';
import { BoardPointer } from '../input/BoardPointer';
import { BoardView } from '../render/BoardView';
import { GraphicsPen, type Point } from '../render/Pen';
import { navigator, progress, sound } from '../services';
import { addToolbar } from '../ui/controls';
import type { Pressable } from '../ui/Pressable';
import { addText } from '../ui/text';
import { BaseScene } from './BaseScene';
import type { CompleteData } from './CompleteScene';

/** Connects the finger, the rules and the picture. The rules themselves live in core/. */
export class GameScene extends BaseScene {
  puzzle!: PuzzleRef;
  level!: LevelDefinition;
  board!: Board;
  path!: PathManager;
  view!: BoardView;

  private tracer!: DragTracer;
  private hints = 0;
  private won = false;
  /** False until the first touch. Level 1 shows how to draw until then. */
  private touched = false;
  private moves!: Phaser.GameObjects.Text;
  private message!: Phaser.GameObjects.Text;
  private progressDots!: Phaser.GameObjects.Graphics;
  private undoButton!: Pressable;
  private restartButton!: Pressable;
  private hintButton!: Pressable;
  /** Kept as a function, so the message follows a change of language. */
  private note: () => string = () => '';
  /** Hinted cells still to be drawn, kept across a rebuild. */
  private pendingHint: readonly Cell[] = [];

  constructor() {
    super('Game');
  }

  init(data: { puzzle: PuzzleRef }): void {
    this.puzzle = data.puzzle;
    this.level = resolveLevel(data.puzzle);
    this.board = Board.fromLevel(this.level);
    this.path = new PathManager(this.board);
    this.tracer = new DragTracer(this.board, this.path);
    this.hints = 0;
    this.won = false;
    this.touched = false;
    this.note = () => this.tip();
    this.pendingHint = [];
    progress.played();
    this.resumeDraft();
  }

  /**
   * Midnight during a daily puzzle. An untouched board gives way to the new day's. One that has been
   * started can be finished, and counts for the day it belongs to.
   */
  protected override dayChanged(): void {
    if (this.puzzle.kind === 'daily' && this.path.moves === 0 && !this.won) navigator.open(screenFor('Game', { puzzle: today() }));
  }

  /** Redraws a line left unfinished at this address. Each step goes through the rules again. */
  private resumeDraft(): void {
    const draft = navigator.draft(this.level.id);
    if (!draft) return;
    for (const cell of draft.cells.slice(1)) {
      if (this.path.step(cell).kind !== 'advanced' || this.path.status === 'complete') {
        this.path.restart();
        return;
      }
    }
    this.hints = Number.isInteger(draft.hints) ? draft.hints : 0;
    this.touched = this.path.moves > 0;
    if (this.touched) this.note = () => '';
  }

  override create(): void {
    super.create();
    const pointer = new BoardPointer(this.game.canvas, {
      down: (at) => this.onDown(at),
      move: (points) => this.onMove(points),
      up: () => this.onUp(),
    });
    const onKey = (event: KeyboardEvent): void => this.onKey(event);
    window.addEventListener('keydown', onKey);
    this.events.once('shutdown', () => {
      pointer.destroy();
      window.removeEventListener('keydown', onKey);
    });
  }

  override update(_: number, delta: number): void {
    this.view.update(Math.min(delta, 50));
  }

  protected build(): void {
    const { stage, margin, puzzle, level } = this;
    const { s } = stage;
    const left = stage.x + margin;
    const width = stage.w - margin * 2;
    const right = left + width;
    const isDaily = puzzle.kind === 'daily';

    this.addTopBar(() => this.go(isDaily ? 'Home' : 'Levels'));

    const small = Math.max(14, 16 * s);
    const headline = 46 * s;
    const headTop = stage.y + 58;
    const title = addText(this, left - 2, headTop, isDaily ? t('dailyTitle') : puzzleTitle(puzzle), { size: headline, weight: 800, tracking: -0.015 });
    const below = headTop + title.displayHeight + 11 * s;
    this.moves = addText(this, right, headTop, '0', { size: headline, weight: 800, originX: 1, tracking: -0.03 });
    addText(this, right, below, t('movesPar', { par: level.par }), { size: small, color: MUTED, originX: 1, originY: 0.5 });
    this.progressDots = this.add.graphics({ x: left, y: below });
    if (puzzle.kind === 'daily') {
      const dots = this.dotRadius() * 2.9 * this.board.targets.length;
      addText(this, left + dots + 8 * s, below, dailyDate(puzzle), { size: small, color: MUTED, originY: 0.5 });
    }

    const toolbarHeight = 80 * s;
    const toolbarY = stage.y + stage.h - toolbarHeight - 6;
    const messageHeight = Math.max(64, 66 * s);
    const boardTop = below + 24 * s;
    const boardRoom = toolbarY - messageHeight - boardTop;
    const side = Math.min(width, boardRoom);
    const boardY = boardTop + Math.max(0, (boardRoom - side) * 0.42);
    this.view = new BoardView(this, this.board, { x: left, y: boardY, w: width, h: side }, this.path.cells);
    this.message = addText(this, left, boardY + side + 14 * s, this.note(), {
      size: Math.max(15, 17 * s), weight: 500, wrap: width, leading: 3,
    });

    const [undo, restart, hint] = addToolbar(this, { x: left, y: toolbarY, w: width, h: toolbarHeight }, s, [
      { name: 'undo', label: t('undo'), icon: 'undo', repeat: true, onPress: () => this.undo() },
      { name: 'restart', label: t('restart'), icon: 'restart', onPress: () => this.restart() },
      { name: 'hint', label: t('hint'), icon: 'hint', onPress: () => this.hint() },
    ]).map((button) => this.add_(button));
    this.undoButton = undo!;
    this.restartButton = restart!;
    this.hintButton = hint!;

    const firstLesson = puzzle.kind === 'level' && puzzle.index === 0 && !progress.get(level.id);
    if (firstLesson && !this.touched) this.view.setDemo(solve(this.board)!.path);
    this.view.setHint(this.pendingHint);
    this.refresh();
  }

  // ---- Input ----------------------------------------------------------------

  private onDown(at: Point): boolean {
    if (this.won || !this.scene.isActive()) return false;
    const point = this.view.geometry.toBoard(at);
    const cell: Cell = { row: Math.floor(point.y), col: Math.floor(point.x) };
    if (!this.board.contains(cell)) return false;
    this.stopDemo();

    // Touch the head to carry on, any earlier cell to go back to it, or a neighbour to step there.
    if (!sameCell(cell, this.path.head)) {
      if (this.path.indexOf(cell) >= 0) {
        this.path.rewindTo(cell);
        sound.back(this.path.moves);
        this.changed();
      } else {
        const reason = checkMove(this.board, this.path.cells, cell);
        if (reason === 'not-adjacent' || reason === 'diagonal') {
          const key = this.path.moves === 0 ? 'startHere' : 'carryOn';
          this.say(() => t(key));
          return false;
        }
        this.handle(this.path.step(cell));
        if (this.won) return false;
      }
    }
    this.tracer.begin(point);
    this.view.setHolding(true);
    return true;
  }

  private onMove(points: readonly Point[]): void {
    if (this.won) return;
    for (const point of points) {
      for (const result of this.tracer.move(this.view.geometry.toBoard(point))) this.handle(result);
      if (this.won) return;
    }
    this.lean(points[points.length - 1]!);
  }

  private onUp(): void {
    this.tracer.end();
    this.view.setHolding(false);
  }

  private onKey(event: KeyboardEvent): void {
    if (this.won || !this.scene.isActive() || event.metaKey || event.ctrlKey || event.altKey) return;
    const steps: Record<string, [number, number]> = {
      ArrowUp: [-1, 0], ArrowRight: [0, 1], ArrowDown: [1, 0], ArrowLeft: [0, -1],
    };
    const step = steps[event.key];
    if (step) {
      event.preventDefault();
      this.stopDemo();
      const { row, col } = this.path.head;
      this.handle(this.path.step({ row: row + step[0], col: col + step[1] }));
    } else if (event.key === 'z' || event.key === 'Backspace') this.undo();
    else if (event.key === 'r') this.restart();
    else if (event.key === 'h') this.hint();
  }

  /** Stretches the line towards the finger while it is between two cells. */
  private lean(finger: Point): void {
    const { geometry } = this.view;
    const head = geometry.center(this.path.head);
    const dx = finger.x - head.x;
    const dy = finger.y - head.y;
    const sideways = Math.abs(dx) > Math.abs(dy);
    const { row, col } = this.path.head;
    const next = sideways ? { row, col: col + Math.sign(dx) } : { row: row + Math.sign(dy), col };
    if (checkMove(this.board, this.path.cells, next) !== null) {
      this.view.setLead(null);
      return;
    }
    const limit = geometry.cell * 0.55;
    const reach = (v: number): number => Math.max(-limit, Math.min(limit, v));
    this.view.setLead(sideways ? { x: reach(dx), y: 0 } : { x: 0, y: reach(dy) });
  }

  // ---- Actions --------------------------------------------------------------

  private handle(result: StepResult): void {
    switch (result.kind) {
      case 'advanced':
        if (result.hitTarget) sound.target(this.path.moves);
        else sound.step(this.path.moves);
        this.changed();
        if (result.completed) this.complete();
        break;
      case 'retracted':
        sound.back(this.path.moves);
        this.changed();
        break;
      case 'rejected':
        sound.refused();
        this.view.refuse(result.cell);
        if (result.reason === 'end-locked') {
          this.view.callOut(this.path.missing);
          this.say(() => t('endLocked'));
        }
        break;
      case 'none':
        break;
    }
  }

  private undo(): void {
    if (this.won || !this.path.undo()) return;
    this.tracer.end();
    this.pendingHint = [];
    sound.back(this.path.moves);
    this.changed();
  }

  private restart(): void {
    if (this.won || this.path.moves === 0) return;
    this.tracer.end();
    this.path.restart();
    this.pendingHint = [];
    sound.back(0);
    this.changed();
  }

  private hint(): void {
    if (this.won) return;
    this.stopDemo();
    const hint = findHint(this.board, this.path.cells);
    if (!hint) return;
    this.tracer.end();
    this.hints++;
    const removed = this.path.truncate(hint.keep);
    sound.target(this.path.moves);
    this.pendingHint = hint.next;
    this.changed();
    this.say(() => (removed > 0 ? t('hintBack', { n: removed }) : t('followHint')));
  }

  /** The line changed: update the picture, the counters and the buttons. */
  private changed(): void {
    const stuck = this.path.status === 'stuck';
    while (this.pendingHint[0] && this.path.indexOf(this.pendingHint[0]) >= 0) this.pendingHint = this.pendingHint.slice(1);
    this.view.setPath(this.path.cells, stuck);
    this.view.setHint(this.pendingHint);
    navigator.saveDraft(this.path.moves > 0 ? { level: this.level.id, cells: this.path.cells, hints: this.hints } : null);
    const atStart = this.path.moves === 0;
    this.say(() => (stuck ? t('stuck') : atStart ? this.tip() : ''));
    this.refresh();
  }

  private refresh(): void {
    this.moves.setText(String(this.path.moves));
    this.undoButton.setEnabled(!this.won && this.path.moves > 0);
    this.restartButton.setEnabled(!this.won && this.path.moves > 0);
    this.hintButton.setEnabled(!this.won);

    const radius = this.dotRadius();
    const pen = new GraphicsPen(this.progressDots.clear());
    const done = this.board.targets.length - this.path.missing.length;
    this.board.targets.forEach((_, i) => {
      const x = radius + i * radius * 2.9;
      pen.disc(x, 0, radius, i < done ? COLORS.sage : COLORS.butter);
      pen.ring(x, 0, radius, Math.max(1, radius * BOARD_STYLE.outline * 7), COLORS.charcoal);
    });
  }

  private dotRadius(): number {
    return 6.5 * this.stage.s;
  }

  private say(note: () => string): void {
    this.note = note;
    this.message.setText(note());
  }

  private tip(): string {
    return this.level.tip ? pick(this.level.tip) : '';
  }

  private stopDemo(): void {
    this.touched = true;
    this.view.setDemo(null);
  }

  private complete(): void {
    const { path, puzzle, level } = this;
    this.won = true;
    navigator.saveDraft(null);
    this.tracer.end();
    this.view.setHolding(false);
    this.refresh();

    const stars = starsFor(path.moves, level.par);
    const outcome = progress.record(level.id, path.moves, stars);
    const data: CompleteData = {
      puzzle,
      path: [...path.cells],
      stars,
      hints: this.hints,
      newBest: outcome.newBest,
      firstClear: outcome.firstClear,
      bestMoves: outcome.record.bestMoves,
      from: { x: this.view.geometry.x, y: this.view.geometry.y, w: this.view.geometry.w, h: this.view.geometry.h },
    };
    this.view.playWin(
      (index) => sound.sweep(index),
      () => {
        sound.win(stars);
        this.time.delayedCall(MOTION.winHold, () => {
          if (!this.leaving) this.scene.start('Complete', data);
        });
      },
    );
  }
}
