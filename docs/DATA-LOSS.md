# Investigation: player records disappear in the Claude app

25 December 2026, version 1.1.0. Status: cause reproduced on a computer and measured on the phone. The fix is in version 1.1.1.

## Root cause

**Storage scope and lifetime.** The records are written correctly, to a place that the app may throw away.

Claude shows an artifact in a sandboxed frame from a different site (`*.claudeusercontent.com` inside `claude.ai`). WebKit, the engine that iPhone apps use, treats storage in such a frame as third-party storage: it is kept in memory and never written to disk. When the app or its web view starts over, `localStorage` and IndexedDB begin empty. The game then finds nothing and shows a new player.

PLAYETTO kept records in `localStorage` only. The hosting guide for artifacts says that it may go missing and must not hold anything that has to last. Using it as the only copy was a design mistake.

Measured on an iPhone with a test page in the Claude app. The number is how many earlier visits each place remembered:

| Visit | localStorage | IndexedDB | sessionStorage | Account database |
| --- | --- | --- | --- | --- |
| 1, first | 0 | 0 | 0 | 0 |
| 2 | 1 | 1 | 0 | 1 |
| 3 | **0, lost** | **0, lost** | 0 | 2 |
| 4 | 3 | 3 | 0 | 3 |
| 5 | 4 | 4 | 0 | 4 |

The steps on the page were: open, refresh, close the app and open again. The pattern is the one WebKit shows in the experiment below: a refresh keeps the browser's storage, a new session of the app loses it. iOS also ends apps in the background by itself, so a player who comes back later and refreshes finds everything gone without having closed anything. `sessionStorage` is new at every visit, so a half-played level does not survive a refresh in the app.

| Class | Verdict |
| --- | --- |
| State not persisted | No. Every result is written at once |
| Storage write failure | Not the cause. But a failed write was never reported (fixed) |
| Storage read failure | No |
| Storage scope or origin change | **Yes.** Third-party frame storage, gone with the session |
| Initialization overwriting saved data | No. Startup writes nothing |
| Data schema mismatch | No |

## Current implementation (1.1.0)

| Question | Finding | Where |
| --- | --- | --- |
| Where is progress created? | An empty save in memory, if nothing is stored | `GameProgress.ts:13`, `VersionedDocument.ts:57-66` |
| Where is it updated after a level? | At the win, before the animation | `GameScene.ts:351`, `sort-it/screens/play.ts:127`, then `GameProgress.ts:67` |
| Written to localStorage? | Yes, and read back to check | `VersionedDocument.ts:112-117` |
| IndexedDB? | Not used | |
| sessionStorage? | Only for half-played levels | `drafts.ts:3` |
| React state as only source? | There is no React. Memory mirrors `localStorage` | |
| Loaded at startup? | Yes, before the first screen | `main.ts:9` |
| Does startup overwrite records? | No. With existing saves it makes 0 writes | Checked with a storage that logs every write |
| What happens if a write fails? | It returned false and nobody looked | `GameProgress.ts:68` |

Keys: `puzzles:game:one-line`, `puzzles:game:sort-it`, `puzzles:preferences`, `one-line:save` (before the platform, read only), `puzzles:drafts` (session).

## Evidence

The released file, unchanged, in a frame with the sandbox settings of the artifact viewer. Level 1 finished in each game, then checked.

| Environment | After refresh | After closing and reopening the page | After restarting |
| --- | --- | --- | --- |
| WebKit, frame from another site (like Claude) | kept | kept | **both games lost, IndexedDB too** |
| WebKit, same but a private web view | kept | kept | **both games lost, IndexedDB too** |
| WebKit, frame from the same site (control) | kept | kept | kept |
| Chromium, frame from another site (control) | kept | not tested | kept |
| Artifact viewer, emulated in Chromium | SORTETTO kept | not tested | not tested |

The same code keeps its records or loses them depending only on where it is shown. WebKit's documentation says the same: https://webkit.org/tracking-prevention/ (third-party LocalStorage and IndexedDB are ephemeral).

WebKit here is WebKitGTK 2.52 on Linux. It shares its storage code with iPhone apps but is not the Claude app.

## Solution

Moving to IndexedDB would not help: it is lost in the same way. A copy outside the browser is needed, and artifacts have one built in, a database that belongs to the artifact, with a private part for each player. No outside service or sign-up is involved.

1. **The browser stays the first copy.** The games are not changed at all.
2. **A second copy in the player's account**, where Claude offers it. It is read first and joined, never replaced: for every level the best stars, the fewest moves, the highest count.
3. **Backup and restore as JSON text** in the settings. Restoring joins as well, so it can never cost anything.
4. **A line that says where records are kept**, and a warning when the place may forget them.

Safeguards for existing data: no key is renamed or removed, the text stored before the first join is kept as `<key>:before-join`, an account copy that is damaged or from a later version is left alone, and an unconfirmed answer from the account is not taken for an empty one.

Limits: the database is deleted with the artifact. A win is safe once it has reached the account, normally within a second. The phone app offers the database to pages: measured with the test page.

If PLAYETTO is to leave Claude, or be played by people without an account, the place for it is a site of PLAYETTO's own, such as Cloudflare Pages, Netlify or GitHub Pages. There the page is not in anybody's frame, which is the control case that kept its records. Safari may still clear a site after 7 days without a visit, unless it is added to the home screen, so the backup stays useful.

## Files

New: `src/shared/storage/AccountStore.ts`, `src/shared/progress/AccountSync.ts`, `src/shared/progress/merge.ts`, `tests/unit/shared/account.test.ts`, `tests/e2e/saves.spec.ts`

Changed: `src/main.ts`, `src/shared/storage/VersionedDocument.ts`, `src/shared/progress/{GameProgress,ProgressService}.ts`, `src/platform/App.ts`, `src/platform/services/GameLauncher.ts`, `src/platform/pages/{home,preferences}.ts`, `src/platform/styles/platform.css`, both locale files and the Chinese font

Not changed: everything in `src/games/`

## Test results with the fix

| Test | Result |
| --- | --- |
| WebKit, frame from another site, restarted: both games | Records back (the account was a stand-in) |
| Artifact runtime in the emulated viewer, browser storage wiped, refreshed: SORTETTO | Records back |
| Browser storage emptied at every load, both games, five screen sizes | Pass |
| Empty browser, slow account, account offline, two devices, damaged or newer copy, backup | Pass |
| All unit tests | 388 pass |
| All browser tests | 373 pass, 8 skipped on purpose |
| The account database in the real Claude app | Kept through every visit, see above |
| PLAYETTO itself in the real Claude app | Confirmed by the player on 25 December 2026: records were there after closing and reopening the app |
