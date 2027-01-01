import { Affliction, type Afflictions } from "@rookmarch/shared/night/afflictions";
import { Color } from "three";

import { shining } from "../solid/solid-material.ts";
import { LOOKS } from "./zombie-looks.ts";
import type { Stance } from "./zombie-rig.ts";

/** The light goes out of them. */
export const DEAD_EYES = new Color("#1a1712");
/** What is seen of an affliction. */
const STRUCK = shining(new Color("#a8dcff").multiplyScalar(1.6));
const FROZEN = new Color("#8fc6e0");
const BURNT = new Color("#ff9a4a").multiplyScalar(1.3);
const CHARRED = new Color("#6a5144");
/** Multiply the colours of a model, so that no two beside each other are alike. */
const TINTS = ["#ffffff", "#d9e4c8", "#efe0c8", "#c9d3dc", "#b9b39f", "#e9ecd6"].map((color) => new Color(color));

/** How somebody looks whom something has happened to: burning, frozen or struck by lightning. */
export function complexionOf({ kind, luck, age, stride }: Stance, afflictions: Afflictions): Color {
  const own = LOOKS[kind].skin ?? tintOf(luck);
  if (afflictions === 0) {
    return own;
  }
  const flicker = Math.sin((age + stride) * 31 + luck * 40);
  if ((afflictions & Affliction.shock) !== 0) {
    return flicker > 0 ? STRUCK : own;
  }
  if ((afflictions & Affliction.chill) !== 0) {
    return FROZEN;
  }
  return flicker > 0 ? BURNT : CHARRED;
}

export function tintOf(luck: number): Color {
  return oneOf(TINTS, luck * 29);
}

/** Takes one by the part of a number behind the point. */
export function oneOf<Item>(items: readonly [Item, ...Item[]] | readonly Item[], number: number): Item {
  const item = items[Math.floor((number % 1) * items.length)] ?? items[0];
  if (item === undefined) {
    throw new RangeError("There is nothing to take.");
  }
  return item;
}
