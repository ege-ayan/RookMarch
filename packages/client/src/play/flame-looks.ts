import type { Position } from "@rookmarch/shared/movement/collision";
import { Color } from "three";

import type { Burst } from "../scene/effects/effects-view.ts";

const HOT = { color: "#ffd06a", shines: true } as const;
const RED = { color: "#ff6a1e", shines: true } as const;
const SOOT = "#2a2826";

/** What a flamethrower lights up. */
export const FLAME_LIGHT = new Color("#ff8a3a").multiplyScalar(1.5);

/** What comes out of a flamethrower. */
export function flameMuzzle(place: Position, towards: Position): Burst[] {
  return [
    { ...HOT, place, towards, count: 3, size: 0.16, speed: 13, seconds: 0.45, gravity: -1 },
    { ...RED, place, towards, count: 3, size: 0.3, speed: 10, seconds: 0.6, gravity: -2 },
  ];
}

/** What burns for a moment where its stream strikes. */
export function flameImpact(place: Position, towards: Position): Burst[] {
  return [
    { ...HOT, place, towards, count: 2, size: 0.24, speed: 2, seconds: 0.7, gravity: -3 },
    { ...RED, place, towards, count: 3, size: 0.36, speed: 2.4, seconds: 0.8, gravity: -3 },
    { color: SOOT, place, towards, count: 1, size: 0.5, speed: 1.2, seconds: 1.6, gravity: -1.4 },
  ];
}
