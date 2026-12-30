import { logo, type Tone } from '../../brand/logo';
import { brandText } from '../i18n';
import { barLink } from './parts';
import { html, nothing, Raw } from './html';

/** The logo as a component. The rules for choosing a tone are in docs/BRAND.md. */
export const primaryLogo = (tone: Tone = 'light'): Raw => new Raw(logo('primary', tone));
export const symbol = (tone: Tone = 'light', className = ''): Raw => new Raw(logo('symbol', tone, { label: false, className }));

/** The brand signs off the homepage: logo, tagline and what this is. */
export const signature = (): Raw => html`<footer class="signature">
  ${primaryLogo('dark')}
  <p class="lead">${brandText('tagline')}</p>
  <p>${brandText('positioning')}</p>
</footer>`;

/** A place with nothing in it yet: the symbol in outline, waiting to be filled, and a way to begin. */
export const emptyState = (text: string, action?: { readonly address: string; readonly label: string }): Raw => html`<div class="empty">
  ${symbol('outline')}
  <p>${text}</p>
  ${action ? barLink(action.address, action.label) : nothing}
</div>`;
