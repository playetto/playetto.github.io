import { readFile, writeFile } from 'node:fs/promises';
import { create, type Font } from 'fontkit';
import { COLORS } from '../src/games/tilt/config/palette';

/**
 * Draws WOBBLETTO's wordmark: `npm run art:tilt`. The letters are Space Grotesk and stand on a leaning
 * platform. The last O is a ball, at the end that has gone down.
 */
const font = create(await readFile('node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2')) as Font;
const CAP = 100;
const scale = CAP / font.capHeight;
let x = 0;
let letters = '';
for (const character of 'WOBBLETT') {
  const glyph = font.glyphForCodePoint(character.codePointAt(0)!);
  letters += glyph.path.transform(scale, 0, 0, -scale, x, CAP).toSVG();
  x += glyph.advanceWidth * scale - 2;
}
const ball = 51;
const middle = x + 3 + ball;
const wide = middle + ball;
const [LEAN, BAR] = [3.6, 17];
const round = (path: string): string => path.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 10) / 10));
const inside = `<path d="M${wide / 2} 128l20 34h-40z" fill="${COLORS.charcoal}"/><g transform="rotate(${LEAN} ${wide / 2} 116)"><path fill="currentColor" d="${round(letters)}"/><circle cx="${middle}" cy="${CAP - ball + 1}" r="${ball}" fill="${COLORS.terracotta}"/><rect x="-6" y="104" width="${wide + 12}" height="${BAR}" rx="2" fill="${COLORS.butter}" stroke="${COLORS.charcoal}" stroke-width="5"/></g>`;
await writeFile('src/games/tilt/render/wordmark.ts', `/** Made by scripts/build-tilt-art.ts. Run \`npm run art:tilt\` instead of editing it. */\nexport const WORDMARK = { viewBox: '-9 -22 ${Math.ceil(wide) + 18} 188', inside: '${round(inside)}' } as const;\n`);
console.log(`wordmark ${Math.ceil(wide)} wide`);
