# PLAYETTO

**A Playground for the Mind.** An independent platform for small, thoughtful puzzle games.

- **TRACETTO**, path puzzle: 30 levels and a new puzzle every day
- **SORTETTO**, sorting puzzle: 30 levels
- **WOBBLETTO**, physics puzzle: 30 levels
- **NUDGETTO**, sliding block puzzle: 30 levels

## Run it

Needs Node.js 22.12 or newer (22 LTS or 24 LTS).

```bash
npm install
npm run dev
```

Open the address it prints. To play on your phone, connect it to the same Wi-Fi and open the **Network** address.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with live reload |
| `npm test` | Unit tests: rules, levels, saving and migration, registry, translations |
| `npm run test:e2e` | Plays in a real browser on five touch screens and a desktop, about 20 minutes. First time: `npx playwright install chromium` |
| `npm run levels` | Proves every TRACETTO level is solvable and checks par |
| `npm run levels:sort-it` | Validates every SORTETTO level and writes [the report](docs/SORTETTO-LEVELS.md) |
| `npm run levels:tilt` | Plays every WOBBLETTO solution, searches for shorter ones and writes [the report](docs/WOBBLETTO-LEVELS.md), about 5 minutes |
| `npm run levels:unblock` | Checks and solves every NUDGETTO level and writes [the report](docs/NUDGETTO-LEVELS.md) |
| `npm run brand` | Exports the logos, app icons and colour tokens to `brand/` and `public/` |
| `npm run art:sort-it` | Redraws SORTETTO's wordmark and cover |
| `npm run art:tilt` | Redraws WOBBLETTO's wordmark |
| `npm run art:unblock` | Redraws NUDGETTO's wordmark and cover |
| `npm run fonts` | Rebuilds the Chinese font after a change to Chinese text |
| `npm run build` | Production build in `dist/`, ready for any static host |
| `npm run build:single` | Everything as one HTML file in `dist-single/` |
| `npm run preview` | Serves the production build locally |

## Structure

```
src/
  main.ts      Starts the platform
  brand/       The logo as geometry, colours, type and spacing
  locales/     Every text, one file per language
  platform/    Homepage, daily page, settings, addresses, opening and closing games
  games/
    registry.ts   The list of games
    types.ts      What a game provides, and what it is given
    one-line/     A complete game with its own README
    sort-it/      Another one, built without Phaser
    tilt/         A third, with a physics engine
    unblock/      A fourth, with a board-state solver
  shared/      What games have in common, progress, daily challenge, result card, storage, languages, fonts, audio connection
```

The folders are the ids of TRACETTO, SORTETTO, WOBBLETTO and NUDGETTO, in this order. Players' records are filed under them, so they never change. A game's name is written in its `index.ts`, the platform's in `src/brand/tokens.ts`.

- [docs/BRAND.md](docs/BRAND.md): logo, colour, type and components, and how to use them
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts fit, saved data, adding a game
- [docs/TESTING.md](docs/TESTING.md): what is tested and the latest results
- [docs/DATA-LOSS.md](docs/DATA-LOSS.md): why records disappeared in the Claude app, and what keeps them now
- [docs/AUDIT.md](docs/AUDIT.md): the state of the project before the upgrade
- [src/games/one-line/README.md](src/games/one-line/README.md): rules, scoring, adding levels
- [src/games/sort-it/README.md](src/games/sort-it/README.md): the same for SORTETTO
- [src/games/tilt/README.md](src/games/tilt/README.md): the same for WOBBLETTO, and its physics
- [src/games/unblock/README.md](src/games/unblock/README.md): the same for NUDGETTO, and its solver
- [docs/SORTETTO-LEVELS.md](docs/SORTETTO-LEVELS.md), [docs/WOBBLETTO-LEVELS.md](docs/WOBBLETTO-LEVELS.md), [docs/NUDGETTO-LEVELS.md](docs/NUDGETTO-LEVELS.md): validation reports of all levels

## Put it online

With this project in a public GitHub repository, GitHub Pages can host the game for free:

1. **Settings → Pages → Build and deployment → Source**: choose **GitHub Actions**.
2. **Actions → Publish → Run workflow**.

After about two minutes the game is at `https://<account>.github.io/<repository>/`. From then on every change to `main` tests, builds and publishes by itself. Until step 1 is done, the workflow only tests and builds.

Any other static host works too: run `npm run build` and upload the contents of `dist/`.

## Privacy

- No advertising, no cookies, no sign-up. The game asks for no name, age or other personal details.
- On its public site, https://playetto.github.io/, it counts how often PLAYETTO and each game are opened and each level is won. It uses [GoatCounter](https://www.goatcounter.com/help/privacy) for this, sends nothing else about the player, and stores nothing on their device. GoatCounter works out the country, browser and system from the request, keeps no IP address, and shows totals only. The settings tell players so. Every other copy of the game counts nothing.
- Apart from that, everything it needs is in the page and it contacts no other server.
- Results, settings and the time a game was last played are stored in the player's own browser. Clearing the browser's data deletes them.
- Opened as a page inside Claude, it also keeps a copy of the results in the private storage of the player's Claude account.
- A result is shared only when the player taps Share and chooses where.
- Whoever hosts the page sees what every web server sees, such as IP addresses. For GitHub Pages this is GitHub.

## Licences

PLAYETTO uses Phaser, planck.js and three open fonts, all under licences that allow this. Their texts are in [public/THIRD-PARTY-LICENSES.txt](public/THIRD-PARTY-LICENSES.txt), which is published with the game.

PLAYETTO itself, its names, logo, artwork, levels and code, has no open licence. All rights are reserved.
