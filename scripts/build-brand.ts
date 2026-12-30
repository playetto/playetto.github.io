import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { appIcon, logo, type Tone, type Variant } from '../src/brand/logo';
import { BRAND_NAME, COLORS } from '../src/brand/tokens';

/**
 * Exports the brand from its single source, src/brand, as files for use elsewhere:
 *   brand/    logos in SVG, app icons, colour tokens, and a sheet that shows them all
 *   public/   the icons and manifest the website itself needs
 */
const TONES: readonly Tone[] = ['light', 'dark', 'charcoal', 'ivory'];
const VARIANTS: readonly Variant[] = ['primary', 'symbol', 'wordmark'];
const png = (svg: string, size: number) => sharp(Buffer.from(svg)).resize(size, size).removeAlpha().png().toBuffer();

for (const folder of ['brand/logo', 'brand/app-icon', 'public']) {
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });
}
const outline = logo('symbol', 'outline');
for (const variant of VARIANTS) for (const tone of TONES) await writeFile(`brand/logo/playetto-${variant}-${tone}.svg`, logo(variant, tone) + '\n');
await writeFile('brand/logo/playetto-symbol-outline.svg', outline + '\n');

for (const tone of ['light', 'dark'] as const) {
  await writeFile(`brand/app-icon/playetto-icon-${tone}.svg`, appIcon(tone) + '\n');
  await writeFile(`brand/app-icon/playetto-icon-${tone}-1024.png`, await png(appIcon(tone), 1024));
}
await writeFile('public/favicon.svg', appIcon('light', { rounded: true }) + '\n');
for (const [name, size] of [['apple-touch-icon', 180], ['icon-192', 192], ['icon-512', 512]] as const) {
  await writeFile(`public/${name}.png`, await png(appIcon(), size));
}
await writeFile(
  'public/manifest.webmanifest',
  JSON.stringify(
    {
      name: BRAND_NAME,
      short_name: BRAND_NAME,
      description: 'A Playground for the Mind.',
      start_url: './',
      display: 'standalone',
      orientation: 'portrait',
      background_color: COLORS.ivory,
      theme_color: COLORS.ivory,
      icons: [
        { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
    },
    null,
    2,
  ) + '\n',
);
await writeFile('brand/tokens.json', JSON.stringify({ name: BRAND_NAME, color: COLORS, font: { family: 'Space Grotesk', chinese: 'Noto Sans TC', weights: [400, 500, 700] } }, null, 2) + '\n');

// The sheet: one page to look at, with everything inside it.
const face = async (weight: number): Promise<string> =>
  `@font-face{font-family:'Space Grotesk';font-weight:${weight};src:url(data:font/woff2;base64,${(await readFile(`node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-${weight}-normal.woff2`)).toString('base64')})}`;
const faces = (await Promise.all([400, 500, 700].map(face))).join('');
const swatch = (name: string, hex: string, dark = false): string =>
  `<div style="background:${hex};${dark ? 'color:#f5f2ea' : ''}"><b>${name}</b><span>${hex.toUpperCase()}</span></div>`;
await writeFile(
  'brand/brand-sheet.html',
  `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>PLAYETTO brand sheet</title><style>${faces}
*{box-sizing:border-box;margin:0}body{width:1200px;margin:auto;background:#f5f2ea;color:#252722;font:16px/1.4 'Space Grotesk',sans-serif}svg{display:block}
section{display:grid;grid-template-columns:repeat(12,1fr)}section>div{display:grid;place-items:center;min-height:300px;padding:40px}
.a{grid-column:span 12;min-height:380px!important}.h{grid-column:span 6}.t{grid-column:span 4}.q{grid-column:span 3}
.c>div{grid-column:span 2;min-height:170px;place-items:end start;align-content:end;padding:18px}.c span{font-size:14px}
.type{grid-column:span 12;display:block!important;padding:56px 64px!important}.type h1{font-size:84px;line-height:1;letter-spacing:-.03em}.type h2{font-size:34px;letter-spacing:-.02em;margin:22px 0 6px}
.sizes{display:flex!important;gap:44px;align-items:center;justify-content:center;place-content:center}</style>
<section><div class="a">${logo('primary').replace('<svg', '<svg width="760"')}</div>
<div class="h" style="background:#252722">${logo('primary', 'dark').replace('<svg', '<svg width="400"')}</div><div class="h" style="background:#e8d98d">${logo('primary', 'charcoal').replace('<svg', '<svg width="400"')}</div>
<div class="t">${logo('symbol').replace('<svg', '<svg width="170"')}</div><div class="t" style="background:#252722">${logo('symbol', 'dark').replace('<svg', '<svg width="170"')}</div><div class="t">${logo('wordmark').replace('<svg', '<svg width="280"')}</div>
<div class="h sizes" style="background:#d9d2c4">${[132, 88, 56].map((size) => appIcon('light', { rounded: true }).replace('<svg', `<svg width="${size}"`)).join('')}${appIcon('dark', { rounded: true }).replace('<svg', '<svg width="132"')}</div>
<div class="h sizes">${[64, 40, 24, 16].map((size) => logo('symbol').replace('<svg', `<svg height="${size}"`)).join('')}</div></section>
<section class="c">${swatch('Ivory', COLORS.ivory)}${swatch('Charcoal', COLORS.charcoal, true)}${swatch('Sage', COLORS.sage)}${swatch('Terracotta', COLORS.terracotta)}${swatch('Butter', COLORS.butter)}${swatch('Stone', COLORS.stone)}</section>
<section><div class="type"><h1>A Playground<br>for the Mind.</h1><h2>Think. Play. Discover.</h2><p>Space Grotesk, in regular, medium and bold. Chinese is set in Noto Sans TC.</p></div></section></html>\n`,
);
console.log('brand/ and public/ rebuilt');
