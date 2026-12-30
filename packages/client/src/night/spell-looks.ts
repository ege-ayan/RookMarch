import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";

import type { Burst } from "../scene/effects/effects-view.ts";

const UP: Position = [0, 1, 0];
const FLAME = { hot: "#ffd06a", red: "#ff6a1e", smoke: "#2a2826" } as const;
const FROST = { bright: "#c9ecf6", mist: "#7fa3b4" } as const;
const SPARK = "#9fdcff";
const DUST = "#7d745f";
const STONE = "#5a564c";

function around([x, y, z]: Position, metres: number, height: number): Position {
  const spread = (): number => (Math.random() - 0.5) * 2 * metres;
  return [x + spread(), y + Math.random() * height, z + spread()];
}

/** Flames that lick at a body so tall, in metres. */
export function flameBursts(feet: Position, height: number): Burst[] {
  const place = around(feet, height * 0.18, height);
  return [
    { place, towards: UP, color: FLAME.hot, shines: true, count: 1, size: 0.2, speed: 2, seconds: 0.5, gravity: -3 },
    { place, towards: UP, color: FLAME.red, shines: true, count: 1, size: 0.28, speed: 1.4, seconds: 0.6, gravity: -3 },
    { place, towards: UP, color: FLAME.smoke, count: 1, size: 0.36, speed: 1.2, seconds: 1.3, gravity: -1.2 },
  ];
}

/** Cold that sinks from a body to the ground. */
export function chillBurst(feet: Position, height: number): Burst {
  const place = around(feet, height * 0.22, height * 0.8);
  return { place, towards: UP, color: FROST.bright, count: 1, size: 0.12, speed: 0.3, seconds: 0.9, gravity: 1.2 };
}

export function sparkBurst(feet: Position, height: number): Burst {
  const place = around(feet, height * 0.2, height);
  return { place, towards: UP, color: SPARK, shines: true, count: 3, size: 0.07, speed: 4.5, seconds: 0.25 };
}

/** What a mouth lets out that is `height` metres up. */
export function breathBursts([x, y, z]: Position, yaw: number, height: number): Burst[] {
  const towards = directionOf(yaw + (Math.random() - 0.5) * 0.7, -0.12 - Math.random() * 0.12);
  const place: Position = [x + towards[0] * 0.8, y + height, z + towards[2] * 0.8];
  const stream = { place, towards, speed: 12 + Math.random() * 5, seconds: 0.95, gravity: 1.5 } as const;
  return [
    { ...stream, color: FLAME.hot, shines: true, count: 3, size: 0.26 },
    { ...stream, color: FLAME.red, shines: true, count: 3, size: 0.42 },
    { ...stream, color: FLAME.smoke, count: 1, size: 0.6 },
  ];
}

/** Air that shakes around a mouth that sings. */
export function noteBurst(feet: Position, height: number): Burst {
  const [x, y, z] = feet;
  const turn = Math.random() * Math.PI * 2;
  const towards: Position = [Math.cos(turn), 0.1, Math.sin(turn)];
  const place: Position = [x + towards[0] * 0.5, y + height * 0.9, z + towards[2] * 0.5];
  return { place, towards, color: "#ff9ac0", shines: true, count: 1, size: 0.12, speed: 9, seconds: 0.9, gravity: 0 };
}

/** The ground jumps up in a ring around whatever has come down on it. */
export function quakeBursts([x, y, z]: Position, size: number): Burst[] {
  const spokes = 14;
  return Array.from({ length: spokes }, (_, index): Burst[] => {
    const turn = (index / spokes) * Math.PI * 2;
    const towards: Position = [Math.cos(turn), 0.35, Math.sin(turn)];
    const place: Position = [x + towards[0] * size * 0.5, y + 0.15, z + towards[2] * size * 0.5];
    return [
      { place, towards, color: DUST, count: 5, size: 0.4, speed: 5 + size * 2, seconds: 1.1, gravity: 2 },
      { place, towards, color: STONE, count: 2, size: 0.2, speed: 6 + size * 2, seconds: 1 },
    ];
  }).flat();
}

/** What makes one of the great ones whole again. */
export function mendingBurst(feet: Position, height: number): Burst {
  const place = around(feet, height * 0.5, height);
  return {
    place,
    towards: UP,
    color: "#8dffb0",
    shines: true,
    count: 1,
    size: 0.12,
    speed: 1.6,
    seconds: 1,
    gravity: -1,
  };
}

/** Something frozen breaks like glass. */
export function shardBursts(place: Position): Burst[] {
  return [
    { place, towards: UP, color: FROST.bright, shines: true, count: 50, size: 0.18, speed: 7, seconds: 1 },
    { place, towards: UP, color: "#8fbccb", count: 30, size: 0.3, speed: 5, seconds: 1.3 },
    { place, towards: UP, color: FROST.mist, count: 16, size: 0.9, speed: 1.6, seconds: 1.8, gravity: -0.3 },
  ];
}

/** Somebody who burned goes out with a flash. */
export function cinderBursts(place: Position): Burst[] {
  return [
    { place, towards: UP, color: FLAME.hot, shines: true, count: 40, size: 0.24, speed: 7, seconds: 0.8 },
    { place, towards: UP, color: FLAME.red, shines: true, count: 40, size: 0.34, speed: 5, seconds: 1.1, gravity: 1 },
    { place, towards: UP, color: FLAME.smoke, count: 20, size: 1, speed: 1.8, seconds: 2, gravity: -0.8 },
  ];
}

/** One of the great ones leaves this world, and takes its light with it. */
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
