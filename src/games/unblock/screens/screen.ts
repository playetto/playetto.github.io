import type { LevelProgress } from '../../../shared/game/LevelProgress';
import type { ScreenServices } from '../../../shared/game/screen';
import type { SoundFx } from '../audio/SoundFx';

export { build, onPress, type Screen } from '../../../shared/game/screen';

/** What every screen may use. */
export interface Services extends ScreenServices {
  readonly progress: LevelProgress;
  readonly sound: SoundFx;
}
