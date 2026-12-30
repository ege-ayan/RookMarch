import { BreachKind } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";

import type { Burst } from "../scene/effects/effects-view.ts";

const BLOOD = { dark: "#3d1210", wet: "#651a15" } as const;
const BILE = { bright: "#7fd63a", dark: "#4d6b2a", mist: "#5f7a45" } as const;
const FLESH = "#7a3a30";
const ROT = "#66734f";
const EARTH = "#54432e";
const UP: Position = [0, 1, 0];

/** What a hit throws out of one of the dead. */
export function woundBurst(place: Position, towards: Position): Burst[] {
  return [
    { place, towards, color: BLOOD.wet, count: 9, size: 0.1, speed: 3.4, seconds: 0.6 },
    { place, towards, color: ROT, count: 3, size: 0.08, speed: 2.6, seconds: 0.5 },
  ];
}

/** Chunks fly where something was torn off. `strength` is 1 for a head. */
export function goreBursts(place: Position, towards: Position, strength: number): Burst[] {
  const count = (pieces: number): number => Math.round(pieces * strength);
  return [
    { place, towards: UP, color: BLOOD.dark, count: count(16), size: 0.14, speed: 3.6, seconds: 1 },
    { place, towards, color: BLOOD.wet, count: count(20), size: 0.12, speed: 5, seconds: 0.9 },
    { place, towards, color: FLESH, count: count(7), size: 0.2, speed: 4, seconds: 1.3 },
  ];
}

/** Earth that is thrown up where one of them digs its way out, or sinks back. */
export function graveBurst([x, y, z]: Position): Burst {
  const place: Position = [x + (Math.random() - 0.5) * 0.7, y + 0.1, z + (Math.random() - 0.5) * 0.7];
  return { place, towards: UP, color: EARTH, count: 3, size: 0.2, speed: 3, seconds: 0.7 };
}

/** What breaks where one of them comes in. */
const DEBRIS: Readonly<Record<BreachKind, { color: string; height: number; size: number; shines?: boolean }>> = {
  [BreachKind.window]: { color: "#b8d8e4", height: 1.2, size: 0.12, shines: true },
  [BreachKind.ground]: { color: EARTH, height: 0.1, size: 0.2 },
  [BreachKind.ceiling]: { color: "#8f8878", height: 2.6, size: 0.22 },
  [BreachKind.chimney]: { color: "#1d1a18", height: 0.7, size: 0.4 },
  [BreachKind.lift]: { color: "#5f6a62", height: 0.3, size: 0.5 },
  [BreachKind.drawer]: { color: "#a9c4cc", height: 0.4, size: 0.5 },
};

export function entranceBurst(breach: BreachKind, [x, y, z]: Position): Burst {
  const { height, ...look } = DEBRIS[breach];
  const spread = (): number => (Math.random() - 0.5) * 1.1;
  return { place: [x + spread(), y + height, z + spread()], towards: UP, ...look, count: 3, speed: 2.6, seconds: 0.8 };
}

/** A drowned one goes off like a bag of green water. */
export function bileBursts(place: Position): Burst[] {
  return [
    { place, towards: UP, color: BILE.bright, shines: true, count: 60, size: 0.2, speed: 7, seconds: 1.1 },
    { place, towards: UP, color: BILE.dark, count: 40, size: 0.32, speed: 5, seconds: 1.4 },
    { place, towards: UP, color: BLOOD.wet, count: 14, size: 0.2, speed: 6, seconds: 1.2 },
    { place, towards: UP, color: BILE.mist, count: 18, size: 0.9, speed: 1.6, seconds: 1.8, gravity: -0.4 },
  ];
}

/** One bubble of what is left of it on the ground. */
export function bubbleBurst(place: Position): Burst {
  return { place, towards: UP, color: BILE.bright, shines: true, count: 1, size: 0.12, speed: 1.6, seconds: 0.6 };
}

/** Splinters of a door, or sparks of iron. */
export function doorBursts(place: Position, towards: Position, isWood: boolean): Burst[] {
  const splinters = {
    place,
    towards,
    color: isWood ? "#7b5a36" : "#45463f",
    count: 34,
    size: 0.18,
    speed: 6,
    seconds: 1.2,
  };
  const sparks = { place, towards, color: "#ffc46a", shines: true, count: 40, size: 0.08, speed: 11, seconds: 0.5 };
  return isWood ? [splinters] : [splinters, sparks];
}

/** Earth flies from under something heavy. */
export function scrapedBurst([x, y, z]: Position): Burst {
  return { place: [x, y + 0.15, z], towards: UP, color: EARTH, count: 5, size: 0.26, speed: 3.5, seconds: 0.8 };
}

/** Smoke from the pipes on a back, and now and then a spark. */
export function furnaceBursts([x, y, z]: Position, yaw: number, size: number): Burst[] {
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const side = Math.random() < 0.5 ? -0.21 : 0.21;
  const [aside, behind, up] = [side * size, 0.22 * size, 1.75 * size];
  const place: Position = [x + cos * aside + sin * behind, y + up, z - sin * aside + cos * behind];
  return [
    { place, towards: UP, color: "#2a2826", count: 1, size: 0.55, speed: 1.4, seconds: 1.9, gravity: -1 },
    { place, towards: UP, color: "#ff9a3a", shines: true, count: 1, size: 0.1, speed: 2.6, seconds: 0.8, gravity: -1 },
  ];
}
