import { drawLogo } from '../../brand/logo';
import { BRAND_FONT, BRAND_NAME, COLORS } from '../../brand/tokens';
import { createTranslator, joined } from '../i18n';

const brand = createTranslator('brand');

/** A finished puzzle, described by the game that it belongs to. */
export interface ResultCard {
  readonly game: string;
  /** The typeface the game writes its name in. */
  readonly titleFont?: string;
  /** Which puzzle: "Level 7", or "Daily, 24 December". */
  readonly puzzle: string;
  /** How it went, in a word: "Perfect". */
  readonly verdict: string;
  /** The figures: "15 moves, par 15". Leave out for a game that does not count anything. */
  readonly figures?: string;
  readonly stars: number;
  readonly maxStars: number;
  /** Anything else worth a line, such as a streak. */
  readonly note?: string;
  /** The game's own picture of the result, drawn inside `area`. */
  readonly draw: (context: CanvasRenderingContext2D, area: { x: number; y: number; w: number; h: number }) => void;
  /** The game's own colours. The platform's are used if it has none. */
  readonly colors?: { readonly ground: string; readonly ink: string; readonly quiet: string; readonly star: string; readonly tone: 'light' | 'dark' };
}

const WIDTH = 1080;
const HEIGHT = 1350;
const MARGIN = 84;
const PLATFORM = { ground: COLORS.ivory, ink: COLORS.charcoal, quiet: COLORS.muted, star: COLORS.butter, tone: 'light' } as const;
/** The logo's letters stay well under the game's title: the game comes first on its own card. */
const LOGO_HEIGHT = 62;

/** The result as a poster, 4:5, ready for a feed or a chat. The game speaks first, and the platform signs it. */
export function renderResultCard(card: ResultCard): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const c = canvas.getContext('2d')!;
  const { ground, ink, quiet, star, tone } = card.colors ?? PLATFORM;
  const right = WIDTH - MARGIN;
  c.fillStyle = ground;
  c.fillRect(0, 0, WIDTH, HEIGHT);

  /** Writes a line, made smaller if needed to stay within `room`. Returns its width. */
  const write = (text: string, x: number, y: number, size: number, weight: number, color: string, align: CanvasTextAlign, room: number, font = BRAND_FONT): number => {
    let fitted = size;
    do c.font = `${weight} ${fitted}px ${font}`;
    while (c.measureText(text).width > room && (fitted -= 2) > 20);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    c.fillText(text, x, y);
    return c.measureText(text).width;
  };
  const rule = (y: number, color: string): void => {
    c.fillStyle = color;
    c.fillRect(MARGIN, y, WIDTH - MARGIN * 2, 2);
  };

  const title = write(card.game, MARGIN - 4, 168, 104, card.titleFont ? 800 : 700, ink, 'left', 640, card.titleFont);
  write(card.puzzle, right, 168, 40, 400, quiet, 'right', right - MARGIN - title - 40);

  c.save();
  card.draw(c, { x: MARGIN, y: 244, w: WIDTH - MARGIN * 2, h: 690 });
  c.restore();

  rule(990, ink);
  const radius = 34;
  const pitch = radius * 2.5;
  const starsWidth = pitch * (card.maxStars - 1) + radius * 2;
  for (let i = 0; i < card.maxStars; i++) drawStar(c, right - starsWidth + radius + i * pitch, 1070, radius, i < card.stars ? star : null, ink);
  write(card.verdict, MARGIN - 3, 1100, 84, 700, ink, 'left', right - MARGIN - starsWidth - 40);
  if (card.figures) write(card.figures, MARGIN, 1168, 42, 500, ink, 'left', 560);
  if (card.note) write(card.note, right, 1168, 42, 500, ink, 'right', 340);

  rule(1212, `${quiet}55`);
  drawLogo(c, MARGIN, 1247, LOGO_HEIGHT, tone);
  write(brand('tagline'), right, 1289, 32, 500, quiet, 'right', 460);
  return canvas;
}

function drawStar(c: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string | null, ink: string): void {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius : radius * 0.46;
    c.lineTo(x + Math.cos(angle) * r, y + Math.sin(angle) * r);
  }
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  c.lineWidth = 3;
  c.lineJoin = 'round';
  c.strokeStyle = fill ? ink : `${ink}40`;
  c.stroke();
}

/** The same result in words, for places that take only text. */
export function resultText(card: ResultCard, link?: string): string {
  const lines = [
    card.game,
    card.puzzle,
    joined(card.verdict, card.figures),
    '★'.repeat(card.stars) + '☆'.repeat(card.maxStars - card.stars),
    card.note,
    BRAND_NAME,
    link,
  ];
  return lines.filter(Boolean).join('\n');
}
