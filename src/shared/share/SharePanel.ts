import './share.css';
import { logo } from '../../brand/logo';
import { createTranslator } from '../i18n';
import { renderResultCard, resultText, type ResultCard } from './resultCard';

const t = createTranslator('share');

/**
 * The share screen, for any game. It is ordinary HTML over the game, because a real <img> can be
 * long-pressed to save on any phone, and sharing and copying need real click events.
 *
 * Offers the phone's own share sheet where there is one: with the picture if it takes pictures,
 * otherwise with the text. Copying the text always works as the fallback.
 */
export class SharePanel {
  private root: HTMLElement | null = null;
  private returnFocus: Element | null = null;

  constructor(private readonly onClose: () => void) {}


  async open(card: ResultCard): Promise<void> {
    if (this.root) return;
    const text = resultText(card, import.meta.env.VITE_SHARE_URL);
    const canvas = renderResultCard(card);

    const root = document.createElement('section');
    root.className = 'share';
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', t('title'));
    root.tabIndex = -1;
    root.innerHTML = `
      <header>${logo('symbol', 'light', { label: false })}<h2>${t('title')}</h2><button type="button" data-action="close">${t('close')}</button></header>
      <img alt="" draggable="false" />
      <footer>
        <p role="status">${t('savePicture')}</p>
        <button type="button" data-action="share" hidden>${t('share')}</button>
        <button type="button" data-action="copy" class="quiet">${t('copyText')}</button>
      </footer>`;
    const find = <T extends Element>(selector: string): T => root.querySelector<T>(selector)!;
    const image = find<HTMLImageElement>('img');
    const status = find<HTMLElement>('[role=status]');
    const share = find<HTMLButtonElement>('[data-action=share]');
    const copy = find<HTMLButtonElement>('[data-action=copy]');
    image.src = canvas.toDataURL('image/png');
    image.alt = text;

    const copyText = async (done: string): Promise<void> => {
      status.textContent = (await writeClipboard(text)) ? done : t('copyBlocked');
    };
    find('[data-action=close]').addEventListener('click', () => this.close());
    copy.addEventListener('click', () => void copyText(t('copied')));
    root.addEventListener('keydown', (event) => {
      event.stopPropagation();
      if (event.key === 'Escape') this.close();
    });

    this.returnFocus = document.activeElement;
    this.root = root;
    document.body.append(root);
    root.focus({ preventScroll: true });

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    const file = blob && new File([blob], `${card.game.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`, { type: 'image/png' });
    const payload = [...(file ? [{ files: [file], text }] : []), { text }].find(canShare);
    if (!payload) return;
    share.hidden = false;
    share.addEventListener('click', async () => {
      try {
        await navigator.share(payload);
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return;
        share.hidden = true;
        await copyText(t('shareBlocked'));
      }
    });
  }

  close(): void {
    if (!this.root) return;
    this.root.remove();
    this.root = null;
    if (this.returnFocus instanceof HTMLElement) this.returnFocus.focus({ preventScroll: true });
    this.onClose();
  }
}

/** Frames can expose the share function while their permissions block it, so check both. */
function canShare(payload: ShareData): boolean {
  try {
    const policy = (document as { featurePolicy?: { features(): string[]; allowsFeature(name: string): boolean } }).featurePolicy;
    if (policy?.features().includes('web-share') && !policy.allowsFeature('web-share')) return false;
    if (typeof navigator.share !== 'function') return false;
    // Older phones can share text but have no way to ask what else they take.
    return navigator.canShare?.(payload) ?? !payload.files;
  } catch {
    return false;
  }
}

async function writeClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = document.createElement('textarea');
    field.value = text;
    field.style.cssText = 'position:fixed;opacity:0;user-select:auto;-webkit-user-select:auto';
    document.body.append(field);
    field.select();
    const copied = document.execCommand('copy');
    field.remove();
    return copied;
  }
}
