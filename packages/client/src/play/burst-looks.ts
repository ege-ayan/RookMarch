import type { Position } from "@rookmarch/shared/movement/collision";
import { Material } from "@rookmarch/shared/world/material";

import type { Burst } from "../scene/effects/effects-view.ts";
import { type Met, Surface } from "./first-met.ts";

const BLOOD = "#7d1a16";
const SPARKS = "#ffcf7a";
const UP: Position = [0, 1, 0];

/** Metres per second, per second. Smoke is lighter than air. */
const RISING = -1.1;

/** Of so many pieces is the ring of dust around a blast. */
const RING_PARTS = 14;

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
  [Material.asphalt]: "#6a6a68",
  [Material.whitewash]: "#ded8c6",
  [Material.ochre]: "#c0955a",
  [Material.needles]: "#36503a",
  [Material.birch]: "#cfcbbf",
  [Material.wheat]: "#bc9c50",
  [Material.copper]: "#6f9a84",
  [Material.ash]: "#8a8478",
  [Material.canvas]: "#bab292",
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

/** What is seen where something goes off. `scale` is 1 for the shell of a tank. */
export function explosionBursts(met: Met, scale: number): Burst[] {
  return [...fireOf(met), ...smokeOf(met), ...fragmentsOf(met)].map((burst) => {
    const count = Math.round(burst.count * Math.sqrt(scale));
    const [size, speed] = [burst.size * scale, burst.speed * Math.sqrt(scale)];
    return { ...burst, count, size, speed, seconds: burst.seconds * Math.sqrt(scale) };
  });
}

/** A flash, and a ball of fire that rises out of it. */
function fireOf({ place, normal }: Met): Burst[] {
  const fire = { place, shines: true, gravity: 0 };
  return [
    { ...fire, towards: UP, color: "#fff6d2", count: 14, size: 1.7, speed: 4, seconds: 0.13 },
    { ...fire, towards: normal, color: "#ffb347", count: 34, size: 0.95, speed: 9, seconds: 0.34 },
    { ...fire, towards: normal, color: "#ee7420", count: 40, size: 0.8, speed: 6.5, seconds: 0.62 },
    { ...fire, towards: UP, color: "#a83a14", count: 20, size: 0.9, speed: 3.6, seconds: 0.95, gravity: RISING * 2 },
  ];
}

/** A column of smoke, and dust that rolls away over the ground on all sides. */
function smokeOf({ place, material }: Met): Burst[] {
  const dust = material === null ? "#6b655b" : DUST[material];
  const ring = Array.from({ length: RING_PARTS }, (_, index): Burst => {
    const turn = (index / RING_PARTS) * Math.PI * 2;
    const towards: Position = [Math.cos(turn) * 1.6, 0.25, Math.sin(turn) * 1.6];
    return { place, towards, color: dust, count: 3, size: 0.75, speed: 6.5, seconds: 1.1, gravity: 0 };
  });
  return [
    { place, towards: UP, color: "#2e2b28", count: 30, size: 1.25, speed: 3, seconds: 2.8, gravity: RISING },
    { place, towards: UP, color: "#5a554d", count: 16, size: 1.5, speed: 1.8, seconds: 3.8, gravity: RISING / 2 },
    ...ring,
  ];
}

/** Hot splinters that fly far, and what they were under. */
function fragmentsOf({ place, material }: Met): Burst[] {
  const debris = material === null ? "#3b3a36" : DUST[material];
  const [splinters, clods] = [
    { count: 34, size: 0.09, speed: 24, seconds: 0.75 },
    { count: 46, size: 0.26 },
  ];
  return [
    { place, towards: [0, 0.35, 0], color: "#ffd070", shines: true, ...splinters },
    { place, towards: UP, color: debris, ...clods, speed: 11, seconds: 1.5 },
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

/** A bottle of petrol breaks: flames, soot and green glass. */
export function petrolBursts(place: Position, towards: Position): Burst[] {
  const look = { place, towards };
  return [
    { ...look, color: "#ffd06a", shines: true, count: 40, size: 0.26, speed: 6, seconds: 0.9 },
    { ...look, color: "#ff6a1e", shines: true, count: 46, size: 0.4, speed: 5, seconds: 1.2, gravity: 1 },
    { ...look, color: "#2a2826", count: 18, size: 0.8, speed: 1.8, seconds: 2, gravity: RISING },
    { ...look, color: "#6f8f5a", count: 14, size: 0.07, speed: 6, seconds: 1 },
  ];
}

/** One puff behind a damaged aircraft, which burns as well once it is lost. */
export function falteringPuffs(place: Position, isLost: boolean): Burst[] {
  const smoke = { count: isLost ? 2 : 1, size: isLost ? 0.95 : 0.5, speed: 0.8, seconds: 1.7, gravity: RISING / 2 };
  const puff: Burst = { place, towards: UP, color: isLost ? "#242220" : "#77746b", ...smoke };
  const fire = { count: 2, size: 0.9, speed: 1.5, seconds: 0.3, gravity: 0 };
  return isLost ? [puff, { place, towards: UP, color: "#f0842a", shines: true, ...fire }] : [puff];
}

/** Burning oil behind an engine that has been hit. */
export function oilPuff(place: Position): Burst {
  const smoke = { count: 1, size: 0.6, speed: 0.6, seconds: 1.5, gravity: RISING / 2 };
  return { place, towards: UP, color: "#2b2724", ...smoke };
}

/** Fuel that runs out of the stub of a wing. */
export function fuelPuff(place: Position): Burst {
  return { place, towards: [0, 0, 0], color: "#c4c9c8", count: 1, size: 0.22, speed: 0.3, seconds: 0.8, gravity: 0 };
}

/** A wing comes off: torn metal, which flies on for a while, and the fuel that was in it. */
export function tornWingBursts(place: Position, drift: Position): Burst[] {
  const metal = { color: "#6f736f", count: 26, size: 0.34, speed: 6, seconds: 1.8, gravity: 9.8 };
  const fuel = { color: "#f0a04a", shines: true, count: 9, size: 0.9, speed: 3, seconds: 0.25, gravity: 0 };
  const smoke = { color: "#4a4744", count: 8, size: 0.9, speed: 2, seconds: 1.3, gravity: 0 };
  return [metal, fuel, smoke].map((look) => ({ place, towards: UP, drift, ...look }));
}

/** What a muzzle throws out. `scale` is 1 for a rifle. */
export function muzzleBurst(place: Position, towards: Position, scale: number, drift: Position): Burst {
  return {
    place,
    towards,
    drift,
    color: "#ffd27a",
    shines: true,
    count: Math.round(9 * scale),
    size: 0.15 * scale,
    speed: 5 * scale,
    seconds: 0.07 * scale,
    gravity: 0,
  };
}

/** The case of a cartridge, thrown out to the right of whoever has fired. */
export function caseBurst(place: Position, towards: Position): Burst {
  return { place, towards, color: "#c9a04a", count: 1, size: 0.034, speed: 3.2, seconds: 1.5 };
}

/** What hangs in the air in front of a muzzle after a shot. */
export function muzzleSmoke(place: Position, [x, y, z]: Position): Burst {
  // It has to leave the eyes of whoever fired quickly.
  const towards: Position = [x * 3, y * 3 + 0.3, z * 3];
  return { place, towards, color: "#aaa598", count: 4, size: 0.055, speed: 1.4, seconds: 0.5, gravity: RISING / 3 };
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

/** One puff over a gun that is broken. */
export function brokenPuff(place: Position): Burst {
  return { place, towards: UP, color: "#4a4741", count: 1, size: 0.4, speed: 0.9, seconds: 2, gravity: RISING };
}

/** One puff over a badly damaged tank, or over a wreck, which burns as well. */
export function burningPuffs(place: Position, isWreck: boolean): Burst[] {
  const smoke = { count: 2, size: 0.6, speed: 1.2, seconds: 2.4, gravity: RISING };
  const puff: Burst = { place, towards: UP, color: isWreck ? "#262422" : "#6a675f", ...smoke };
  const fire = { count: 3, size: 0.34, speed: 1.8, seconds: 0.5, gravity: RISING * 2 };
  return isWreck ? [puff, { place, towards: UP, color: "#ee7a22", shines: true, ...fire }] : [puff];
}
