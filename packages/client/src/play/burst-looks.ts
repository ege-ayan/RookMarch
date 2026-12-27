import type { Position } from "@rookmarch/shared/movement/collision";
import { Material } from "@rookmarch/shared/world/material";

import type { Burst } from "../scene/effects/effects-view.ts";
import { type Met, Surface } from "./first-met.ts";

const BLOOD = "#7d1a16";
const SPARKS = "#ffcf7a";
const UP: Position = [0, 1, 0];

/** Metres per second, per second. Smoke is lighter than air. */
const RISING = -1.1;

/** The colour of what flies off each material. */
export const DUST: Readonly<Record<Material, string>> = {
  [Material.air]: "#ffffff",
  [Material.core]: "#5a5a5a",
  [Material.grass]: "#6b7a3c",
  [Material.soil]: "#6a4f35",
  [Material.gravel]: "#9b8a6c",
  [Material.stone]: "#8d8c86",
  [Material.brick]: "#9c4a38",
  [Material.plaster]: "#d8ceb0",
  [Material.wood]: "#8a6238",
  [Material.roofTile]: "#7a3228",
  [Material.concrete]: "#9a9d9e",
  [Material.sandbag]: "#b09a68",
  [Material.foliage]: "#4d6430",
  [Material.hay]: "#b8964e",
  [Material.slate]: "#5a5e62",
  [Material.metal]: "#7c8080",
  [Material.rust]: "#7a4a32",
  [Material.rubble]: "#8a7c6c",
  [Material.mud]: "#584630",
  [Material.sand]: "#c8b07c",
  [Material.clay]: "#bc9868",
  [Material.sootyBrick]: "#5a463e",
  [Material.cloth]: "#96483c",
  [Material.lamp]: "#ffdf9a",
  [Material.snow]: "#eef3f7",
  [Material.ice]: "#a9cbda",
  [Material.water]: "#8fb0b4",
};

/** What flies up where a bullet strikes. */
export function impactBurst({ place, normal, surface, material }: Met): Burst {
  if (surface === Surface.armour) {
    return { place, towards: normal, color: SPARKS, shines: true, count: 8, size: 0.06, speed: 6, seconds: 0.25 };
  }
  const color = material === null ? BLOOD : DUST[material];
  return { place, towards: normal, color, count: 14, size: 0.09, speed: 3.2, seconds: 0.6 };
}

/** What rises from a sandbag that is put down. */
export function dustBurst(place: Position): Burst {
  return {
    place,
    towards: UP,
    color: DUST[Material.sandbag],
    count: 4,
    size: 0.16,
    speed: 1.2,
    seconds: 0.7,
    gravity: 2,
  };
}

/** What is seen where a rocket, a shell or a bomb bursts. `scale` is 1 for a rocket. */
export function explosionBursts(met: Met, scale = 1): Burst[] {
  return explosionOf(met).map((burst) => {
    return {
      ...burst,
      size: burst.size * scale,
      speed: burst.speed * scale,
      seconds: burst.seconds * Math.sqrt(scale),
    };
  });
}

function explosionOf({ place, normal, material }: Met): Burst[] {
  const debris = material === null ? "#3b3a36" : DUST[material];
  return [
    { place, towards: UP, color: "#fff0b8", shines: true, count: 16, size: 0.9, speed: 4, seconds: 0.16, gravity: 0 },
    {
      place,
      towards: normal,
      color: "#f08a2c",
      shines: true,
      count: 46,
      size: 0.5,
      speed: 8,
      seconds: 0.42,
      gravity: 0,
    },
    { place, towards: UP, color: "#3d3a36", count: 34, size: 0.85, speed: 2.4, seconds: 2.2, gravity: RISING },
    { place, towards: UP, color: debris, count: 40, size: 0.2, speed: 9, seconds: 1.2 },
  ];
}

/** The small dark cloud that a flak shell leaves in the air. */
export function flakBursts(place: Position): Burst[] {
  return [
    {
      place,
      towards: [0, 0, 0],
      color: "#ffce7a",
      shines: true,
      count: 6,
      size: 0.7,
      speed: 6,
      seconds: 0.12,
      gravity: 0,
    },
    { place, towards: [0, 0, 0], color: "#2f2d2a", count: 12, size: 1.1, speed: 2.2, seconds: 1.8, gravity: 0 },
  ];
}

/** One puff behind a damaged aircraft, which burns as well once it is lost. */
export function falteringPuffs(place: Position, isLost: boolean): Burst[] {
  const smoke = { count: isLost ? 2 : 1, size: isLost ? 0.95 : 0.5, speed: 0.8, seconds: 1.7, gravity: RISING / 2 };
  const puff: Burst = { place, towards: UP, color: isLost ? "#242220" : "#77746b", ...smoke };
  const fire = { count: 2, size: 0.9, speed: 1.5, seconds: 0.3, gravity: 0 };
  return isLost ? [puff, { place, towards: UP, color: "#f0842a", shines: true, ...fire }] : [puff];
}

/** What a muzzle throws out. `scale` is 1 for a rifle. */
export function muzzleBurst(place: Position, towards: Position, scale: number): Burst {
  return {
    place,
    towards,
    color: "#ffd27a",
    shines: true,
    count: Math.round(9 * scale),
    size: 0.15 * scale,
    speed: 5 * scale,
    seconds: 0.07 * scale,
    gravity: 0,
  };
}

/** One puff of what a rocket leaves behind. */
export function trailPuff(place: Position): Burst {
  const smoke = { count: 2, size: 0.26, speed: 0.5, seconds: 0.9 };
  return { place, towards: UP, color: "#b9b5a8", ...smoke, gravity: RISING / 2 };
}

/** What the burning fuse of a charge throws up. */
export function fuseSparks(place: Position): Burst {
  return { place, towards: UP, color: "#ffe27a", shines: true, count: 7, size: 0.09, speed: 5, seconds: 0.5 };
}

/** One puff over a badly damaged tank, or over a wreck, which burns as well. */
export function burningPuffs(place: Position, isWreck: boolean): Burst[] {
  const smoke = { count: 2, size: 0.6, speed: 1.2, seconds: 2.4, gravity: RISING };
  const puff: Burst = { place, towards: UP, color: isWreck ? "#262422" : "#6a675f", ...smoke };
  const fire = { count: 3, size: 0.34, speed: 1.8, seconds: 0.5, gravity: RISING * 2 };
  return isWreck ? [puff, { place, towards: UP, color: "#ee7a22", shines: true, ...fire }] : [puff];
}
