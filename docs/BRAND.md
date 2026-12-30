# PLAYETTO brand guide

Brand Identity V1.0, as built into the platform. `brand/brand-sheet.html` shows everything on one page.

**PLAYETTO** is an independent puzzle game platform: intellectual, curious, thoughtful, modern, and playful without being childish.

| | English | 繁體中文 |
| --- | --- | --- |
| Tagline | A Playground for the Mind. | 思考的遊樂場。 |
| Secondary | Think. Play. Discover. | 思考。遊玩。發現。 |

The name is always PLAYETTO, in capitals, in every language. No ® or ™ unless it has been registered.

## Logo

Redrawn as geometry from the approved reference, in `src/brand/geometry.ts`. The symbol sits on a grid 20 squares wide and 19 high. A module is 9 squares, the gap is 1, and the large corners are 8, 8 and 6. The letters are drawn, not typed: the A is a triangle.

| Version | Use |
| --- | --- |
| Primary: symbol and wordmark | The first choice. Homepage, sign-off, share cards |
| Symbol | Where the name is already present or space is short. Inner pages, loading, app icon |
| Wordmark | Only where the symbol is already nearby |

| Tone | Ground |
| --- | --- |
| `light` | Ivory, and other pale grounds |
| `dark` | Charcoal |
| `charcoal` | Butter, sage, terracotta and stone, where a module of the same colour would vanish |
| `ivory` | Dark photographs, one-colour print |
| `outline` | Symbol only: a place that is still empty |

- **Clear space:** at least one gap of four grid squares, a fifth of the symbol's width, on every side.
- **Smallest size:** primary 22 px high, symbol 16 px high.
- **Do not** stretch, rotate, recolour, outline the primary logo, add shadows, retype the wordmark in a font, or rearrange the modules.

## Brand and games

PLAYETTO is the house, the games are what people came for. The logo's letters are never larger than the name of any game on the same screen. `--logo` in the tokens keeps to that, and a browser test measures it on every screen size.

The platform gives every game the same frame: card, status, progress, buttons, share card. Inside its frame a game has its own colours, its own typeface and its own way of playing. TRACETTO writes its name in Schibsted Grotesk, the others in the platform's typeface.

Inside its game, every name ends in an O that is a piece of that game: the dot the line starts from in TRACETTO, a ball in SORTETTO, a ball that has rolled to the low end in WOBBLETTO, the block that wants out in NUDGETTO. In plain text it is an ordinary O. A game that sets no `titleFont` uses the platform's typeface.

## Colour

| Token | Hex | Use |
| --- | --- | --- |
| `--ivory` | #F5F2EA | Ground |
| `--charcoal` | #252722 | Text, lines, main buttons, the closing section |
| `--sage` | #91A995 | Done |
| `--butter` | #E8D98D | Today, next |
| `--terracotta` | #E5A16F | Needs attention |
| `--stone` | #D9D2C4 | Quiet areas, empty tracks |

Text is charcoal or `--muted` on light grounds, ivory or stone on charcoal. On butter use charcoal only. A test checks that these pairs reach 4.5:1. Sage, butter, terracotta and stone are for areas, not for text.

## Type

Space Grotesk for the platform, in regular (400), medium (500) and bold (700). Chinese is set in Noto Sans TC at the same weights.

| Token | Size | Use |
| --- | --- | --- |
| `--type-display` | 48 to 104 px | Featured game |
| `--type-page` | 42 to 64 px | Page title |
| `--type-figure` | 48 px | Large numbers |
| `--type-section` | 36 px | Section heading |
| `--type-title` | 21 px | Card title |
| `--type-body` | 16 px | Text |
| `--type-small` | 14 px | Labels |

Large type is set tight, at -0.03 em. Sentence case everywhere except names.

## Components

All in `src/platform/components/`, except where noted.

| Component | What it is |
| --- | --- |
| `primaryLogo`, `symbol` | The logo in any tone |
| `signature` | Logo, tagline and positioning at the end of the homepage |
| `pageHeader` | Way back, and the symbol |
| `barLink`, `quietLink` | Main and secondary action |
| `gameCard`, `gameTitle` | A game in the library, a game's name in its own typeface |
| `figures`, `meter`, `calendar` | Numbers, progress, days |
| `emptyState` | Outlined symbol, a sentence, and a way to begin |
| `.building` (`shared/styles/base.css`) | The symbol being put together, while something loads |
| `renderResultCard`, `SharePanel` (`shared/share/`) | The shared result, for any game |

## Files

`npm run brand` makes all of these again from `src/brand/`. Do not edit them by hand.

- `brand/logo/`: 13 SVG files, each version in each tone
- `brand/app-icon/`: light and dark, SVG and 1024 px PNG. The symbol stays inside the circle that phones crop to
- `brand/tokens.json`: colours and type for design tools
- `public/`: website icon, home screen icons, web app manifest

## Words

Every text of the interface is in `src/locales/`, one file per language. To add a language, translate a copy of `en.json`, list it in `src/locales/index.ts`, and add the level names and tips in `src/games/*/data/levels.ts`. The type checker and the tests point out anything missing.
