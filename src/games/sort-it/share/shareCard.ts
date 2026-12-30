import { loadFonts } from '../../../shared/fonts/load';
import type { ResultCard } from '../../../shared/share/resultCard';
import { LEVELS } from '../data/levels';
import { t } from '../i18n';
import { rackSize, rackSvg } from '../render/art';
import type { Finished } from '../screens/result';

/** Describes a finished level for the platform's result card. The picture is the same art as the board. */
export async function shareCard({ index, moves, stars, position }: Finished, marks: boolean): Promise<ResultCard> {
  const tubes = position.filter((tube) => tube.length > 0);
  const { width, height } = rackSize(tubes.length);
  const picture = new Image();
  picture.src = `data:image/svg+xml,${encodeURIComponent(rackSvg(tubes, { marks }))}`;
  await Promise.all([loadFonts(), picture.decode().catch(() => undefined)]);
  return {
    game: 'SORTETTO',
    puzzle: t('levelTitle', { n: index + 1 }),
    verdict: t('wellSorted'),
    figures: t('cardFigures', { moves, par: LEVELS[index]!.par }),
    stars,
    maxStars: 3,
    draw: (context, area) => {
      const scale = Math.min(area.w / width, area.h / height, 1.3);
      if (picture.naturalWidth > 0) context.drawImage(picture, area.x, area.y + (area.h - height * scale) / 2, width * scale, height * scale);
    },
  };
}
