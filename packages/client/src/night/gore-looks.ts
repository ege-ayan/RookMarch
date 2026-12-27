import type { Position } from "@rookmarch/shared/movement/collision";

import type { Burst } from "../scene/effects/effects-view.ts";

const BLOOD = { dark: "#3d1210", wet: "#651a15" } as const;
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
