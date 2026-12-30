import { createTranslator } from '../../../shared/i18n';


export { joined, language, pick, setLanguage } from '../../../shared/i18n';
export const t = createTranslator('sortIt');

/** The name of a ball's colour, for screen readers. */
export const colourName = (ball: number): string => t((['colorT', 'colorG', 'colorB', 'colorS', 'colorM', 'colorR'] as const)[ball]!);

