import type { Point } from '../render/Pen';

export interface BoardPointerHandlers {
  /** A finger or mouse button went down. Return true to follow it. */
  down(at: Point): boolean;
  /** Every position since the last event, oldest first. */
  move(points: readonly Point[]): void;
  up(): void;
}

/**
 * Follows one finger with DOM Pointer Events, which cover touch, pen and mouse alike.
 * Coalesced events give the full track of a fast swipe, and pointer capture keeps the
 * drag alive when the finger slides off the board. Extra fingers are ignored.
 */
export class BoardPointer {
  private id: number | null = null;

  constructor(private readonly canvas: HTMLCanvasElement, private readonly handlers: BoardPointerHandlers) {
    canvas.addEventListener('pointerdown', this.onDown);
    canvas.addEventListener('pointermove', this.onMove);
    canvas.addEventListener('pointerup', this.onUp);
    canvas.addEventListener('pointercancel', this.onUp);
    canvas.addEventListener('lostpointercapture', this.onUp);
    window.addEventListener('blur', this.release);
  }

  destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.onDown);
    this.canvas.removeEventListener('pointermove', this.onMove);
    this.canvas.removeEventListener('pointerup', this.onUp);
    this.canvas.removeEventListener('pointercancel', this.onUp);
    this.canvas.removeEventListener('lostpointercapture', this.onUp);
    window.removeEventListener('blur', this.release);
    this.id = null;
  }

  private readonly onDown = (event: PointerEvent): void => {
    if (this.id !== null || event.button !== 0) return;
    const [at] = this.toCanvas([event]);
    if (!this.handlers.down(at!)) return;
    this.id = event.pointerId;
    try {
      this.canvas.setPointerCapture(event.pointerId);
    } catch {
      // Capture is a refinement. Without it the drag still works inside the canvas.
    }
  };

  private readonly onMove = (event: PointerEvent): void => {
    if (event.pointerId !== this.id) return;
    const track = event.getCoalescedEvents?.() ?? [];
    this.handlers.move(this.toCanvas(track.length > 0 ? track : [event]));
  };

  private readonly onUp = (event: PointerEvent): void => {
    if (event.pointerId === this.id) this.release();
  };

  private readonly release = (): void => {
    if (this.id === null) return;
    this.id = null;
    this.handlers.up();
  };

  private toCanvas(events: readonly PointerEvent[]): Point[] {
    const { left, top } = this.canvas.getBoundingClientRect();
    return events.map((event) => ({ x: event.clientX - left, y: event.clientY - top }));
  }
}
