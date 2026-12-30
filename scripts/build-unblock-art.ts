import { readFile, writeFile } from 'node:fs/promises';
import { create, type Font } from 'fontkit';
import { PAINTS, TARGET_PAINT } from '../src/games/unblock/config/palette';
import { blockArt } from '../src/games/unblock/render/art';

/**
 * Draws NUDGETTO's wordmark and cover: `npm run art:unblock`. The letters are Space Grotesk. The last O is
 * the block that wants out, already a little way off.
 */
const font = create(await readFile('node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2')) as Font;
const CAP = 100;
const scale = CAP / font.capHeight;
const round = (path: string): string => path.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 10) / 10));
let x = 0;
let letters = '';
for (const character of 'NUDGETT') {
  const glyph = font.glyphForCodePoint(character.codePointAt(0)!);
  letters += glyph.path.transform(scale, 0, 0, -scale, x, CAP).toSVG();
  x += glyph.advanceWidth * scale - 2.5;
}
// The O: a slab as wide as it is high, with its lower edge showing, and a hole through both.
const mark = x + 15;
const { base, deep } = TARGET_PAINT;
const [side, hole] = [98, { w: 30, h: 36 }];
const ring = (h: number, y: number): string => {
  const box = (bx: number, by: number, w: number, bh: number, r: number): string => `M${bx + r} ${by}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${bh - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - bh}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  return box(mark, -1, side, h, 15) + box(mark + (side - hole.w) / 2, y, hole.w, hole.h, 7);
};
const inside = `<path fill="currentColor" d="${letters}"/><path fill="${deep}" fill-rule="evenodd" d="${ring(102, 30)}"/><path fill="${base}" fill-rule="evenodd" d="${ring(94, 30)}"/>`;
await writeFile('src/games/unblock/render/wordmark.ts', `/** Made by scripts/build-unblock-art.ts. Run \`npm run art:unblock\` instead of editing it. */\nexport const WORDMARK = { viewBox: '3 -3 ${Math.ceil(mark + side)} 107', inside: '${round(inside)}' } as const;\n`);

/** Four cells by four, cut out of a larger board: everything has moved aside, and the target sets off. */
const at = (column: number, row: number, horizontal: boolean, length: 2 | 3, target = false): string =>
  `<g transform="translate(${column * 150} ${row * 150}) scale(1.5)"><g transform="translate(0 5)" opacity=".16"><rect x="4" y="4" width="${(horizontal ? length : 1) * 100 - 8}" height="${(horizontal ? 1 : length) * 100 - 8}" rx="13" fill="#252722"/></g>${blockArt({ horizontal, length }, target)}</g>`;
await writeFile(
  'src/games/unblock/cover.svg',
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><path fill="${PAINTS.lavender.base}" d="M0 0h600v600H0z"/>${at(3, -1.42, false, 3)}${at(0, 2.58, false, 2)}${at(-1, 0.58, true, 3)}${at(1.6, 2.58, true, 3)}${at(1, 1.58, true, 2, true)}</svg>`,
);
console.log(`wordmark ${Math.ceil(mark + side)} wide`);
