import type Phaser from 'phaser';
import { COLORS, mix, MUTED } from '../config/theme';
import type { Rect } from '../render/boardArt';
import { GraphicsPen } from '../render/Pen';
import { drawIcon, type IconName } from './icons';
import { Pressable } from './Pressable';
import { addText } from './text';

const PRESSED = mix(COLORS.ivory, COLORS.stone, 0.55);
const DISABLED = mix(COLORS.stone, COLORS.charcoal, 0.12);

interface ControlOptions {
  readonly name: string;
  readonly area: Rect;
  readonly onPress: () => void;
}

/** The one primary action on a screen: a full-width charcoal bar that ends in the END ring. */
export function addBarButton(
  scene: Phaser.Scene,
  options: ControlOptions & { readonly label: string; readonly note?: string; readonly s: number },
): Pressable {
  const { area, label, note, s } = options;
  const g = scene.add.graphics();
  const pen = new GraphicsPen(g);
  const middle = area.y + area.h / 2;
  const ring = barRing(area);
  addText(scene, area.x + 20 * s, middle, label, { size: 21 * s, weight: 700, color: COLORS.ivory, originY: 0.5 });
  if (note) {
    addText(scene, ring.x - ring.radius - 16 * s, middle, note, {
      size: Math.max(14, 16 * s), color: COLORS.stone, originX: 1, originY: 0.5,
    });
  }
  return new Pressable(scene, {
    ...options,
    paint: ({ down }) => {
      g.clear();
      pen.rect(area.x, area.y, area.w, area.h, down ? mix(COLORS.charcoal, COLORS.sage, 0.4) : COLORS.charcoal);
      pen.ring(ring.x, ring.y, ring.radius, 2 * s, COLORS.ivory);
      pen.disc(ring.x, ring.y, ring.radius * 0.4, COLORS.ivory);
    },
  });
}

/** Where the ring sits in a bar button, so the home screen's line can run into it. */
export function barRing(area: Rect): { x: number; y: number; radius: number } {
  const radius = area.h * 0.19;
  return { x: area.x + area.w - area.h * 0.5, y: area.y + area.h / 2, radius };
}

/** A line in an index: label on the left, detail on the right, hairline above. */
export function addRow(
  scene: Phaser.Scene,
  options: ControlOptions & { readonly label: string; readonly note: string; readonly s: number },
): Pressable {
  const { area, label, note, s } = options;
  const g = scene.add.graphics();
  const pen = new GraphicsPen(g);
  const middle = area.y + area.h / 2;
  addText(scene, area.x, middle, label, { size: 19 * s, weight: 700, originY: 0.5 });
  addText(scene, area.x + area.w, middle, note, { size: Math.max(14, 16 * s), color: MUTED, originX: 1, originY: 0.5 });
  return new Pressable(scene, {
    ...options,
    paint: ({ down }) => {
      g.clear();
      if (down) pen.rect(area.x - 12 * s, area.y, area.w + 24 * s, area.h, PRESSED);
      pen.rect(area.x, area.y, area.w, 1, COLORS.charcoal);
    },
  });
}

/** A bare icon with a full-size touch area. */
export function addIconButton(
  scene: Phaser.Scene,
  options: ControlOptions & { readonly icon: IconName; readonly size: number },
): Pressable {
  const { area, size, icon } = options;
  const g = scene.add.graphics();
  const pen = new GraphicsPen(g);
  const x = area.x + area.w / 2;
  const y = area.y + area.h / 2;
  return new Pressable(scene, {
    ...options,
    paint: ({ down }) => {
      g.clear();
      if (down) pen.disc(x, y, area.w / 2, PRESSED);
      drawIcon(pen, icon, x, y, size, COLORS.charcoal);
    },
  });
}

/** A quiet text action, set against the right margin. */
export function addTextLink(
  scene: Phaser.Scene,
  options: { readonly name: string; readonly label: string; readonly right: number; readonly y: number; readonly size: number; readonly onPress: () => void },
): Pressable {
  const { name, label, right, y, size, onPress } = options;
  const text = addText(scene, right, y, label, { size, weight: 700, originX: 1, originY: 0.5 });
  const width = Math.max(64, text.displayWidth + 24);
  return new Pressable(scene, {
    name,
    onPress,
    area: { x: right - width + 12, y: y - 24, w: width, h: 48 },
    paint: ({ down }) => text.setAlpha(down ? 0.5 : 1),
  });
}

export interface Choice {
  /** Name of the control, for the tests. */
  readonly name: string;
  readonly label: string;
  readonly selected: boolean;
  readonly onPick: () => void;
}

/** A setting in an index: its name on the left, two or more choices side by side on the right. */
export function addChoiceRow(
  scene: Phaser.Scene,
  options: { readonly area: Rect; readonly label: string; readonly s: number; readonly choices: readonly Choice[] },
): Pressable[] {
  const { area, label, s, choices } = options;
  const middle = area.y + area.h / 2;
  new GraphicsPen(scene.add.graphics()).rect(area.x, area.y, area.w, 1, COLORS.charcoal);
  addText(scene, area.x, middle, label, { size: Math.max(16, 19 * s), weight: 700, originY: 0.5 });

  const width = Math.max(64, 82 * s);
  const height = Math.max(46, 50 * s);
  const left = area.x + area.w - width * choices.length;
  return choices.map((choice, i) => {
    const box: Rect = { x: left + i * width, y: middle - height / 2, w: width, h: height };
    const g = scene.add.graphics();
    const pen = new GraphicsPen(g);
    addText(scene, box.x + box.w / 2, middle, choice.label, {
      size: Math.max(14, 16 * s), weight: choice.selected ? 700 : 500, originX: 0.5, originY: 0.5,
      color: choice.selected ? COLORS.ivory : COLORS.charcoal,
    });
    return new Pressable(scene, {
      name: choice.name,
      area: box,
      onPress: () => {
        if (!choice.selected) choice.onPick();
      },
      paint: ({ down }) => {
        g.clear();
        if (choice.selected) pen.rect(box.x, box.y, box.w, box.h, COLORS.charcoal);
        else {
          if (down) pen.rect(box.x, box.y, box.w, box.h, PRESSED);
          const corners = [
            { x: box.x + 0.5, y: box.y + 0.5 }, { x: box.x + box.w - 0.5, y: box.y + 0.5 },
            { x: box.x + box.w - 0.5, y: box.y + box.h - 0.5 }, { x: box.x + 0.5, y: box.y + box.h - 0.5 },
          ];
          pen.line([...corners, corners[0]!], 1, COLORS.charcoal);
        }
      },
    });
  });
}

export interface ToolButton {
  readonly name: string;
  readonly label: string;
  readonly icon: IconName;
  readonly onPress: () => void;
  readonly enabled?: boolean;
  readonly repeat?: boolean;
}

/** Equal columns of icon over label, ruled like a table. Used for secondary actions. */
export function addToolbar(scene: Phaser.Scene, area: Rect, s: number, tools: readonly ToolButton[]): Pressable[] {
  const width = area.w / tools.length;
  const rules = scene.add.graphics().setDepth(1);
  const rulePen = new GraphicsPen(rules);
  rulePen.rect(area.x, area.y, area.w, 1, COLORS.charcoal);
  for (let i = 1; i < tools.length; i++) {
    rulePen.rect(area.x + i * width, area.y + area.h * 0.2, 1, area.h * 0.6, COLORS.stone);
  }

  return tools.map((tool, i) => {
    const cell: Rect = { x: area.x + i * width, y: area.y, w: width, h: area.h };
    const g = scene.add.graphics();
    const pen = new GraphicsPen(g);
    const x = cell.x + cell.w / 2;
    const label = addText(scene, x, cell.y + cell.h * 0.74, tool.label, {
      size: Math.max(13, 14 * s), weight: 500, originX: 0.5, originY: 0.5,
    });
    return new Pressable(scene, {
      ...tool,
      area: cell,
      paint: ({ down, enabled }) => {
        g.clear();
        if (down) pen.rect(cell.x + 1, cell.y + 1, cell.w - 1, cell.h - 1, PRESSED);
        drawIcon(pen, tool.icon, x, cell.y + cell.h * 0.38, 25 * s, enabled ? COLORS.charcoal : DISABLED);
        label.setAlpha(enabled ? 1 : 0.35);
      },
    });
  });
}
