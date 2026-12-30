import { LANGUAGE_NAMES, LANGUAGES } from '../../../shared/i18n/types';
import { language, setLanguage, t } from '../i18n';
import { music, navigator, progress, sound } from '../services';
import { addChoiceRow, type Choice } from '../ui/controls';
import { addText } from '../ui/text';
import { BaseScene } from './BaseScene';

/** Language, music and sound effects. Opens over any screen and closes back to it. */
export class SettingsScene extends BaseScene {
  constructor() {
    super('Settings');
  }

  /** An overlay is not a place of its own, so it does not report to the navigator. */
  protected override arrive(): void {}

  protected build(): void {
    const { stage, margin } = this;
    const { s } = stage;
    const left = stage.x + margin;
    const width = stage.w - margin * 2;

    this.addTopBar(() => this.close(), false);
    const title = addText(this, left - 2, stage.y + 58, t('settings'), { size: 46 * s, weight: 800, tracking: -0.02 });

    const height = Math.max(74, 88 * s);
    const top = title.y + title.displayHeight + 14 * s;
    const rows: [string, readonly Choice[]][] = [
      [
        t('language'),
        LANGUAGES.map((option) => ({
          name: `language-${option}`,
          label: LANGUAGE_NAMES[option],
          selected: language() === option,
          onPick: () => {
            setLanguage(option);
            this.picked();
          },
        })),
      ],
      [
        t('music'),
        this.onOff('music', music.enabled, (on) => {
          music.setEnabled(on);
          progress.setMusic(on);
        }),
      ],
      [
        t('soundEffects'),
        this.onOff('effects', sound.enabled, (on) => {
          sound.enabled = on;
          progress.setSound(on);
        }),
      ],
    ];
    rows.forEach(([label, choices], i) => {
      const area = { x: left, y: top + i * height, w: width, h: height };
      addChoiceRow(this, { area, label, s, choices }).forEach((button) => this.add_(button));
    });
  }

  private onOff(name: string, on: boolean, set: (on: boolean) => void): Choice[] {
    return [true, false].map((value) => ({
      name: `${name}-${value ? 'on' : 'off'}`,
      label: t(value ? 'on' : 'off'),
      selected: on === value,
      onPick: () => {
        set(value);
        this.picked();
      },
    }));
  }

  private picked(): void {
    sound.tap();
    this.rebuild(false);
  }

  private close(): void {
    sound.tap();
    navigator.closeOptions();
  }
}
