import { type Board as BoardSpec, type Move, OUT, type Position, reachOf, settle, SIZE, targetOf } from '../core/rules';
import { t } from '../i18n';
import { blockArt, FRAME, LANE, plateArt, U } from './art';

const calm = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** How long a block takes into its cell after it is let go, and how long over a whole move, in milliseconds. */
export const SNAP = 120;
const SLIDE = 190;
const LEAVE = 420;
/** How far a block gives when it is pushed against something, in cells. Less than the gap between two blocks. */
const GIVE = 0.045;

export interface BoardEvents {
  /** The player let go of a block on another cell. */
  onMove(block: number, to: number): void;
  onGrab?(): void;
  /** The block under the finger ran into something. */
  onBump?(): void;
}

interface Grip {
  readonly block: number;
  /** Null when the keyboard holds it. */
  readonly pointer: number | null;
  /** Where the finger was when it touched, along the line of the block, in pixels. */
  readonly from: number;
  readonly reach: { readonly min: number; readonly max: number };
  /** Where the block is shown, in cells. */
  along: number;
  bumped: -1 | 0 | 1;
}

/**
 * The board on the screen. It lets the player slide blocks as far as they can go, and says which block was
 * put where. The positions themselves belong to the game: this only ever shows what it is given.
 */
export class Board {
  readonly element = document.createElement('div');
  private readonly stage: HTMLElement;
  private readonly pieces: HTMLElement[];
  private readonly goal: HTMLElement;
  private readonly resizing: ResizeObserver;
  private unit = 0;
  private position: Position;
  private grip: Grip | null = null;
  private active = true;

  constructor(private readonly spec: BoardSpec, position: Position, private readonly events: BoardEvents) {
    this.position = position;
    const all = SIZE * U;
    this.element.className = 'board';
    this.element.setAttribute('role', 'group');
    this.element.setAttribute('aria-label', t('boardLabel'));
    this.element.innerHTML = `<div class="stage"><svg class="plate" viewBox="0 0 ${all} ${all}" aria-hidden="true">${plateArt(targetOf(spec))}</svg><div class="goal" hidden></div></div>`;
    this.stage = this.element.firstElementChild as HTMLElement;
    this.goal = this.stage.querySelector('.goal')!;
    this.pieces = spec.blocks.map((_, i) => this.buildPiece(i));
    this.listen();
    this.resizing = new ResizeObserver(() => this.arrange());
    this.resizing.observe(this.element);
    this.pieces.forEach((_, i) => this.describe(i, position[i]!));
  }

  destroy(): void {
    this.resizing.disconnect();
    this.active = false;
    this.grip = null;
  }

  /** Shows a move that the game has made. Resolves when the block has come to rest. */
  async move({ block, to }: Pick<Move, 'block' | 'to'>, position: Position, time = SLIDE): Promise<void> {
    this.drop();
    this.position = position;
    this.suggest(null);
    this.describe(block, to);
    const leaving = to === OUT;
    if (leaving) this.active = false;
    await this.slide(block, leaving ? SIZE + 2.2 : to, leaving ? LEAVE : time, leaving);
  }

  /** Shows a position at once, as after a restart. */
  show(position: Position): void {
    this.drop();
    this.position = position;
    this.suggest(null);
    this.pieces.forEach((piece, i) => {
      piece.getAnimations().forEach((animation) => animation.cancel());
      this.place(i, position[i]!);
      this.describe(i, position[i]!);
    });
    if (!calm()) this.stage.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' });
  }

  /** Marks a block and the place it should go to. */
  suggest(move: Move | null): void {
    this.stage.querySelector('.wanted')?.classList.remove('wanted');
    this.goal.hidden = true;
    if (!move) return;
    this.pieces[move.block]!.classList.add('wanted');
    const { horizontal, line, length } = this.spec.blocks[move.block]!;
    // On its way out, the target is shown in the doorway.
    const at = move.to === OUT ? SIZE - length + 0.35 : move.to;
    Object.assign(this.goal.style, horizontal ? box(at, line, length, 1) : box(line, at, 1, length));
    this.goal.hidden = false;
  }

  /** Lets go of whatever is held, without a move. */
  drop(): void {
    const { grip } = this;
    if (!grip) return;
    this.grip = null;
    this.pieces[grip.block]!.classList.remove('held');
    this.describe(grip.block, this.position[grip.block]!);
    void this.slide(grip.block, this.position[grip.block]!, SNAP);
  }

  piece = (block: number): HTMLElement => this.pieces[block]!;

  private buildPiece(index: number): HTMLElement {
    const block = this.spec.blocks[index]!;
    const { horizontal, length } = block;
    const [w, h] = horizontal ? [length, 1] : [1, length];
    const piece = document.createElement('div');
    piece.className = `block${index === 0 ? ' target' : ''}`;
    piece.dataset.block = block.id;
    piece.tabIndex = 0;
    piece.setAttribute('role', 'slider');
    piece.setAttribute('aria-orientation', horizontal ? 'horizontal' : 'vertical');
    piece.setAttribute('aria-label', index === 0 ? t('targetLabel') : t(horizontal ? 'wideLabel' : 'tallLabel', { n: index, cells: length }));
    piece.style.width = `calc(var(--unit) * ${w})`;
    piece.style.height = `calc(var(--unit) * ${h})`;
    piece.innerHTML = `<i></i><svg viewBox="0 0 ${w * U} ${h * U}" aria-hidden="true">${blockArt(block, index === 0)}</svg>`;
    piece.addEventListener('keydown', (event) => this.onKey(event, index));
    piece.addEventListener('blur', () => this.grip?.pointer === null && this.drop());
    this.stage.append(piece);
    return piece;
  }

  private listen(): void {
    const { element } = this;
    // The browser would take a quick slide for a flick of its own, and ignore a tap on a button right after it.
    element.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
    element.addEventListener('pointerdown', (event) => {
      // One finger at a time: a second one is ignored until the first has let go.
      if (!this.active || event.button !== 0 || this.grip?.pointer != null) return;
      // What is touched is what is seen, even while it is still on its way.
      const block = this.pieces.indexOf((event.target as Element).closest<HTMLElement>('.block')!);
      if (block < 0) return;
      this.drop();
      element.setPointerCapture?.(event.pointerId);
      this.hold(block, event.pointerId, this.alongOf(event, block));
      this.events.onGrab?.();
    });
    element.addEventListener('pointermove', (event) => {
      const { grip } = this;
      if (!grip || event.pointerId !== grip.pointer) return;
      this.pull(this.position[grip.block]! + (this.alongOf(event, grip.block) - grip.from) / this.unit);
    });
    element.addEventListener('pointerup', (event) => {
      if (event.pointerId === this.grip?.pointer) this.release();
    });
    element.addEventListener('pointercancel', (event) => {
      if (event.pointerId === this.grip?.pointer) this.drop();
    });
  }

  private hold(block: number, pointer: number | null, from: number): void {
    // Everything still on its way arrives now, so what is seen and what is free are the same.
    for (const piece of this.pieces) piece.getAnimations().forEach((animation) => animation.finish());
    this.grip = { block, pointer, from, reach: reachOf(this.spec, this.position, block), along: this.position[block]!, bumped: 0 };
    this.pieces[block]!.classList.add('held');
  }

  /** Pulls the held block towards a place. It stops at whatever is in the way. */
  private pull(along: number): void {
    const { grip } = this;
    if (!grip) return;
    const { min, max } = grip.reach;
    const side = along < min ? -1 : along > max ? 1 : 0;
    if (side !== 0 && side !== grip.bumped) this.events.onBump?.();
    grip.bumped = side;
    const past = side < 0 ? min - along : along - max;
    grip.along = side === 0 ? along : (side < 0 ? min : max) + side * Math.min(GIVE, past * 0.12);
    this.place(grip.block, grip.along);
    this.describe(grip.block, settle(grip.block, grip.along, grip.reach));
  }

  /** The finger is up: the block goes to the nearest cell. Only another cell than before is a move. */
  private release(): void {
    const { grip } = this;
    if (!grip) return;
    const to = settle(grip.block, grip.along, grip.reach);
    if (to === this.position[grip.block]) {
      this.drop();
      return;
    }
    this.grip = null;
    this.pieces[grip.block]!.classList.remove('held');
    this.events.onMove(grip.block, to);
  }

  /** Arrows slide the block, Enter puts it down, Escape puts it back. */
  private onKey(event: KeyboardEvent, block: number): void {
    if (!this.active || event.ctrlKey || event.metaKey || event.altKey || (this.grip && this.grip.pointer !== null)) return;
    const { horizontal } = this.spec.blocks[block]!;
    const step = (horizontal ? { ArrowLeft: -1, ArrowRight: 1 } : { ArrowUp: -1, ArrowDown: 1 })[event.key as 'ArrowLeft'];
    if (step) {
      if (this.grip?.block !== block) this.hold(block, null, 0);
      const { along, reach } = this.grip!;
      this.pull(settle(block, along, reach) + step);
    } else if (event.key === 'Enter' || event.key === ' ') this.release();
    else if (event.key === 'Escape') this.drop();
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  private describe(block: number, at: number): void {
    const piece = this.pieces[block];
    if (!piece) return;
    const { horizontal, length } = this.spec.blocks[block]!;
    piece.setAttribute('aria-valuemin', '1');
    piece.setAttribute('aria-valuemax', String(block === 0 ? SIZE + 1 : SIZE - length + 1));
    piece.setAttribute('aria-valuenow', String(at + 1));
    piece.setAttribute('aria-valuetext', at === OUT ? t('atExit') : t(horizontal ? 'inColumn' : 'inRow', { n: at + 1 }));
  }

  /** Where the finger is along the line of a block, in pixels. */
  private alongOf(event: PointerEvent, block: number): number {
    return this.spec.blocks[block]!.horizontal ? event.clientX : event.clientY;
  }

  private arrange(): void {
    const { clientHeight } = this.element;
    const { paddingLeft, paddingRight } = getComputedStyle(this.element);
    const clientWidth = this.element.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight);
    if (!(clientWidth > 0) || clientHeight === 0) return;
    const [before, after, height] = [(FRAME + 5) / U, (FRAME + LANE) / U, (FRAME * 2 + 12) / U];
    this.unit = Math.floor(Math.min(clientWidth / (SIZE + before + after), clientHeight / (SIZE + height), 92) * 2) / 2;
    this.stage.style.width = this.stage.style.height = `${this.unit * SIZE}px`;
    // The way out needs more room than the frame opposite, so the board stands a little to the left.
    this.stage.style.marginRight = `${(after - before) * this.unit}px`;
    this.element.style.setProperty('--unit', `${this.unit}px`);
    this.pieces.forEach((_, i) => this.place(i, this.grip?.block === i ? this.grip.along : this.position[i]!));
  }

  /** The place on the screen for a place on the line. */
  private transform(block: number, along: number): string {
    const { horizontal, line } = this.spec.blocks[block]!;
    const [x, y] = horizontal ? [along, line] : [line, along];
    return `translate(${(x * this.unit).toFixed(2)}px, ${(y * this.unit).toFixed(2)}px)`;
  }

  private place(block: number, along: number): void {
    this.pieces[block]!.style.transform = this.transform(block, along);
  }

  /** From where it is seen now to its place. */
  private async slide(block: number, to: number, time: number, leaving = false): Promise<void> {
    const piece = this.pieces[block]!;
    const from = getComputedStyle(piece).transform;
    piece.getAnimations().forEach((animation) => animation.cancel());
    this.place(block, to);
    if (calm() || from === 'none') return;
    const fade = leaving ? [{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }] : [];
    if (leaving) piece.animate(fade, { duration: time, fill: 'forwards' });
    const animation = piece.animate([{ transform: from }, { transform: this.transform(block, to) }], { duration: time, easing: leaving ? 'cubic-bezier(.5, 0, .7, 1)' : 'cubic-bezier(.2, .7, .3, 1)' });
    await animation.finished.catch(() => undefined);
  }
}

const box = (x: number, y: number, w: number, h: number): Record<string, string> => ({ left: `calc(var(--unit) * ${x})`, top: `calc(var(--unit) * ${y})`, width: `calc(var(--unit) * ${w})`, height: `calc(var(--unit) * ${h})` });
