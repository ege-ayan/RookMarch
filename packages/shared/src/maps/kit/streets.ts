import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import type { Cover } from "../groundwork.ts";
import { BLOCKS } from "../layout.ts";
import { scatter } from "../terrain.ts";
import { beside, lightAt } from "./along.ts";
import { lineOf } from "./lines.ts";
import { type Coat, way } from "./paint.ts";
import { Front } from "./plot.ts";
import { type Prop, placeProp } from "./props.ts";
import { roadbed, type Shape } from "./sculpt.ts";
import type { SitePlan } from "./site-plan.ts";

/** Roads, streets and railways: the ground under them, what covers it, and what stands on them. All in metres. */
export type Street = {
  places: readonly FlatPlace[];
  /** From house to house. */
  width: number;
  /** Trams run in it. */
  hasTrams?: boolean;
};

/** Level streets, whatever was dug there before. */
export function streetShapes(streets: readonly Street[], level: number): Shape[] {
  return streets.map(({ places, width }) =>
    roadbed(
      places.map(([x, z]) => [x, z, level]),
      width / 2,
    ),
  );
}

/** How wide the pavement is on both sides. */
const PAVEMENT = 2;

export function streetCoats(streets: readonly Street[], { road, pavement }: { road: Cover; pavement: Cover }): Coat[] {
  return [
    ...streets.map(({ places, width }) => way(places, width, pavement)),
    ...streets.map(({ places, width }) => way(places, width - PAVEMENT * 2, road)),
    ...streets.flatMap(({ places, hasTrams = false }) => (hasTrams ? [railsOf(places)] : [])),
  ];
}

/** From the middle of a track to its rails. */
const RAIL = { from: 0.5, to: 1 } as const;

function railsOf(places: readonly FlatPlace[]): Coat {
  const line = lineOf(places);
  return {
    isNear: (x, z, metres) => line.isNear(x, z, RAIL.to + metres),
    covers: (x, z) => {
      const { away } = line.nearest(x, z);
      return away >= RAIL.from && away < RAIL.to;
    },
    cover: () => Material.metal,
  };
}

/** A track with its sleepers on ballast. */
export function trackCoats(places: readonly FlatPlace[], ballast: Cover): Coat[] {
  const sleepers: Cover = (x, z) => ((x + z) % 3 === 0 ? Material.wood : ballast(x, z));
  return [way(places, 4.5, ballast), way(places, 3, sleepers), railsOf(places)];
}

export function takeStreets(plan: SitePlan, streets: readonly Street[]): void {
  for (const { places, width } of streets) {
    plan.takeWay(places, width + 1);
  }
}

export type Litter = {
  kinds: readonly Prop[];
  /** From one thing to the next, in metres. */
  every: number;
  /** Tanks need room there, and people a way across. */
  clear: readonly FlatPlace[];
};

/** Cars, rubble and barricades, never on both sides at once: tanks get past, and nothing stands before a door. */
export function litterStreets(world: VoxelWorld, streets: readonly Street[], { kinds, every, clear }: Litter): void {
  for (const { places, width } of streets) {
    // A narrow street has no pavement to speak of.
    const aside = width < 11 ? width / 2 - 1.2 : width / 2 - PAVEMENT - 0.7;
    for (const [index, [x, z]] of [...beside(places, every, aside, -aside)].entries()) {
      const luck = scatter(Math.floor(x * 3), Math.floor(z * 3));
      const prop = kinds[(luck >>> 3) % kinds.length];
      const isClear = clear.some((place) => Math.hypot(place[0] - x, place[1] - z) < 9);
      const isKept = index % 4 !== 1 && index % 4 !== 2 && luck % 5 > 0;
      if (prop !== undefined && isKept && !isClear && !isCrossing(streets, places, [x, z])) {
        placeProp(world, {
          prop,
          x: x * BLOCKS,
          z: z * BLOCKS,
          front: isAlongX(places, x, z) ? Front.north : Front.east,
        });
      }
    }
  }
}

/** Whether another street runs there. What stands in a crossing blocks both. */
function isCrossing(streets: readonly Street[], places: Street["places"], [x, z]: FlatPlace): boolean {
  return streets.some((other) => other.places !== places && lineOf(other.places).isNear(x, z, other.width / 2 + 3));
}

function isAlongX(places: readonly FlatPlace[], x: number, z: number): boolean {
  const { along } = lineOf(places).nearest(x, z);
  const [from, to] = [places[Math.floor(along)], places[Math.floor(along) + 1] ?? places.at(-1)];
  return Math.abs((to?.[0] ?? 0) - (from?.[0] ?? 0)) >= Math.abs((to?.[1] ?? 0) - (from?.[1] ?? 0));
}

/** Lamps in turns on both sides. */
export function lightStreets(world: VoxelWorld, streets: readonly Street[], every = 26): void {
  for (const { places, width } of streets) {
    for (const line of [places, places.toReversed()]) {
      const lamps = [...beside(line, every, width / 2 - 0.8)];
      lightAt(
        world,
        lamps.filter((lamp) => !isCrossing(streets, places, lamp)),
      );
    }
  }
}
