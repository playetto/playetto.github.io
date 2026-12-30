import type Phaser from 'phaser';
import { BOARD_STYLE, COLORS, MOTION, mix, prefersReducedMotion } from '../config/theme';
import { sameCell, type Board } from '../core/Board';
import type { Cell } from '../core/types';
import { BoardGeometry, drawEnd, drawFloor, drawStart, drawTarget, type Rect } from './boardArt';
import { GraphicsPen, type Point } from './Pen';

interface Effect {
  age: number;
  readonly life: number;
  readonly draw: (t: number) => void;
}

interface WinRun {
  age: number;
  readonly duration: number;
  reached: number;
  readonly onCell: (index: number) => void;
  readonly onDone: () => void;
  done: boolean;
}

/** Draws one board and animates it. Holds no rules: it shows whatever path it is given. */
export class BoardView {
  readonly geometry: BoardGeometry;

  private readonly floor: Phaser.GameObjects.Graphics;
  private readonly live: Phaser.GameObjects.Graphics;
  private readonly pen: GraphicsPen;
  private readonly still = prefersReducedMotion();

  /** Cells the line is drawn along. Longer than the real path while the line is shrinking back. */
  private trail: readonly Cell[];
  private path: readonly Cell[];
  /** How far along the trail the line is drawn, in cells. */
  private shown: number;
  private lead: Point | null = null;
  private holding = false;
  private stuck = false;
  private hint: readonly Cell[] = [];
  private demo: { readonly route: readonly Cell[]; age: number } | null = null;
  private readonly pops = new Map<number, number>();
  private effects: Effect[] = [];
  private win: WinRun | null = null;
  private clock = 0;

  constructor(scene: Phaser.Scene, readonly board: Board, area: Rect, path: readonly Cell[]) {
    this.geometry = new BoardGeometry(board, area);
    this.floor = scene.add.graphics();
    this.live = scene.add.graphics();
    this.pen = new GraphicsPen(this.live);
    this.path = this.trail = [...path];
    this.shown = path.length - 1;
    drawFloor(new GraphicsPen(this.floor), this.geometry);
  }

  /** Shows a new state of the line. The change is animated from wherever the line is now. */
  setPath(path: readonly Cell[], stuck: boolean): void {
    const next = [...path];
    let shared = 0;
    while (shared < next.length && shared < this.trail.length && sameCell(next[shared]!, this.trail[shared]!)) shared++;

    for (const cell of next.slice(this.path.length)) this.pops.set(this.board.key(cell), this.clock);
    if (shared < next.length) {
      // Growing: start from where the line already leans towards the finger.
      const leaning = this.lead ? Math.hypot(this.lead.x, this.lead.y) / this.geometry.cell : 0;
      this.shown = Math.min(Math.max(this.shown, 0), shared - 1) + (shared === next.length - 1 ? leaning : 0);
      this.trail = next;
    }
    this.path = next;
    this.stuck = stuck;
    this.lead = null;
    if (this.still) this.shown = next.length - 1;
  }

  /** Lets the tip of the line lean towards the finger before the next cell is reached. */
  setLead(offset: Point | null): void {
    this.lead = offset;
  }

  setHolding(holding: boolean): void {
    this.holding = holding;
    if (!holding) this.lead = null;
  }

  setHint(cells: readonly Cell[]): void {
    this.hint = cells;
  }

  /** Moves a soft fingertip along the route until the player touches the board. */
  setDemo(route: readonly Cell[] | null): void {
    this.demo = route ? { route, age: 0 } : null;
  }

  /** Brief orange feedback: a short stub from the head and a tint on the cell that said no. */
  refuse(cell: Cell): void {
    const { geometry, pen } = this;
    const head = geometry.center(this.path[this.path.length - 1]!);
    const to = geometry.center(cell);
    const length = Math.hypot(to.x - head.x, to.y - head.y) || 1;
    const reach = (geometry.cell * 0.46) / length;
    this.play(MOTION.refused, (t) => {
      const fade = 1 - t * t;
      if (this.board.contains(cell)) {
        const size = geometry.cell;
        pen.rect(to.x - size / 2, to.y - size / 2, size, size, COLORS.orange, 0.42 * fade);
      }
      const push = this.still ? 1 : Math.sin(Math.min(1, t * 1.6) * Math.PI);
      const tip = { x: head.x + (to.x - head.x) * reach * push, y: head.y + (to.y - head.y) * reach * push };
      pen.line([head, tip], geometry.cell * BOARD_STYLE.line, COLORS.orange);
    });
  }

  /** Points out the targets that still have to be visited. */
  callOut(cells: readonly Cell[]): void {
    const { geometry, pen } = this;
    this.play(900, (t) => {
      const wave = Math.abs(Math.sin(t * Math.PI * 2));
      for (const cell of cells) {
        const { x, y } = geometry.center(cell);
        pen.ring(x, y, geometry.cell * (0.27 + 0.07 * wave), geometry.cell * 0.05, COLORS.orange, (1 - t) * 0.95);
      }
    });
  }

  /** Sage runs along the finished line, the board falls away, and only the line is left. */
  playWin(onCell: (index: number) => void, onDone: () => void): void {
    const duration = this.still ? 200 : Math.min(1300, 260 + this.path.length * MOTION.winPerCell);
    this.win = { age: 0, duration, reached: -1, onCell, onDone, done: false };
    this.lead = null;
    this.hint = [];
  }

  update(delta: number): void {
    this.clock += delta;
    const goal = this.path.length - 1;
    this.shown += (goal - this.shown) * (1 - Math.exp(-delta / MOTION.lineFollow));
    if (Math.abs(goal - this.shown) < 0.01) {
      this.shown = goal;
      if (this.trail.length > this.path.length) this.trail = this.path;
    }
    if (this.demo) this.demo.age += delta;

    this.live.clear();
    if (this.win) this.advanceWin(this.win, delta);
    this.drawHint();
    this.drawEffects(delta);
    this.drawHead();
    this.drawLine();
    this.drawNodes();
    this.drawDemo();
  }

  destroy(): void {
    this.floor.destroy();
    this.live.destroy();
  }

  private play(life: number, draw: (t: number) => void): void {
    this.effects.push({ age: 0, life, draw });
  }

  private drawEffects(delta: number): void {
    for (const effect of this.effects) {
      effect.age += delta;
      if (effect.age < effect.life) effect.draw(effect.age / effect.life);
    }
    this.effects = this.effects.filter((effect) => effect.age < effect.life);
  }

  /** Screen points of the line from the start up to `length` cells along the trail. */
  private pointsTo(length: number): Point[] {
    const last = this.trail.length - 1;
    const full = Math.min(Math.floor(length), last);
    const points = this.trail.slice(0, full + 1).map((cell) => this.geometry.center(cell));
    const part = Math.min(length, last) - full;
    if (part > 0.001) {
      const from = points[full]!;
      const to = this.geometry.center(this.trail[full + 1]!);
      points.push({ x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part });
    }
    return points;
  }

  private drawLine(): void {
    const width = this.geometry.cell * BOARD_STYLE.line;
    const points = this.pointsTo(this.shown);
    if (this.lead && this.shown > this.path.length - 1.2) {
      const tip = points[points.length - 1]!;
      points.push({ x: tip.x + this.lead.x, y: tip.y + this.lead.y });
    }
    this.pen.line(points, width, COLORS.charcoal);
    if (this.win) this.pen.line(this.pointsTo(Math.max(0, this.win.reached)), width, COLORS.sage);
  }

  private drawNodes(): void {
    const { board, geometry, pen } = this;
    const { cell } = geometry;
    const visited = new Set(this.path.map((c) => board.key(c)));
    const open = board.targets.every((target) => visited.has(board.key(target)));
    const passed = new Set(this.win ? this.path.slice(0, Math.floor(this.win.reached) + 1).map((c) => board.key(c)) : []);

    for (const target of board.targets) {
      const key = board.key(target);
      const at = geometry.center(target);
      if (passed.has(key)) pen.disc(at.x, at.y, cell * BOARD_STYLE.target * this.popScale(key), COLORS.sage);
      else drawTarget(pen, at, cell, visited.has(key), this.popScale(key));
    }
    drawStart(pen, geometry.center(board.start), cell);
    const end = board.key(board.end);
    drawEnd(pen, geometry.center(board.end), cell, open, COLORS.charcoal, this.popScale(end));
  }

  private popScale(key: number): number {
    const since = this.clock - (this.pops.get(key) ?? -Infinity);
    if (this.still || since > MOTION.pop) return 1;
    return 1 + 0.38 * Math.sin((since / MOTION.pop) * Math.PI) * (1 - since / MOTION.pop);
  }

  /** A ring around the head says "carry on from here" whenever no finger is down. */
  private drawHead(): void {
    if (this.win) return;
    const { x, y } = this.geometry.center(this.path[this.path.length - 1]!);
    const { cell } = this.geometry;
    const color = this.stuck ? COLORS.orange : COLORS.charcoal;
    if (this.holding) {
      this.pen.disc(x, y, cell * 0.36, color, this.stuck ? 0.3 : 0.08);
      return;
    }
    const beat = this.still ? 0.5 : (Math.sin(this.clock / 420) + 1) / 2;
    this.pen.ring(x, y, cell * (0.27 + 0.06 * beat), Math.max(1, cell * 0.022), color, this.stuck ? 1 : 0.75 - 0.45 * beat);
  }

  private drawHint(): void {
    if (this.hint.length === 0) return;
    const { geometry, pen } = this;
    const points = [this.path[this.path.length - 1]!, ...this.hint].map((cell) => geometry.center(cell));
    const dash = geometry.cell / 8;
    const width = geometry.cell * BOARD_STYLE.line * 0.7;
    const drift = this.still ? 0 : (this.clock / 45) % (dash * 2);
    let offset = -drift;
    for (let i = 1; i < points.length; i++) {
      const from = points[i - 1]!;
      const to = points[i]!;
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      const at = (d: number): Point => ({ x: from.x + ((to.x - from.x) * d) / length, y: from.y + ((to.y - from.y) * d) / length });
      for (let d = -offset % (dash * 2); d < length; d += dash * 2) {
        const begin = Math.max(0, d);
        const finish = Math.min(length, d + dash);
        if (finish > begin) pen.line([at(begin), at(finish)], width, COLORS.sage);
      }
      offset += length;
    }
    const last = points[points.length - 1]!;
    pen.ring(last.x, last.y, geometry.cell * 0.3, width * 0.6, COLORS.sage);
  }

  private drawDemo(): void {
    if (!this.demo) return;
    const { route, age } = this.demo;
    const cycle = route.length * 260 + 1300;
    const t = age % cycle;
    const along = Math.min(Math.max(0, (t - 450) / 260), route.length - 1);
    const from = this.geometry.center(route[Math.floor(along)]!);
    const to = this.geometry.center(route[Math.min(route.length - 1, Math.floor(along) + 1)]!);
    const part = along % 1;
    const at = { x: from.x + (to.x - from.x) * part, y: from.y + (to.y - from.y) * part };
    const alpha = Math.min(1, t / 250, (cycle - t) / 350);
    const { cell } = this.geometry;
    this.pen.disc(at.x, at.y, cell * 0.33, mix(COLORS.sage, COLORS.ivory, 0.1), 0.5 * alpha);
    this.pen.ring(at.x, at.y, cell * 0.33, Math.max(1, cell * 0.02), COLORS.charcoal, 0.4 * alpha);
  }

  private advanceWin(win: WinRun, delta: number): void {
    win.age += delta;
    const t = Math.min(1, win.age / win.duration);
    const eased = t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2;
    const before = Math.floor(win.reached);
    win.reached = eased * (this.path.length - 1);
    for (let i = before + 1; i <= Math.floor(win.reached); i++) {
      this.pops.set(this.board.key(this.path[i]!), this.clock);
      win.onCell(i);
    }
    this.floor.setAlpha(1 - Math.min(1, Math.max(0, t - 0.25) / 0.6));

    if (t === 1 && !win.done) {
      win.done = true;
      const { x, y } = this.geometry.center(this.board.end);
      const { cell } = this.geometry;
      if (!this.still) {
        this.play(MOTION.winHold + 120, (k) => {
          this.pen.ring(x, y, cell * (0.24 + 0.75 * (1 - (1 - k) ** 3)), cell * 0.05 * (1 - k) + 0.5, COLORS.sage, 1 - k);
        });
      }
      win.onDone();
    }
  }
}
