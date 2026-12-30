import type { ScreenServices } from '../../../shared/game/screen';
import type { SoundFx } from '../audio/SoundFx';
import type { ProgressStore } from '../storage/ProgressStore';

export { build, onPress, type Screen } from '../../../shared/game/screen';

/** What every screen may use. */
export interface Services extends ScreenServices {
  readonly progress: ProgressStore;
  readonly sound: SoundFx;
}
