import { readFile, writeFile } from 'node:fs/promises';
import { create, type Font } from 'fontkit';
import { BALLS } from '../src/games/sort-it/config/palette';
import { BALL_SHADING, ballArt, tubeArt } from '../src/games/sort-it/render/art';

/**
 * Draws SORTETTO's wordmark and cover: `npm run art:sort-it`.
 * The letters are Space Grotesk. The last O is a ball.
 */
const font = create(await readFile('node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2')) as Font;
/** Height of the capitals. */
const CAP = 100;
const scale = CAP / font.capHeight;
const TIGHT = -1.5;

let x = 0;
let letters = '';
const parts: string[] = [];
const letter = (character: string): void => {
  const glyph = font.glyphForCodePoint(character.codePointAt(0)!);
  letters += glyph.path.transform(scale, 0, 0, -scale, x, CAP).toSVG();
  x += glyph.advanceWidth * scale + TIGHT;
};

for (const character of 'SORTETT') letter(character);
const ball = 54;
x += 9;
parts.push(`<circle cx="${x + ball}" cy="${CAP / 2}" r="${ball}" fill="${BALLS.T.base}"/>`);
x += ball * 2;

const round = (path: string): string => path.replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n) * 10) / 10));
const inside = `<path fill="currentColor" d="${round(letters)}"/>${round(parts.join(''))}`;
await writeFile(
  'src/games/sort-it/render/wordmark.ts',
  `/** Made by scripts/build-sort-it-art.ts. Run \`npm run art:sort-it\` instead of editing it. */\nexport const WORDMARK = { viewBox: '-1 -5 ${Math.ceil(x) + 2} 110', inside: '${inside}' } as const;\n`,
);

/** The cover: three tubes, one ball in the air on its way home. The left corner stays free for the platform's label. */
const [T, G, B] = [0, 1, 2];
const tubes = [[B, T, G], [T, B, B, T], [G, G, G]].map((tube, i) => `<g transform="translate(${i * 164 - 164} 0)">${tubeArt(tube)}</g>`).join('');
const cover = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs>${BALL_SHADING}</defs><path fill="${BALLS.T.base}" d="M0 0h600v600H0z"/><g transform="translate(300 176) scale(.82)">${tubes}<g transform="translate(164 -92)">${ballArt(G)}</g></g></svg>`;
await writeFile('src/games/sort-it/cover.svg', round(cover));
console.log(`wordmark ${Math.ceil(x)} x ${CAP}, cover ${(cover.length / 1024).toFixed(1)} KB`);
