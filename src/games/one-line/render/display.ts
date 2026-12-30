import Phaser from 'phaser';

/** The area a scene lays itself out in, in CSS pixels: a portrait column inside the safe area. */
export interface Stage {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** Size factor against a 390 x 760 phone. */
  readonly s: number;
}

export const pixelRatio = (): number => Phaser.Math.Clamp(window.devicePixelRatio || 1, 1, 3);

export function measureStage(): Stage {
  const probe = getComputedStyle(document.getElementById('safe-area')!);
  const [top, right, bottom, left] = [probe.paddingTop, probe.paddingRight, probe.paddingBottom, probe.paddingLeft].map(
    (value) => parseFloat(value) || 0,
  ) as [number, number, number, number];

  const h = window.innerHeight - top - bottom;
  const room = window.innerWidth - left - right;
  const w = Math.min(room, Math.max(300, h * 0.66), 560);
  return {
    x: left + (room - w) / 2,
    y: top,
    w,
    h,
    s: Phaser.Math.Clamp(Math.min(w / 390, h / 740), 0.76, 1.35),
  };
}

/** The canvas is rendered at device resolution and scaled down, so hairlines and type stay sharp. */
export function displayConfig(): { width: number; height: number; zoom: number } {
  const ratio = pixelRatio();
  return {
    width: Math.round(window.innerWidth * ratio),
    height: Math.round(window.innerHeight * ratio),
    zoom: 1 / ratio,
  };
}

/** Follows the window's size. Returns a function that stops it. */
export function keepDisplaySized(game: Phaser.Game): () => void {
  let pending = 0;
  const resize = (): void => {
    cancelAnimationFrame(pending);
    pending = requestAnimationFrame(() => {
      const { width, height, zoom } = displayConfig();
      game.scale.setZoom(zoom);
      game.scale.resize(width, height);
    });
  };
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', resize);
  return () => {
    cancelAnimationFrame(pending);
    window.removeEventListener('resize', resize);
    window.removeEventListener('orientationchange', resize);
  };
}
