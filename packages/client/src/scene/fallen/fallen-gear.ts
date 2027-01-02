import type { ModelBox, Solid } from "../solid/box-model.ts";
import { box, tiers } from "../solid/shapes.ts";

const DARK = "#2a2c28";
const LEATHER = "#3a2a1c";
const RUBBER = "#1f1c19";
const STEEL = "#5b6058";

/** Over both shoulders, from the belt in front to the belt behind. */
export function slings(color: string): Solid[] {
  return [-1.9, 1.9].map((x) =>
    tiers(
      [
        { y: 1.2, x, half: 0.4, z: [-2.15, 2.15] },
        { y: 7, x: x * 0.95, half: 0.4, z: [-2.38, 2.28] },
        { y: 10.05, x: x * 0.85, half: 0.4, z: [-1.6, 1.5] },
      ],
      color,
    ),
  );
}

/** The set on the back of a radio operator, with its long aerial. */
export const RADIO: readonly Solid[] = [
  tiers(
    [
      { y: -0.2, half: 2.7, z: [2, 4.9], cut: 0.3 },
      { y: 8.4, half: 2.7, z: [2, 4.9], cut: 0.3 },
    ],
    "#4c5438",
  ),
  box([-2.8, 5.4, 1.95], [2.8, 5.8, 5], "#3a412b"),
  box([-1.9, 6.3, 4.85], [1.2, 7.8, 5.1], DARK),
  box([-1.6, 1, 4.85], [-0.4, 2.2, 5.15], DARK),
  box([0.4, 1, 4.85], [1.6, 2.2, 5.15], DARK),
  box([1.9, 8.3, 3.2], [2.15, 21, 3.45], "#22241f"),
  ...slings("#8c8460"),
];
/** It still sends. */
export const RADIO_LAMP: readonly Solid[] = [box([-2.1, 8.4, 2.8], [-1.3, 9.1, 3.6], "#ffffff")];

export const HEADPHONES: readonly Solid[] = [
  ...[-1, 1].map((side) =>
    tiers(
      [
        { y: 1.7, x: side * 2.35, half: 0.45, z: [-0.8, 1], cut: 0.2 },
        { y: 3.6, x: side * 2.35, half: 0.45, z: [-0.8, 1], cut: 0.2 },
      ],
      RUBBER,
    ),
  ),
  box([-2.3, 3.5, -0.2], [-2, 5.7, 0.3], RUBBER),
  box([2, 3.5, -0.2], [2.3, 5.7, 0.3], RUBBER),
  box([-2.3, 5.5, -0.2], [2.3, 5.85, 0.3], RUBBER),
];

/** A link of the track of a tank, with its pin. */
function link(x: number, y: number, z: number): ModelBox[] {
  const width = 2.3;
  return [
    box([x, y, z], [x + width, y + 1.5, z + 0.7], "#4e4a43"),
    box([x + 0.25, y + 0.45, z - 0.3], [x + width - 0.25, y + 1, z + 0.1], "#6b655a"),
    box([x + 0.3, y + 1.5, z + 0.1], [x + width - 0.3, y + 1.8, z + 0.6], "#34302b"),
  ];
}

/** Track links across the chest and steel on the shoulders. */
export const LINKS: readonly Solid[] = [
  ...[0, 1, 2, 3, 4].flatMap((step) => link(-3.1 + step * 0.95, 8.2 - step * 1.75, -2.95)),
  ...[-1, 1].map((side) =>
    tiers(
      [
        { y: 8, x: side * 3.9, half: 1.7, z: [-2, 2], cut: 0.5 },
        { y: 10.2, x: side * 3.3, half: 1.5, z: [-1.8, 1.8], cut: 0.6 },
      ],
      STEEL,
    ),
  ),
  ...slings(LEATHER),
];

/** Full, and not meant to be shot at. */
export const FUEL_DRUM: readonly Solid[] = [
  tiers(
    [
      { y: 0, half: 2.3, z: [2, 5.4], cut: 0.9 },
      { y: 7.6, half: 2.3, z: [2, 5.4], cut: 0.9 },
    ],
    "#6f3b2b",
  ),
  box([-2.5, 2, 1.9], [2.5, 2.5, 5.6], DARK),
  box([-2.5, 5.2, 1.9], [2.5, 5.7, 5.6], DARK),
];

export const FOREARM_GUARD: readonly Solid[] = [
  tiers(
    [
      { y: -3.9, half: 1.4, z: [-1.4, 1.4], cut: 0.4 },
      { y: -0.4, half: 1.45, z: [-1.5, 1.5], cut: 0.4 },
    ],
    STEEL,
  ),
  box([-1.5, -2.6, -1.6], [1.5, -2.2, 1.6], "#34302b"),
];

export const VISOR: readonly Solid[] = [
  tiers(
    [
      { y: 3.8, half: 2.75, z: [-3, 2.9], cut: 1.1 },
      { y: 5.6, half: 2.5, z: [-2.5, 2.6], cut: 1.1 },
      { y: 6.8, half: 1.7, z: [-1.7, 1.8], cut: 0.9 },
      { y: 7.2, half: 0.9, z: [-0.9, 1], cut: 0.4 },
    ],
    "#4b5148",
  ),
  tiers(
    [
      { y: 0.3, half: 2.2, z: [-2.9, -2.1], cut: 0.3 },
      { y: 2.55, half: 2.45, z: [-3, -2], cut: 0.3 },
    ],
    STEEL,
  ),
  box([-1.5, 1.2, -3.1], [1.5, 1.45, -2.8], DARK),
];
