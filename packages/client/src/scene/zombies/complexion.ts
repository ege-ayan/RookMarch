import { Color } from "three";

import type { ShownZombie } from "./shown-zombie.ts";

/** The light goes out of them. */
export const DEAD_EYES = new Color("#1a1712");
const BURNT = new Color("#ff9a4a").multiplyScalar(1.3);
const CHARRED = new Color("#6a5144");
/** Multiply the colours of a model, so that no two beside each other are alike. */
const TINTS = ["#ffffff", "#d9e4c8", "#efe0c8", "#c9d3dc", "#b9b39f", "#e9ecd6"].map((color) => new Color(color));
const PLAIN = new Color("#ffffff");

/** Whoever burns flickers. */
export function complexionOf({ stance: { luck, age, stride }, isBurning }: ShownZombie): Color {
  if (!isBurning) {
    return tintOf(luck);
  }
  return Math.sin((age + stride) * 31 + luck * 40) > 0 ? BURNT : CHARRED;
}

export function tintOf(luck: number): Color {
  return TINTS[Math.floor(((luck * 29) % 1) * TINTS.length)] ?? PLAIN;
}
