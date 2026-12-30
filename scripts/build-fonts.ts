import { glob, readFile, writeFile } from 'node:fs/promises';
import { create, type Font } from 'fontkit';
import subsetFont from 'subset-font';

/**
 * Cuts Noto Sans TC down to the characters the game uses: about 30 KB a weight instead of 1 MB.
 * The package keeps full-width punctuation in separate files, so it becomes two more small fonts.
 * What each one covers is written in src/shared/fonts/fonts.css.
 */
const FILES = 'node_modules/@fontsource/noto-sans-tc/files/noto-sans-tc';
const PARTS = [
  { name: '', source: 'chinese-traditional', has: (c: string) => c < '\uff00' },
  { name: '-marks', source: '123', has: (c: string) => c >= '\uff00' && !'！？'.includes(c) },
  { name: '-ends', source: '122', has: (c: string) => '！？'.includes(c) },
];

/** Every file that holds Chinese the player sees: the interface, and the level names and tips. */
const TEXTS = ['src/locales/zh-Hant.json', 'src/locales/index.ts', 'src/games/*/data/levels.ts'];

const used = new Set('年月日一二三四五六，。、：！？');
for await (const file of glob(TEXTS)) for (const c of await readFile(file, 'utf8')) if (c > '\u2e7f') used.add(c);
const characters = [...used].sort();

for (const weight of [400, 500, 700, 800]) {
  for (const part of PARTS) {
    const wanted = characters.filter(part.has);
    const font = await subsetFont(await readFile(`${FILES}-${part.source}-${weight}-normal.woff2`), wanted.join(''), { targetFormat: 'woff2' });
    const missing = wanted.filter((c) => !(create(font) as Font).hasGlyphForCodePoint(c.codePointAt(0)!));
    if (missing.length > 0) throw new Error(`Noto Sans TC file "${part.source}" has no ${missing.join(' ')}. Add the file that does to PARTS.`);
    await writeFile(`src/shared/fonts/noto-sans-tc${part.name}-${weight}.woff2`, font);
    console.log(`${weight}${part.name}: ${wanted.length} characters, ${(font.length / 1024).toFixed(1)} KB`);
  }
}
await writeFile('src/shared/fonts/noto-sans-tc.txt', characters.join('') + '\n');
