import type { Position } from "@rookmarch/shared/movement/collision";

import type { Burst } from "../scene/effects/effects-view.ts";

const BLOOD = { dark: "#3d1210", wet: "#651a15" } as const;
const FLESH = "#7a3a30";
const ROT = "#66734f";
const EARTH = "#54432e";
const FLAME = { hot: "#ffd06a", red: "#ff6a1e", smoke: "#2a2826" } as const;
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

/** Earth that is thrown up where one of them digs its way out. */
export function graveBurst([x, y, z]: Position): Burst {
  const place: Position = [x + (Math.random() - 0.5) * 0.7, y + 0.1, z + (Math.random() - 0.5) * 0.7];
  return { place, towards: UP, color: EARTH, count: 3, size: 0.2, speed: 3, seconds: 0.7 };
}

/** Earth flies from under something heavy. */
export function scrapedBurst([x, y, z]: Position): Burst {
  return { place: [x, y + 0.15, z], towards: UP, color: EARTH, count: 5, size: 0.26, speed: 3.5, seconds: 0.8 };
}

/** Flames that lick at a body so tall, in metres. */
export function flameBursts([x, y, z]: Position, height: number): Burst[] {
  const spread = (): number => (Math.random() - 0.5) * 0.36 * height;
  const place: Position = [x + spread(), y + Math.random() * height, z + spread()];
  return [
    { place, towards: UP, color: FLAME.hot, shines: true, count: 1, size: 0.2, speed: 2, seconds: 0.5, gravity: -3 },
    { place, towards: UP, color: FLAME.red, shines: true, count: 1, size: 0.28, speed: 1.4, seconds: 0.6, gravity: -3 },
    { place, towards: UP, color: FLAME.smoke, count: 1, size: 0.36, speed: 1.2, seconds: 1.3, gravity: -1.2 },
  ];
}

/** A giant leaves this world, and takes its light with it. */
export function farewellBursts([x, y, z]: Position, size: number): Burst[] {
  return [0.4, 1, 1.6].flatMap((height): Burst[] => {
    const place: Position = [x, y + height * size, z];
    return [
      { place, towards: UP, color: "#ffd06a", shines: true, count: 60, size: 0.22, speed: 9, seconds: 1.8, gravity: 3 },
      { place, towards: UP, color: "#651a15", count: 40, size: 0.32, speed: 7, seconds: 1.6 },
      { place, towards: UP, color: FLAME.smoke, count: 16, size: 1.2, speed: 2, seconds: 2.6, gravity: -0.6 },
    ];
  });
}
