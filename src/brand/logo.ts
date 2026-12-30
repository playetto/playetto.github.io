import { LOCKUP, SYMBOL, WORDMARK, type Part } from './geometry';
import { BRAND_NAME, COLORS } from './tokens';

/**
 * light     on ivory and other pale grounds
 * dark      on charcoal
 * charcoal  one colour, for grounds in a brand colour, where a module would disappear
 * ivory     one colour, for dark photographs and prints
 * outline   the symbol only: a place that is still empty
 */
export type Tone = 'light' | 'dark' | 'charcoal' | 'ivory' | 'outline';

/** primary: symbol and wordmark. symbol: where space is short or the name is already there. wordmark: beside the symbol only. */
export type Variant = 'primary' | 'symbol' | 'wordmark';

const PARTS: readonly Part[] = ['circle', 'butter', 'sage', 'terracotta'];

export function inkOf(tone: Tone): string {
  return tone === 'dark' || tone === 'ivory' ? COLORS.ivory : COLORS.charcoal;
}

export function colorOf(part: Part, tone: Tone): string {
  return part === 'circle' || tone === 'charcoal' || tone === 'ivory' ? inkOf(tone) : COLORS[part];
}

function symbolMarkup(tone: Tone): string {
  return PARTS.map((part) =>
    tone === 'outline'
      ? `<path class="${part}" d="${SYMBOL.parts[part]}" fill="none" stroke="${COLORS.charcoal}" stroke-width="5"/>`
      : `<path class="${part}" d="${SYMBOL.parts[part]}" fill="${colorOf(part, tone)}"/>`,
  ).join('');
}

function wordmarkMarkup(tone: Tone, x = 0, y = 0): string {
  const letters = WORDMARK.letters.map((letter) => `<path transform="translate(${x + letter.x} ${y})" d="${letter.path}"/>`).join('');
  return `<g fill="${inkOf(tone)}" fill-rule="evenodd">${letters}</g>`;
}

/** Room for the round shapes that reach just past the edges, as they should. */
const BLEED = 6;

/** The logo as SVG markup. It scales to whatever height it is given. Pass `label: false` when the name is written beside it. */
export function logo(variant: Variant, tone: Tone = 'light', { label = true, className = '' } = {}): string {
  const size = { primary: LOCKUP, symbol: SYMBOL, wordmark: WORDMARK }[variant];
  const inside = {
    primary: () => symbolMarkup(tone) + wordmarkMarkup(tone, LOCKUP.wordmark.x, LOCKUP.wordmark.y),
    symbol: () => symbolMarkup(tone),
    wordmark: () => wordmarkMarkup(tone),
  }[variant]();
  const name = label ? `role="img" aria-label="${BRAND_NAME}"` : 'aria-hidden="true"';
  return `<svg xmlns="http://www.w3.org/2000/svg" class="logo ${variant}${className && ` ${className}`}" viewBox="${-BLEED} ${-BLEED} ${size.width + BLEED * 2} ${size.height + BLEED * 2}" ${name}>${inside}</svg>`;
}

/** The app icon: the symbol on a square ground, inside the circle that every system keeps when it crops. */
export function appIcon(tone: 'light' | 'dark' = 'light', { rounded = false } = {}): string {
  const side = 1024;
  const scale = (side * 0.56) / SYMBOL.width;
  // The symbol is heavier at the lower left. A nudge brings its weight to the middle.
  const x = (side - SYMBOL.width * scale) / 2 + side * 0.006;
  const y = (side - SYMBOL.height * scale) / 2 - side * 0.004;
  const ground = tone === 'light' ? COLORS.ivory : COLORS.charcoal;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}"><rect width="${side}" height="${side}"${rounded ? ' rx="230"' : ''} fill="${ground}"/><g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${scale.toFixed(4)})">${symbolMarkup(tone)}</g></svg>`;
}

/** The primary logo on a canvas, `height` high, from its top left corner. */
export function drawLogo(context: CanvasRenderingContext2D, x: number, y: number, height: number, tone: Tone = 'light'): void {
  const scale = height / LOCKUP.height;
  context.save();
  context.translate(x, y);
  context.scale(scale, scale);
  for (const part of PARTS) {
    context.fillStyle = colorOf(part, tone);
    context.fill(new Path2D(SYMBOL.parts[part]));
  }
  context.fillStyle = inkOf(tone);
  for (const letter of WORDMARK.letters) {
    context.save();
    context.translate(LOCKUP.wordmark.x + letter.x, LOCKUP.wordmark.y);
    context.fill(new Path2D(letter.path), 'evenodd');
    context.restore();
  }
  context.restore();
}
