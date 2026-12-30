import { loadFonts } from '../../../shared/fonts/load';
import type { ResultCard } from '../../../shared/share/resultCard';
import { boardOf } from '../core/rules';
import { LEVELS, minimumOf } from '../data/levels';
import { t } from '../i18n';
import { boardSvg } from '../render/art';
import type { Finished } from '../screens/result';

/** Describes a finished level for the platform's result card, with the board as it was left. */
export async function shareCard({ index, moves, stars, position }: Finished): Promise<ResultCard> {
  const level = LEVELS[index]!;
  const picture = new Image();
  picture.src = `data:image/svg+xml,${encodeURIComponent(boardSvg(boardOf(level.layout), position))}`;
  await Promise.all([loadFonts(), picture.decode().catch(() => undefined)]);
  return {
    game: 'NUDGETTO',
    puzzle: t('levelTitle', { n: index + 1 }),
    verdict: t('pathCleared'),
    figures: t('cardFigures', { moves, minimum: minimumOf(level) }),
    stars,
    maxStars: 3,
    draw: (context, area) => {
      const { naturalWidth: w, naturalHeight: h } = picture;
      if (w === 0) return;
      const scale = Math.min(area.w / w, area.h / h);
      context.drawImage(picture, area.x + (area.w - w * scale) / 2, area.y + (area.h - h * scale) / 2, w * scale, h * scale);
    },
  };
}
