import { starsFor } from '../config/scoring';
import type { Move, MoveError } from '../core/rules';
import { SortGame } from '../core/SortGame';
import { solve } from '../core/solver';
import { chapterOf, LEVELS } from '../data/levels';
import { positionOf } from '../data/position';
import { pick, t } from '../i18n';
import { Board } from '../render/Board';
import { ICONS, iconButton } from './parts';
import type { Finished } from './result';
import { build, onPress, type Screen, type Services } from './screen';

/** The moves made so far, kept with the history entry so back, forward and reload return to them. */
interface Draft {
  readonly level: string;
  readonly moves: readonly (readonly [from: number, to: number])[];
}

/** A second tap on the same tube within this time is a finger bouncing, not a decision. Milliseconds. */
const BOUNCE = 220;

const REFUSALS: Partial<Record<MoveError, 'refusedColor' | 'refusedFull'>> = { colour: 'refusedColor', full: 'refusedFull' };

export function playScreen(services: Services, index: number, onFinished: (finished: Finished) => void): Screen {
  const { host, progress, sound, open, up } = services;
  const level = LEVELS[index]!;
  const game = new SortGame(positionOf(level));
  const element = build(
    'play',
    `<header class="head">
      ${iconButton('back', 'back', t('levels'))}
      <h1 tabindex="-1">${t('levelTitle', { n: index + 1 })}<small>${pick(chapterOf(index).name)}</small></h1>
      <p class="count"><strong>0</strong> <span>${t('movesUsed')}</span><small>${t('ofPar', { par: level.par })}</small></p>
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
  const board = new Board(game.position, progress.marks, tap);
  message.before(board.element);

  let selected: number | null = null;
  let lastTap = { tube: -1, at: 0 };
  let over = false;
  let gone = false;

  const say = (text: string): void => {
    message.textContent = text;
  };
  const select = (tube: number | null): void => {
    selected = tube;
    board.select(tube);
  };
  /** Brings the figures, the buttons and the draft in line with the game. */
  const refresh = (): void => {
    count.textContent = String(game.moves);
    undoButton.disabled = restartButton.disabled = game.moves === 0;
    undoButton.classList.remove('urged');
    board.suggest(null);
    host.draft.set(game.moves === 0 || game.solved ? null : ({ level: level.id, moves: game.history.map(({ from, to }) => [from, to] as const) } satisfies Draft));
  };

  function tap(tube: number): void {
    if (over) return;
    const now = performance.now();
    const bounced = lastTap.tube === tube && now - lastTap.at < BOUNCE;
    lastTap = { tube, at: now };
    if (selected === null) {
      // The ball is still on its way into this tube, so this is the end of a double tap.
      if (board.landingIn === tube && bounced) return;
      board.suggest(null);
      if (game.position[tube]!.length === 0) {
        refuse(tube, t('refusedEmpty'));
        return;
      }
      say('');
      select(tube);
      sound.lift();
      return;
    }
    if (selected === tube) {
      if (bounced) return;
      select(null);
      sound.putDown();
      return;
    }
    const result = game.move(selected, tube);
    if (!result.ok) {
      select(null);
      refuse(tube, t(REFUSALS[result.reason] ?? 'refusedColor'));
      return;
    }
    selected = null;
    say('');
    refresh();
    const { time, landed } = board.move(result.move);
    sound.land(game.position[tube]!.length, time);
    if (result.completedTube) sound.seal(time + 0.06);
    if (result.solved) void finish(landed);
    else if (game.stuck) {
      say(t('stuck'));
      undoButton.classList.add('urged');
    }
  }

  function refuse(tube: number, reason: string): void {
    board.refuse(tube);
    sound.refused();
    say(reason);
  }

  async function finish(landed: Promise<void>): Promise<void> {
    over = true;
    element.classList.add('over');
    // Saved before the celebration, so leaving early loses nothing.
    const stars = starsFor(game.moves, level);
    const outcome = progress.record(index, game.moves, stars);
    await landed;
    await board.cheer();
    if (!gone) onFinished({ index, moves: game.moves, stars, position: game.position, outcome });
  }

  const actions = {
    back: up,
    settings: () => open('options'),
    undo: () => {
      if (over) return;
      const move = game.undo();
      if (!move) return;
      selected = null;
      const { time } = board.move({ from: move.to, to: move.from });
      sound.land(game.position[move.from]!.length, time);
      say('');
      refresh();
    },
    restart: () => {
      if (over || game.moves === 0) return;
      const undone = [...game.history].reverse();
      game.restart();
      selected = null;
      board.restart(undone);
      sound.putDown();
      say('');
      refresh();
    },
    hint: () => {
      if (over) return;
      select(null);
      board.finish();
      const solution = solve(game.position);
      if (solution.status === 'solved') {
        const move = solution.moves[0]!;
        board.suggest(move);
        say(t('hintMove', { to: move.to + 1 }));
        return;
      }
      say(t('hintBack', { n: stepsBackToSolvable(game) }));
      undoButton.classList.add('urged');
    },
  };
  onPress(element, actions);

  const onKey = (event: KeyboardEvent): void => {
    if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('.share')) return;
    const tube = Number(event.key) - 1;
    if (event.key === 'Escape' && selected !== null) select(null);
    else if (Number.isInteger(tube) && tube >= 0 && tube < level.tubes.length) {
      board.button(tube).focus({ preventScroll: true });
      tap(tube);
    } else if (event.key === 'u') actions.undo();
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

/** Plays a draft again, move by move. One that does not fit the rules is dropped. */
function resume(game: SortGame, levelId: string, saved: unknown): void {
  const draft = saved as Partial<Draft> | null;
  if (!draft || draft.level !== levelId || !Array.isArray(draft.moves)) return;
  const fits = draft.moves.every((move: unknown) => Array.isArray(move) && game.move(Number(move[0]), Number(move[1])).ok);
  if (!fits || game.solved) game.restart();
}

/** How many moves to take back until the level can be solved again. */
export function stepsBackToSolvable({ start, history }: Pick<SortGame, 'start' | 'history'>): number {
  const past = new SortGame(start);
  const moves: readonly Move[] = history;
  for (const { from, to } of moves) past.move(from, to);
  let steps = 0;
  while (solve(past.position).status !== 'solved' && past.undo()) steps++;
  return steps;
}
