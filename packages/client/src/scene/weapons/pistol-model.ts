import type { ModelBox } from "../solid/box-model.ts";
import { SIGHT_HEIGHT } from "./sights.ts";
import { type WeaponBox, WeaponPart } from "./weapon-part.ts";

const STEEL = "#3b3f44";
const DARK = "#24272b";
const BRIGHT_STEEL = "#7d838b";

/** Low sights on a riser, so that the eye finds them where it does on every other weapon. */
function smallSights(front: number, rear: number, top: number): ModelBox[] {
  return [
    { from: [-0.16, top, front], to: [0.16, SIGHT_HEIGHT, front + 0.5], color: BRIGHT_STEEL },
    { from: [-0.55, top, rear], to: [0.55, SIGHT_HEIGHT - 0.6, rear + 0.6], color: DARK },
    { from: [-0.55, top, rear], to: [-0.25, SIGHT_HEIGHT, rear + 0.6], color: DARK },
    { from: [0.25, top, rear], to: [0.55, SIGHT_HEIGHT, rear + 0.6], color: DARK },
  ];
}

/** Square and heavy. Measured from its grip, in voxels of 2 cm. */
export const COLT_MODEL: readonly WeaponBox[] = [
  { from: [-0.7, -4.2, -0.4], to: [0.7, 0.8, 1.9], color: "#5a3a22" },
  { from: [-0.5, -4.5, -0.6], to: [0.5, 0.9, 2.1], color: STEEL },
  { from: [-0.45, -4.4, -0.1], to: [0.45, 0.4, 1.6], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-0.6, 0.6, -6.4], to: [0.6, 1.4, 2.2], color: STEEL },
  { from: [-0.75, 1.4, -8.2], to: [0.75, 3, 2.6], color: STEEL, part: WeaponPart.bolt },
  { from: [-0.35, 1.7, -8.6], to: [0.35, 2.4, -8.2], color: BRIGHT_STEEL },
  { from: [0.72, 1.9, -2.6], to: [0.8, 2.7, -0.4], color: DARK, part: WeaponPart.bolt },
  { from: [-0.3, -1, -3], to: [0.3, -0.6, -0.4], color: STEEL },
  { from: [-0.3, -1, -3.2], to: [0.3, 0.8, -2.8], color: STEEL },
  { from: [-0.3, 1.8, 2.6], to: [0.3, 2.9, 3.3], color: DARK },
  ...smallSights(-7.8, 1.6, 3),
];

/** A thin bare barrel, a slanted grip, and the two knobs of its toggle. */
export const LUGER_MODEL: readonly WeaponBox[] = [
  { from: [-0.65, -2, -0.2], to: [0.65, 0.8, 1.7], color: "#4d3220" },
  { from: [-0.65, -4.4, 0.6], to: [0.65, -2, 2.5], color: "#4d3220" },
  { from: [-0.45, -4.6, 0.8], to: [0.45, 0.4, 2.2], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-0.55, 0.6, -4], to: [0.55, 2.4, 2.6], color: DARK },
  { from: [-0.35, 1.2, -10], to: [0.35, 2, -4], color: DARK },
  { from: [-0.5, 1, -10.4], to: [0.5, 2.3, -9.6], color: STEEL },
  { from: [-1.1, 1.9, 0.2], to: [1.1, 2.9, 1.2], color: STEEL, part: WeaponPart.bolt },
  { from: [-0.4, 2.4, -3], to: [0.4, 2.9, 2.8], color: STEEL },
  { from: [-0.3, -1, -2.8], to: [0.3, -0.6, -0.2], color: DARK },
  { from: [-0.3, -1, -3], to: [0.3, 0.6, -2.6], color: DARK },
  ...smallSights(-10, 2.4, 2.3),
];

/** Slim and plain, with ribs on its grips. */
export const TOKAREV_MODEL: readonly WeaponBox[] = [
  { from: [-0.65, -4.2, -0.2], to: [0.65, 0.8, 1.8], color: "#2b2320" },
  { from: [-0.45, -4.5, -0.4], to: [0.45, 0.9, 2], color: STEEL },
  { from: [-0.4, -4.6, 0], to: [0.4, 0.4, 1.6], color: BRIGHT_STEEL, part: WeaponPart.magazine },
  { from: [-0.5, 0.6, -5.6], to: [0.5, 1.4, 2.2], color: STEEL },
  { from: [-0.6, 1.4, -8.6], to: [0.6, 2.9, 2.6], color: DARK, part: WeaponPart.bolt },
  { from: [-0.3, 1.7, -9], to: [0.3, 2.3, -8.6], color: BRIGHT_STEEL },
  ...[0.4, 1.2, 2].map(
    (z): WeaponBox => ({ from: [-0.66, 1.6, z], to: [0.66, 2.7, z + 0.3], color: STEEL, part: WeaponPart.bolt }),
  ),
  { from: [-0.3, -1, -2.9], to: [0.3, -0.6, -0.2], color: STEEL },
  { from: [-0.3, -1, -3.1], to: [0.3, 0.8, -2.7], color: STEEL },
  { from: [-0.7, -2.4, 0.4], to: [0.7, -1.4, 1.2], color: "#7c2f26" },
  ...smallSights(-8.2, 1.8, 2.9),
];
