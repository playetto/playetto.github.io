import { applyMove, isComplete, topOf, type Move, type Position } from '../core/rules';
import { colourName, t } from '../i18n';
import { ballArt, BALL_SHADING, GLASS_BACK, GLASS_FRONT, stopperArt } from './art';
import { GLASS_HEIGHT, layoutBoard, LIFTED, slotCentre, TUBE, type BoardLayout } from './layout';

/** Milliseconds. */
const MOTION = { shortest: 230, longest: 420, perPixel: 0.42, seal: 300, restart: 320 };

const calm = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const svg = (viewBox: string, className: string, inside: string): string => `<svg class="${className}" viewBox="${viewBox}" aria-hidden="true">${inside}</svg>`;
const HALF = (TUBE.bore * 100) / 2 + 12;
const GLASS_BOX = `${-HALF} -30 ${HALF * 2} ${GLASS_HEIGHT * 100 + 46}`;

interface TubeView {
  readonly root: HTMLElement;
  readonly rise: HTMLElement;
  readonly touch: HTMLButtonElement;
  /** From the bottom up, like the tube itself. */
  readonly balls: HTMLElement[];
  readonly stopper: HTMLElement;
}

/**
 * The tubes on the screen. It is told what happened and shows it. It never decides anything: the
 * position it shows is always the one it was given, and motion only bridges the way there.
 */
export class Board {
  readonly element = document.createElement('div');
  private readonly tubes: TubeView[];
  private position: Position;
  private layout: BoardLayout = { ball: 0, column: 0, places: [] };
  private readonly resizing: ResizeObserver;
  /** What is still on its way, and where to. */
  private flight: { readonly to: number; readonly end: () => void } | null = null;
  private selected: number | null = null;

  constructor(start: Position, private readonly marks: boolean, onTap: (tube: number) => void) {
    this.position = start;
    this.element.className = 'board';
    this.element.setAttribute('role', 'group');
    this.element.setAttribute('aria-label', t('boardLabel'));
    this.element.innerHTML = `<svg width="0" height="0" aria-hidden="true" class="shading"><defs>${BALL_SHADING}</defs></svg>`;
    this.tubes = start.map((_, i) => this.buildTube(i, onTap));
    this.fill();
    this.resizing = new ResizeObserver(() => this.arrange());
    this.resizing.observe(this.element);
  }

  destroy(): void {
    this.resizing.disconnect();
    this.finish();
  }

  /** The tube a ball is falling into right now. */
  get landingIn(): number | null {
    return this.flight?.to ?? null;
  }

  /** Raises a tube and lifts its top ball out of the glass, or puts the raised one down. */
  select(tube: number | null): void {
    this.selected = tube;
    this.tubes.forEach((view, i) => {
      view.root.classList.toggle('selected', i === tube);
      view.touch.setAttribute('aria-pressed', String(i === tube));
    });
    this.settle();
  }

  /** Shows one ball going from tube to tube. Resolves when it has landed. Returns its time in the air at once. */
  move({ from, to }: Move): { readonly time: number; readonly landed: Promise<void> } {
    this.finish();
    const ball = this.tubes[from]!.balls.at(-1)!;
    const before = ball.getBoundingClientRect();
    this.position = applyMove(this.position, { from, to });
    this.tubes[from]!.balls.pop();
    this.tubes[to]!.balls.push(ball);
    this.select(null);
    this.place(ball, to, this.tubes[to]!.balls.length - 1);
    this.tubes[to]!.stopper.before(ball);
    this.describe();
    this.seal();
    if (calm() || this.layout.ball === 0) return { time: 0, landed: Promise.resolve() };

    const { x, y } = this.layout.places[to]!;
    const area = this.element.getBoundingClientRect();
    const start = { x: before.left + before.width / 2 - area.left - x, y: before.top + before.height / 2 - area.top - y };
    const mouth = this.layout.places[from]!.y - y + LIFTED * this.layout.ball;
    const { frames, time, touchdown } = this.flightPath(start, Math.min(mouth, start.y), to);
    const view = this.tubes[to]!;
    view.root.classList.add('receiving');
    const motion = ball.animate(frames, { duration: time });

    let done = (): void => undefined;
    const landed = new Promise<void>((resolve) => (done = resolve));
    const end = (): void => {
      if (this.flight?.end !== end) return;
      this.flight = null;
      motion.cancel();
      view.root.classList.remove('receiving');
      if (isComplete(this.position[to]!)) this.celebrate(to);
      done();
    };
    this.flight = { to, end };
    motion.finished.then(end, () => undefined);
    return { time: (time * touchdown) / 1000, landed };
  }

  /** Lands whatever is in the air at once, so the next move starts from a board at rest. */
  finish(): void {
    this.flight?.end();
  }

  /** All balls glide back to where they started. `undone` lists the moves to take back, latest first. */
  restart(undone: readonly Move[]): void {
    this.finish();
    const balls = this.tubes.flatMap(({ balls }) => balls);
    const before = new Map(balls.map((ball) => [ball, ball.getBoundingClientRect()]));
    for (const { from, to } of undone) {
      this.position = applyMove(this.position, { from: to, to: from });
      const ball = this.tubes[to]!.balls.pop()!;
      this.tubes[from]!.balls.push(ball);
      this.tubes[from]!.stopper.before(ball);
    }
    this.select(null);
    this.describe();
    this.seal();
    if (calm()) return;
    for (const [ball, was] of before) {
      const now = ball.getBoundingClientRect();
      if (Math.abs(was.left - now.left) + Math.abs(was.top - now.top) < 1) continue;
      ball.animate([{ translate: `${was.left - now.left}px ${was.top - now.top}px` }, { translate: '0 0' }], { duration: MOTION.restart, easing: 'cubic-bezier(.3,0,.2,1)' });
    }
  }

  /** A short shake: this ball does not go in there. */
  refuse(tube: number): void {
    const { root, rise } = this.tubes[tube]!;
    root.classList.add('refused');
    const shake = rise.animate([0, -6, 5, -3, 2, 0].map((x) => ({ translate: `${x}px 0` })), { duration: calm() ? 1 : 260 });
    setTimeout(() => root.classList.remove('refused'), 420);
    shake.finished.catch(() => undefined);
  }

  /** Points out one move: the ball to take, and the place where it goes. */
  suggest(move: Move | null): void {
    this.element.querySelectorAll('.goal').forEach((goal) => goal.remove());
    this.element.querySelectorAll('.wanted').forEach((ball) => ball.classList.remove('wanted'));
    if (!move) return;
    this.tubes[move.from]!.balls.at(-1)!.classList.add('wanted');
    const goal = document.createElement('div');
    goal.className = 'goal';
    this.place(goal, move.to, this.position[move.to]!.length);
    this.tubes[move.to]!.rise.append(goal);
  }

  /** Every finished tube nods in turn. Resolves when they are done. */
  async cheer(): Promise<void> {
    this.finish();
    const full = this.tubes.filter((_, i) => this.position[i]!.length > 0);
    if (calm()) return;
    await Promise.allSettled(
      full.map(({ rise }, i) => rise.animate([{ translate: '0 0' }, { translate: '0 -14px', easing: 'cubic-bezier(.4,0,.6,1)' }, { translate: '0 0' }], { duration: 380, delay: 140 + i * 70, easing: 'cubic-bezier(.3,0,.3,1)' }).finished),
    );
  }

  /** Where a tube can be touched, for the keyboard and for tests. */
  button(tube: number): HTMLButtonElement {
    return this.tubes[tube]!.touch;
  }

  private buildTube(index: number, onTap: (tube: number) => void): TubeView {
    const root = document.createElement('div');
    root.className = 'tube';
    root.innerHTML = `<div class="rise">${svg(GLASS_BOX, 'glass', GLASS_BACK)}<div class="stopper"></div>${svg(GLASS_BOX, 'glass', GLASS_FRONT)}</div>`;
    const touch = document.createElement('button');
    touch.type = 'button';
    touch.className = 'touch';
    touch.dataset.tube = String(index);
    // On the way down, so the ball answers the finger at once. The keyboard sends a click without a pointer.
    touch.addEventListener('pointerdown', (event) => event.button === 0 && onTap(index));
    touch.addEventListener('click', (event) => event.detail === 0 && onTap(index));
    this.element.append(root, touch);
    return { root, rise: root.querySelector('.rise')!, touch, balls: [], stopper: root.querySelector('.stopper')! };
  }

  private fill(): void {
    this.position.forEach((tube, i) => {
      const view = this.tubes[i]!;
      for (const colour of tube) {
        const ball = document.createElement('div');
        ball.className = 'ball';
        ball.innerHTML = svg('-50 -50 100 100', '', ballArt(colour, this.marks));
        view.stopper.before(ball);
        view.balls.push(ball);
      }
    });
    this.describe();
    this.seal();
  }

  /** Puts everything in its place for the size of the window. */
  private arrange(): void {
    const { clientWidth, clientHeight } = this.element;
    if (clientWidth === 0 || clientHeight === 0) return;
    this.finish();
    this.layout = layoutBoard(this.tubes.length, clientWidth, clientHeight);
    const { ball, column, places } = this.layout;
    this.element.style.setProperty('--ball', `${ball}px`);
    this.tubes.forEach(({ root, touch }, i) => {
      const { x, y } = places[i]!;
      root.style.transform = `translate(${x}px, ${y}px)`;
      Object.assign(touch.style, {
        left: `${x - column / 2}px`,
        top: `${y - TUBE.above * ball}px`,
        width: `${column}px`,
        height: `${(TUBE.above + GLASS_HEIGHT) * ball + 8}px`,
      });
    });
    this.settle();
  }

  private settle(): void {
    this.tubes.forEach(({ balls }, tube) => balls.forEach((ball, slot) => this.place(ball, tube, slot)));
  }

  private place(ball: HTMLElement, tube: number, slot: number): void {
    const lifted = tube === this.selected && slot === this.tubes[tube]!.balls.length - 1;
    ball.style.setProperty('--y', String(lifted ? LIFTED : slotCentre(slot)));
  }

  /** Stoppers on every finished tube, except one that is being opened. */
  private seal(): void {
    this.tubes.forEach(({ root, stopper }, i) => {
      const complete = isComplete(this.position[i]!);
      if (complete && !root.classList.contains('complete')) stopper.innerHTML = svg(GLASS_BOX, 'glass', stopperArt(this.position[i]![0]!));
      root.classList.toggle('complete', complete);
    });
  }

  /** The stopper drops in, and a light runs up through the four balls. */
  private celebrate(tube: number): void {
    const { stopper, balls } = this.tubes[tube]!;
    if (calm()) return;
    stopper.animate([{ translate: `0 ${-0.7 * this.layout.ball}px`, opacity: 0 }, { translate: '0 0', opacity: 1, offset: 0.6 }, { translate: `0 ${-0.05 * this.layout.ball}px`, offset: 0.8 }, { translate: '0 0' }], { duration: MOTION.seal, easing: 'cubic-bezier(.4,0,.6,1)' });
    balls.forEach((ball, i) => ball.firstElementChild!.animate([{ scale: '1', filter: 'none' }, { scale: '1.05', filter: 'brightness(1.1)' }, { scale: '1', filter: 'none' }], { duration: 260, delay: 90 + i * 55, easing: 'ease-in-out' }));
  }

  private describe(): void {
    this.position.forEach((tube, i) => {
      const n = i + 1;
      const label = tube.length === 0 ? t('tubeEmpty', { n }) : isComplete(tube) ? t('tubeDone', { n, color: colourName(tube[0]!) }) : t('tubeHolds', { n, colors: [...tube].reverse().map(colourName).join(', '), top: colourName(topOf(tube)!) });
      this.tubes[i]!.touch.setAttribute('aria-label', label);
    });
  }

  /**
   * Out of the glass, over in an arc, and down into the other tube, with one small bounce. All in pixels
   * from the mouth of the tube it lands in. `touchdown` is the share of the time until it first lands.
   */
  private flightPath(start: { x: number; y: number }, mouth: number, to: number) {
    const d = this.layout.ball;
    const over = { x: 0, y: LIFTED * d };
    const end = { x: 0, y: slotCentre(this.position[to]!.length - 1) * d };
    // Up over the start, across, and down over the goal, without leaving the board at the top.
    const ceiling = d * 0.3 - this.layout.places[to]!.y;
    const peak = Math.max(ceiling, Math.min(mouth, over.y) - d * 0.55 - Math.abs(start.x) * 0.14);
    const points: { x: number; y: number }[] = [start];
    if (start.y > mouth + 1) points.push({ x: start.x, y: mouth });
    for (let i = 1; i <= 14; i++) {
      const s = i / 14;
      const [a, b, c, e] = [(1 - s) ** 3, 3 * s * (1 - s) ** 2, 3 * s ** 2 * (1 - s), s ** 3];
      points.push({ x: (a + b) * start.x + (c + e) * over.x, y: a * mouth + (b + c) * peak + e * over.y });
    }
    points.push(end);

    const lengths = points.map((point, i) => (i === 0 ? 0 : Math.hypot(point.x - points[i - 1]!.x, point.y - points[i - 1]!.y)));
    const total = lengths.reduce((sum, length) => sum + length, 0);
    const time = Math.min(MOTION.longest, Math.max(MOTION.shortest, 150 + total * MOTION.perPixel));
    const touchdown = 0.82;
    const at = ({ x, y }: { x: number; y: number }): string => `translate(-50%, -50%) translate(${x.toFixed(2)}px, ${y.toFixed(2)}px)`;
    let along = 0;
    const frames: Keyframe[] = points.map((point, i) => {
      along += lengths[i]!;
      // Leaves gently and arrives at speed, the way a ball falls.
      return { transform: at(point), offset: Math.min(1, along / total) ** 0.8 * touchdown };
    });
    frames.push({ transform: at({ x: 0, y: end.y - d * 0.07 }), offset: 0.91, easing: 'ease-in' }, { transform: at(end), offset: 1 });
    return { frames, time, touchdown };
  }
}
