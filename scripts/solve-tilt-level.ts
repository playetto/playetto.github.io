import { LEVELS } from '../src/games/tilt/data/levels';
import { Lab, leeway, search } from '../src/games/tilt/physics/search';
import { NOTCH } from '../src/games/tilt/physics/types';

/** Lists the shortest solutions of one level, those with the most room for error first: `npx tsx scripts/solve-tilt-level.ts 12 [most tilts]`. */
const [number = 1, most = 3] = process.argv.slice(2).map(Number);
const { scene } = LEVELS[number - 1]!;
const lab = new Lab(scene);
for (let tilts = 1; tilts <= most; tilts++) {
  const { found } = search(scene, tilts, { lab, grain: 1, stopAfter: 400 });
  console.log(`${tilts} tilts: ${found.length === 0 ? 'none' : `${found.length} ways`}`);
  if (found.length === 0) continue;
  const rated = found.map((way) => ({ way: way.tilts, room: leeway(scene, way.tilts) })).sort((a, b) => Math.min(...b.room) - Math.min(...a.room));
  for (const { way, room } of rated.slice(0, 8)) console.log(`  ${way.map(({ platform, to }) => `P${platform + 1} to ${to * NOTCH}°`).join(', ')}   room ${room.map((n) => `${n * NOTCH}°`).join(', ')}   ${JSON.stringify(way)}`);
  break;
}
