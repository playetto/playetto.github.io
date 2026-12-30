import { levelIn as levelOf, Navigator as SharedNavigator, OPTIONS, type Screens } from '../../shared/game/Navigator';
import { LEVELS } from './data/levels';
import { homeScreen } from './screens/home';
import { levelsScreen } from './screens/levels';
import { playScreen } from './screens/play';
import { recordsScreen } from './screens/records';
import { resultScreen, type Finished } from './screens/result';
import type { Services } from './screens/screen';
import { settingsScreen } from './screens/settings';

const SCREENS: Screens<Services, Finished> = {
  levels: LEVELS.length,
  pages: { '': homeScreen, levels: levelsScreen, records: recordsScreen, [OPTIONS]: settingsScreen },
  play: playScreen,
  result: resultScreen,
};

export const levelIn = (address: string): number | null => levelOf(address, LEVELS.length);

export class Navigator extends SharedNavigator<Services, Finished> {
  constructor(stage: HTMLElement, services: Omit<Services, 'open' | 'up'>) {
    super(stage, services, SCREENS);
  }
}
