import { language, setLanguage } from '../../shared/i18n';
import { isLanguage, LANGUAGE_NAMES, LANGUAGES } from '../../shared/i18n/types';
import type { KeepingStatus } from '../../shared/progress/AccountSync';
import { html } from '../components/html';
import { pageHeader } from '../components/parts';
import { t } from '../i18n';
import type { Page } from './types';

const KEEPING = { connecting: 'keepConnecting', account: 'keepAccount', waiting: 'keepWaiting', browser: 'keepBrowser' } as const satisfies Record<KeepingStatus, string>;

export const preferencesPage: Page = {
  content: ({ progress, counting }) => html`
    ${pageHeader()}
    <main class="page">
      <h1 tabindex="-1">${t('settings')}</h1>
      <fieldset class="choice">
        <legend>${t('language')}</legend>
        ${LANGUAGES.map(
          (option) => html`<button type="button" data-language="${option}" aria-pressed="${String(language() === option)}">${LANGUAGE_NAMES[option]}</button>`,
        )}
      </fieldset>
      <p class="note">${t('soundNote')}</p>
      <section class="saves" aria-labelledby="saves-title">
        <h2 id="saves-title">${t('savesTitle')}</h2>
        <p data-keeping="${progress.keeping}">${t(KEEPING[progress.keeping])}</p>
        <button type="button" data-save="copy">${t('backupCopy')}</button>
        <label for="backup">${t('backupPaste')}</label>
        <textarea id="backup" rows="4" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea>
        <button type="button" data-save="restore">${t('backupRestore')}</button>
        <p class="answer" role="status"></p>
      </section>
      ${counting ? html`<p class="note">${t('countingNote')}</p>` : ''}
    </main>`,

  bind: (root, { progress }) => {
    for (const button of root.querySelectorAll<HTMLButtonElement>('[data-language]')) {
      button.addEventListener('click', () => {
        const choice = button.dataset.language;
        if (isLanguage(choice)) setLanguage(choice);
      });
    }

    const text = root.querySelector<HTMLTextAreaElement>('#backup')!;
    const answer = root.querySelector<HTMLElement>('.answer')!;
    root.querySelector('[data-save=copy]')!.addEventListener('click', async () => {
      const backup = progress.backup();
      try {
        await navigator.clipboard.writeText(backup);
        answer.textContent = t('backupCopied');
      } catch {
        // No access to the clipboard here, so the player copies it by hand.
        text.value = backup;
        text.focus();
        text.select();
        answer.textContent = t('backupByHand');
      }
    });
    root.querySelector('[data-save=restore]')!.addEventListener('click', () => {
      const gained = progress.restore(text.value);
      answer.textContent = gained === null ? t('restoreBad') : t('restored', { n: gained });
      if (gained !== null) text.value = '';
    });
    return progress.onChange(() => {
      const line = root.querySelector<HTMLElement>('[data-keeping]')!;
      line.dataset.keeping = progress.keeping;
      line.textContent = t(KEEPING[progress.keeping]);
    });
  },
};
