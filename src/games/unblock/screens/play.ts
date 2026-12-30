import { starsFor } from '../config/scoring';
import { hintFor } from '../core/hint';
import { boardOf, type Move, OUT } from '../core/rules';
import { UnblockGame } from '../core/UnblockGame';
import { chapterOf, LEVELS, minimumOf } from '../data/levels';
import { pick, t } from '../i18n';
import { Board, SNAP } from '../render/Board';
import { ICONS, iconButton } from './parts';
import type { Finished } from './result';
import { build, onPress, type Screen, type Services } from './screen';

/** The moves made so far, kept with the history entry so back, forward and reload return to them. */
interface Draft {
  readonly level: string;
  readonly moves: readonly (readonly [block: number, to: number])[];
}

export function playScreen(services: Services, index: number, onFinished: (finished: Finished) => void): Screen {
  const { host, progress, sound, open, up } = services;
  const level = LEVELS[index]!;
  const spec = boardOf(level.layout);
  const game = new UnblockGame(spec);
  const element = build(
    'play',
    `<header class="head">
      ${iconButton('back', 'back', t('levels'))}
      <h1 tabindex="-1">${t('levelTitle', { n: index + 1 })}<small>${pick(chapterOf(index).name)}</small></h1>
      <p class="count"><strong>0</strong> <span></span><small>${t('ofMinimum', { minimum: minimumOf(level) })}</small></p>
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
  const board = new Board(spec, game.position, { onMove: move, onGrab: () => sound.grab(), onBump: () => sound.bump() });
  message.before(board.element);

  let over = false;
  let gone = false;

  const say = (text: string): void => {
    message.textContent = text;
  };
  /** Brings the figures, the buttons and the draft in line with the game. */
  const refresh = (): void => {
    count.textContent = String(game.moves);
    count.nextElementSibling!.textContent = t(game.moves === 1 ? 'moveUsed' : 'movesUsed');
    undoButton.disabled = restartButton.disabled = game.moves === 0;
    host.draft.set(game.moves === 0 || game.solved ? null : ({ level: level.id, moves: game.history.map(({ block, to }) => [block, to] as const) } satisfies Draft));
  };

  function move(block: number, to: number): void {
    const made = over ? null : game.move(block, to);
    if (!made) {
      // Cannot happen by hand. Whatever is on the screen goes back to what the game has.
      board.show(game.position);
      return;
    }
    say('');
    refresh();
    if (game.solved) {
      void finish(made);
      return;
    }
    sound.place(spec.blocks[block]!.length);
    void board.move(made, game.position, SNAP);
  }

  async function finish(made: Move): Promise<void> {
    over = true;
    element.classList.add('over');
    // Saved before the block has left, so leaving early loses nothing.
    const stars = starsFor(game.moves, level);
    const outcome = progress.record(index, game.moves, stars);
    sound.leave();
    await board.move(made, game.position);
    await new Promise((resolve) => setTimeout(resolve, 260));
    if (!gone) onFinished({ index, moves: game.moves, stars, position: game.position, outcome });
  }

  const actions = {
    back: up,
    settings: () => open('options'),
    undo: () => {
      if (over) return;
      board.drop();
      const last = game.undo();
      if (!last) return;
      void board.move({ block: last.block, to: last.from }, game.position);
      sound.place(spec.blocks[last.block]!.length);
      say('');
      refresh();
    },
    restart: () => {
      if (over || game.moves === 0) return;
      game.restart();
      board.show(game.position);
      sound.tap();
      say('');
      refresh();
    },
    hint: () => {
      if (over) return;
      board.drop();
      const next = hintFor(spec, level.solution, game.position);
      if (!next) return;
      board.suggest(next);
      sound.tap();
      say(inWords(next, spec.blocks[next.block]!.horizontal));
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
  if (game.moves === 0 && level.tip) say(pick(level.tip));

  return {
    element,
    destroy: () => {
      gone = true;
      window.removeEventListener('keydown', onKey);
      board.destroy();
    },
  };
}

/** A hint names one move and no more. */
function inWords({ from, to }: Move, horizontal: boolean): string {
  if (to === OUT) return t('hintOut');
  const n = Math.abs(to - from);
  const way = horizontal ? (to > from ? 'hintRight' : 'hintLeft') : to > from ? 'hintDown' : 'hintUp';
  return t(way, { n });
}

/** Plays a draft again, move by move. One that does not fit the rules is dropped. */
function resume(game: UnblockGame, levelId: string, saved: unknown): void {
  const draft = saved as Partial<Draft> | null;
  if (!draft || draft.level !== levelId || !Array.isArray(draft.moves)) return;
  const fits = draft.moves.every((move: unknown) => Array.isArray(move) && game.move(Number(move[0]), Number(move[1])) !== null);
  if (!fits || game.solved) game.restart();
}
