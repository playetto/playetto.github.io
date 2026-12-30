import { DEFAULT_MAX, degrees } from '../core/TiltGame';
import { t } from '../i18n';
import { angleOf, inCup } from '../physics/simulate';
import { BOARD, type Hit, type PlankSpec, type Rest, type Run, type Scene, type Tilt } from '../physics/types';
import { ballBody, ballMark, cupArt, ghostArt, plankArt, sceneryArt, SHADING } from './art';

const calm = (): boolean => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
const FRAME = 1000 / 60;
const TO_DEGREES = 180 / Math.PI;

export interface BoardEvents {
  /** The player let go of a platform on a new notch. */
  onTilt(platform: number, to: number): void;
  /** The platform under the finger passed a notch. */
  onNotch?(): void;
  onHit?(hit: Hit): void;
}

interface Grip {
  readonly platform: number;
  readonly pointer: number | null;
  /** Angle of the finger around the pivot when it touched, in degrees. */
  readonly from: number;
  /** The notch the platform was on when it was touched. */
  readonly base: number;
  to: number;
}

/**
 * The board on the screen. It shows a board at rest or plays the recording of a run, and tells which
 * platform the player turns and how far. What follows from that is decided elsewhere.
 */
export class Board {
  readonly element = document.createElement('div');
  private readonly stage: HTMLElement;
  private readonly balls: { readonly piece: HTMLElement; readonly mark: SVGElement }[];
  private readonly planks: HTMLElement[];
  private readonly sliders: HTMLElement[];
  private readonly cups: SVGGElement[];
  private readonly guide: SVGSVGElement;
  private readonly resizing: ResizeObserver;
  private unit = 0;
  private rest: Rest;
  private grip: Grip | null = null;
  /** The run being shown. */
  private playing: { readonly stop: () => void } | null = null;
  private active = true;

  constructor(private readonly scene: Scene, rest: Rest, private readonly events: BoardEvents | null) {
    this.rest = rest;
    const { width, height } = BOARD;
    this.element.className = 'board';
    this.element.innerHTML = `<div class="stage"><svg class="scenery" viewBox="0 0 ${width * 100} ${height * 100}" aria-hidden="true"><defs>${SHADING}</defs>${sceneryArt(scene)}${scene.cups.map(({ x, y }) => `<g transform="translate(${x * 100} ${y * 100})"></g>`).join('')}</svg></div>`;
    this.stage = this.element.firstElementChild as HTMLElement;
    this.cups = [...this.stage.querySelectorAll<SVGGElement>('.scenery > g')].slice(-scene.cups.length);
    const piece = (className: string, inside: string): HTMLElement => {
      const element = document.createElement('div');
      element.className = `piece ${className}`;
      element.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${inside}</svg>`;
      this.stage.append(element);
      return element;
    };
    this.planks = [...scene.platforms.map((plank) => piece('platform', plankArt(plank, false))), ...(scene.seesaws ?? []).map((plank) => piece('seesaw', plankArt(plank, true)))];
    this.balls = scene.balls.map(({ kind = 'light' }) => {
      const element = piece(`ball ${kind}`, `${ballBody(kind)}<g>${ballMark(kind)}</g>`);
      return { piece: element, mark: element.querySelector('g')! };
    });
    this.stage.insertAdjacentHTML('beforeend', `<svg class="guide" viewBox="0 0 ${width * 100} ${height * 100}" aria-hidden="true"></svg>`);
    this.guide = this.stage.querySelector('.guide')!;
    this.sliders = events ? scene.platforms.map((plank, i) => this.buildSlider(plank, i)) : [];
    if (events) this.listen();
    else this.element.setAttribute('aria-hidden', 'true');
    this.resizing = new ResizeObserver(() => this.arrange());
    this.resizing.observe(this.element);
    this.show(rest);
  }

  destroy(): void {
    this.resizing.disconnect();
    this.playing?.stop();
  }

  /** Stops answering, once the level is over. */
  close(): void {
    this.active = false;
    this.drop();
  }

  /** Shows a board at rest, at once. */
  show(rest: Rest): void {
    this.playing?.stop();
    this.rest = rest;
    this.pose(new Float32Array([...rest.balls.flatMap(({ x, y, angle, lost }) => (lost ? [NaN, NaN, 0] : [x, y, angle])), ...rest.platforms.map(angleOf), ...rest.seesaws]));
    this.fillCups(rest);
    this.describeAll();
  }

  /** Plays a run as it was recorded. Resolves when everything lies still, or when it is cut short. */
  play(run: Run): Promise<void> {
    this.playing?.stop();
    this.suggest(null);
    // Whoever takes hold of a platform now finds it where it is going.
    this.rest = run.rest;
    this.describeAll();
    const { frames, hits } = run;
    return new Promise((resolve) => {
      let handle = 0;
      let next = 0;
      const start = performance.now();
      const stop = (): void => {
        cancelAnimationFrame(handle);
        this.playing = null;
        this.show(run.rest);
        resolve();
      };
      this.playing = { stop };
      const tick = (now: number): void => {
        const at = Math.max(0, now - start);
        const frame = Math.floor(at / FRAME);
        while (next < hits.length && hits[next]!.at * 1000 <= at) this.events?.onHit?.(hits[next++]!);
        if (frame >= frames.length - 1) {
          stop();
          return;
        }
        this.pose(frames[frame]!);
        handle = requestAnimationFrame(tick);
      };
      handle = requestAnimationFrame(tick);
    });
  }

  /** Goes to the end of the run at once. */
  finish(): void {
    this.playing?.stop();
  }

  /** Shows where one platform should go. */
  suggest(tilt: Tilt | null): void {
    this.stage.querySelectorAll('.wanted').forEach((plank) => plank.classList.remove('wanted'));
    this.guide.replaceChildren();
    if (!tilt) return;
    this.planks[tilt.platform]!.classList.add('wanted');
    this.drawGhost(tilt.platform, tilt.to, 'hinted');
  }

  /** Draws attention to the ends of a platform, for the very first tilt. */
  invite(platform: number): void {
    const plank = this.scene.platforms[platform]!;
    this.guide.innerHTML = [-1, 1].map((side) => `<circle class="invite" cx="${(plank.x + side * plank.half) * 100}" cy="${plank.y * 100}" r="46"/>`).join('');
  }

  private listen(): void {
    const { element } = this;
    // The browser would take a quick turn for a flick of its own, and ignore a tap on a button right after it.
    element.addEventListener('touchstart', (event) => event.preventDefault(), { passive: false });
    element.addEventListener('pointerdown', (event) => {
      if (!this.active || event.button !== 0 || this.grip) return;
      const at = this.locate(event);
      const platform = this.nearest(at);
      if (platform === null) return;
      element.setPointerCapture?.(event.pointerId);
      this.grip = { platform, pointer: event.pointerId, from: this.around(platform, at), base: this.rest.platforms[platform]!, to: this.rest.platforms[platform]! };
      this.planks[platform]!.classList.add('held');
    });
    element.addEventListener('pointermove', (event) => {
      if (!this.grip || event.pointerId !== this.grip.pointer) return;
      const { platform, from, base } = this.grip;
      let turn = this.around(platform, this.locate(event)) - from;
      if (turn > 180) turn -= 360;
      if (turn < -180) turn += 360;
      this.aim(base + Math.round(turn / degrees(1)));
    });
    element.addEventListener('pointerup', (event) => {
      if (event.pointerId === this.grip?.pointer) this.release();
    });
    element.addEventListener('pointercancel', (event) => {
      if (event.pointerId === this.grip?.pointer) this.drop();
    });
  }

  /** Points the held platform at a notch. The platform itself waits until it is let go. */
  private aim(notch: number): void {
    const { grip } = this;
    if (!grip) return;
    const max = this.scene.platforms[grip.platform]!.max ?? DEFAULT_MAX;
    const to = Math.max(-max, Math.min(max, notch));
    if (to === grip.to) return;
    // A new tilt starts from a board at rest.
    this.finish();
    grip.to = to;
    this.events!.onNotch?.();
    this.describe(this.sliders[grip.platform]!, to);
    this.guide.replaceChildren();
    if (to !== this.rest.platforms[grip.platform]) this.drawGhost(grip.platform, to, 'aimed');
  }

  private release(): void {
    const { grip } = this;
    this.drop();
    if (grip && grip.to !== this.rest.platforms[grip.platform]) this.events!.onTilt(grip.platform, grip.to);
  }

  private drop(): void {
    if (!this.grip) return;
    const { platform } = this.grip;
    this.grip = null;
    this.guide.replaceChildren();
    this.planks[platform]!.classList.remove('held');
    this.describe(this.sliders[platform]!, this.rest.platforms[platform]!);
  }

  private drawGhost(platform: number, to: number, className: string): void {
    const plank = this.scene.platforms[platform]!;
    const [now, then] = [degrees(this.rest.platforms[platform]!), degrees(to)];
    const turn = Math.sign(then - now);
    // The arrow is drawn at the end that goes down, above the plank or below it, where it is free.
    const side = turn > 0 ? 1 : -1;
    const reach = plank.half * 100 + 34;
    const point = (angle: number, r = reach): string => `${(side * r * Math.cos(angle / TO_DEGREES)).toFixed(1)} ${(side * r * Math.sin(angle / TO_DEGREES)).toFixed(1)}`;
    const label = point((now + then) / 2, reach + 46).split(' ');
    const x = plank.x * 100 + Number(label[0]);
    const outside = x < 45 || x > BOARD.width * 100 - 45;
    this.guide.innerHTML = `<g class="${className}" transform="translate(${plank.x * 100} ${plank.y * 100})"><g transform="rotate(${then})">${ghostArt(plank)}</g><path d="M${point(now)}A${reach} ${reach} 0 0 ${turn > 0 ? 1 : 0} ${point(then)}" class="arc"/><text x="${outside ? 0 : label[0]}" y="${outside ? -78 : Number(label[1]) + 14}">${Math.abs(then)}°</text></g>`;
  }

  /** Turns a platform with the keyboard: arrows aim, Enter lets go. */
  private buildSlider(plank: PlankSpec, platform: number): HTMLElement {
    const slider = document.createElement('div');
    const max = plank.max ?? DEFAULT_MAX;
    slider.className = 'slider';
    slider.tabIndex = 0;
    slider.dataset.platform = String(platform);
    slider.setAttribute('role', 'slider');
    slider.setAttribute('aria-label', t('platformLabel', { n: platform + 1 }));
    slider.setAttribute('aria-valuemin', String(-degrees(max)));
    slider.setAttribute('aria-valuemax', String(degrees(max)));
    slider.addEventListener('keydown', (event) => {
      if (!this.active || event.ctrlKey || event.metaKey || event.altKey) return;
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1, PageDown: 5, PageUp: -5 }[event.key];
      if (step) {
        this.grip ??= { platform, pointer: null, from: 0, base: 0, to: this.rest.platforms[platform]! };
        this.aim(this.grip.to + step);
      } else if (event.key === 'Enter' || event.key === ' ') this.release();
      else if (event.key === 'Escape') this.drop();
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
    slider.addEventListener('blur', () => this.grip?.pointer === null && this.drop());
    this.stage.append(slider);
    return slider;
  }

  private describeAll(): void {
    this.sliders.forEach((slider, i) => i !== this.grip?.platform && this.describe(slider, this.rest.platforms[i]!));
  }

  private describe(slider: HTMLElement, notch: number): void {
    slider.setAttribute('aria-valuenow', String(degrees(notch)));
    slider.setAttribute('aria-valuetext', notch === 0 ? t('level') : t(notch > 0 ? 'downRight' : 'downLeft', { n: Math.abs(degrees(notch)) }));
  }

  private locate(event: PointerEvent): { x: number; y: number } {
    const { left, top } = this.stage.getBoundingClientRect();
    return { x: (event.clientX - left) / this.unit, y: (event.clientY - top) / this.unit };
  }

  private around(platform: number, at: { x: number; y: number }): number {
    const { x, y } = this.scene.platforms[platform]!;
    return Math.atan2(at.y - y, at.x - x) * TO_DEGREES;
  }

  /** The platform under the finger, or close enough to it. */
  private nearest(at: { x: number; y: number }): number | null {
    const reach = Math.max(0.75, 34 / this.unit);
    let best: number | null = null;
    let least = reach;
    this.scene.platforms.forEach(({ x, y, half }, i) => {
      const angle = angleOf(this.rest.platforms[i]!);
      const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
      const along = Math.max(-half, Math.min(half, (at.x - x) * ux + (at.y - y) * uy));
      const distance = Math.hypot(at.x - x - along * ux, at.y - y - along * uy);
      // Right on the pivot there is no direction to pull in.
      if (distance < least && Math.hypot(at.x - x, at.y - y) > 0.25) [best, least] = [i, distance];
    });
    return best;
  }

  private arrange(): void {
    const { clientWidth, clientHeight } = this.element;
    if (clientWidth === 0 || clientHeight === 0) return;
    // A little air at the sides, so that no cup touches the edge of the screen.
    this.unit = Math.min((clientWidth - 12) / BOARD.width, clientHeight / BOARD.height, 62);
    this.stage.style.width = `${this.unit * BOARD.width}px`;
    this.stage.style.height = `${this.unit * BOARD.height}px`;
    this.element.style.setProperty('--unit', `${this.unit}px`);
    this.scene.platforms.forEach(({ x, y, half }, i) => {
      const slider = this.sliders[i];
      if (slider) Object.assign(slider.style, { left: `${(x - half) * this.unit}px`, top: `${(y - 0.4) * this.unit}px`, width: `${half * 2 * this.unit}px`, height: `${0.8 * this.unit}px` });
    });
    if (!this.playing) this.show(this.rest);
  }

  /** Puts every piece where a frame says. */
  private pose(frame: Float32Array): void {
    const { unit } = this;
    this.balls.forEach(({ piece, mark }, i) => {
      const [x, y, angle] = [frame[i * 3]!, frame[i * 3 + 1]!, frame[i * 3 + 2]!];
      const gone = Number.isNaN(x);
      piece.classList.toggle('gone', gone);
      if (gone) return;
      piece.style.transform = `translate(${(x * unit).toFixed(2)}px, ${(y * unit).toFixed(2)}px)`;
      mark.setAttribute('transform', `rotate(${(angle * TO_DEGREES).toFixed(1)})`);
    });
    [...this.scene.platforms, ...(this.scene.seesaws ?? [])].forEach(({ x, y }, i) => {
      this.planks[i]!.style.transform = `translate(${x * unit}px, ${y * unit}px) rotate(${(frame[this.balls.length * 3 + i]! * TO_DEGREES).toFixed(2)}deg)`;
    });
  }

  private fillCups(rest: Rest): void {
    this.scene.cups.forEach((goal, i) => {
      const full = rest.balls.some((ball) => !ball.lost && inCup(ball, goal));
      const cup = this.cups[i]!;
      if (cup.dataset.full === String(full)) return;
      cup.innerHTML = cupArt(full);
      if (full && cup.dataset.full === 'false' && !calm()) cup.animate([{ opacity: 0.4 }, { opacity: 1 }], { duration: 260 });
      cup.dataset.full = String(full);
    });
  }
}

