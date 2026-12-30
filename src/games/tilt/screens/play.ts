import { starsFor } from '../config/scoring';
import { hintFor } from '../core/hint';
import { degrees, TiltGame } from '../core/TiltGame';
import { chapterOf, LEVELS, parOf } from '../data/levels';
import { pick, t } from '../i18n';
import { Board } from '../render/Board';
import { ICONS, iconButton } from './parts';
import type { Finished } from './result';
import { build, onPress, type Screen, type Services } from './screen';

/** The tilts made so far, kept with the history entry so back, forward and reload return to them. */
interface Draft {
  readonly level: string;
  readonly tilts: readonly (readonly [platform: number, to: number])[];
}

export function playScreen(services: Services, index: number, onFinished: (finished: Finished) => void): Screen {
  const { host, progress, sound, open, up } = services;
  const level = LEVELS[index]!;
  const game = new TiltGame(level.scene);
  const element = build(
    'play',
    `<header class="head">
      ${iconButton('back', 'back', t('levels'))}
      <h1 tabindex="-1">${t('levelTitle', { n: index + 1 })}<small>${pick(chapterOf(index).name)}</small></h1>
      <p class="count"><strong>0</strong> <span></span><small>${t('ofPar', { par: parOf(level) })}</small></p>
      ${iconButton('settings', 'settings', t('settings'))}
    </header>
    <p class="message" role="status"></p>
    <footer class="tools">
      <button type="button" data-do="undo">${ICONS.undo}<span>${t('undo')}</span></button>
      <button type="button" data-do="hint">${ICONS.hint}<span>${t('hint')}</span></button>
      <button type="button" data-do="restart">${ICONS.restart}<span>${t('restart')}</span></button>
    </footer>`,
  );
  const count = element.querySelector('.count strong')!;
  const message = element.querySelector<HTMLElement>('.message')!;
  const undoButton = element.querySelector<HTMLButtonElement>('[data-do=undo]')!;
  const restartButton = element.querySelector<HTMLButtonElement>('[data-do=restart]')!;

  resume(game, level.id, host.draft.get());
  const board = new Board(level.scene, game.rest, { onTilt: tilt, onNotch: () => sound.notch(), onHit: (hit) => sound.hit(hit) });
  board.element.setAttribute('role', 'group');
  board.element.setAttribute('aria-label', t('boardLabel'));
  message.before(board.element);

  let over = false;
  let gone = false;
  /** Counts what the player does, so that the end of an old run cannot interfere with something newer. */
  let turn = 0;

  const say = (text: string): void => {
    message.textContent = text;
  };
  /** Brings the figures, the buttons and the draft in line with the game. */
  const refresh = (): void => {
    count.textContent = String(game.tilts);
    count.nextElementSibling!.textContent = t(game.tilts === 1 ? 'tiltUsed' : 'tiltsUsed');
    undoButton.disabled = restartButton.disabled = game.tilts === 0;
    undoButton.classList.remove('urged');
    host.draft.set(game.tilts === 0 || game.solved || game.lost ? null : ({ level: level.id, tilts: game.history.map(({ platform, to }) => [platform, to] as const) } satisfies Draft));
  };

  async function tilt(platform: number, to: number): Promise<void> {
    if (over) return;
    settleLoss();
    const run = game.tilt(platform, to);
    if (!run) return;
    const mine = ++turn;
    sound.release();
    say('');
    refresh();
    if (run.solved) {
      over = true;
      board.close();
      element.classList.add('over');
      // Saved before the balls have even landed, so leaving early loses nothing.
      const stars = starsFor(game.tilts, level);
      const outcome = progress.record(index, game.tilts, stars);
      await board.play(run);
      await new Promise((resolve) => setTimeout(resolve, 450));
      if (!gone) onFinished({ index, tilts: game.tilts, stars, rest: game.rest, outcome });
      return;
    }
    await board.play(run);
    if (gone || mine !== turn) return;
    if (run.lost) {
      sound.fell();
      settleLoss();
    } else if (game.stuck) {
      say(t('stuck'));
      undoButton.classList.add('urged');
    }
  }

  /** A board that lost a ball cannot be won any more, so the tilt is taken back without asking. */
  function settleLoss(): void {
    if (!game.lost) return;
    game.undo();
    board.show(game.rest);
    say(t('fell'));
    refresh();
  }

  const actions = {
    back: up,
    settings: () => open('options'),
    undo: () => {
      if (over) return;
      turn++;
      board.finish();
      if (!game.undo()) return;
      board.suggest(null);
      board.show(game.rest);
      sound.tap();
      say('');
      refresh();
    },
    restart: () => {
      if (over || game.tilts === 0) return;
      turn++;
      board.finish();
      game.restart();
      board.suggest(null);
      board.show(game.rest);
      sound.tap();
      say('');
      refresh();
    },
    hint: () => {
      if (over) return;
      turn++;
      board.finish();
      settleLoss();
      const hint = hintFor(level.scene, level.solution, game.history);
      if (hint.kind === 'tilt') {
        board.suggest(hint.tilt);
        say(t('hintTilt', { n: Math.abs(degrees(hint.tilt.to)) }));
        return;
      }
      say(t('hintBack', { n: hint.steps }));
      undoButton.classList.add('urged');
    },
  };
  onPress(element, actions);

  const onKey = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('.share')) return;
    if (event.key === 'u') actions.undo();
    else if (event.key === 'h') actions.hint();
    else if (event.key === 'r') actions.restart();
  };
  window.addEventListener('keydown', onKey);

  progress.opened(index);
  refresh();
  if (game.tilts === 0) {
    if (level.tip) say(pick(level.tip));
    if (index === 0 && progress.get(0) === null) board.invite(0);
  }

  return {
    element,
    destroy: () => {
      gone = true;
      window.removeEventListener('keydown', onKey);
      board.destroy();
    },
  };
}

/** Plays a draft again, tilt by tilt. One that does not fit the level is dropped. */
function resume(game: TiltGame, levelId: string, saved: unknown): void {
  const draft = saved as Partial<Draft> | null;
  if (!draft || draft.level !== levelId || !Array.isArray(draft.tilts)) return;
  const fits = draft.tilts.every((tilt: unknown) => Array.isArray(tilt) && game.tilt(Number(tilt[0]), Number(tilt[1]), false) !== null);
  if (!fits || game.solved || game.lost) game.restart();
}
