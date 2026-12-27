import type { Team } from "../team.ts";
import { GunKind } from "../vehicles/fixed-gun.ts";
import { BLOCK_METRES } from "../world/dimensions.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { FlatPlace, SpawnArea, VehicleStand } from "./game-map.ts";
import { buildPit, PIT_BLOCKS } from "./groundwork.ts";
import type { Pad } from "./terrain.ts";

/** What large maps have in common. They are laid out in metres, and built in blocks of half a metre. */

export const BLOCKS = 1 / BLOCK_METRES;

export function inBlocks([x, z]: FlatPlace): FlatPlace {
  return [x * BLOCKS, z * BLOCKS];
}

/** Level ground from one place to another. `blend` is over how many metres it runs into the land around it. */
export function padAt(level: number, from: FlatPlace, to: FlatPlace, blend: number): Pad {
  return { from: inBlocks(from), to: inBlocks(to), level, blend: blend * BLOCKS };
}

/** Which way to look, in radians. */
export const Heading = { north: 0, east: -Math.PI / 2, south: Math.PI, west: Math.PI / 2 } as const;

/** Two rows of three around a place. */
export function spawnsAt(x: number, z: number, yaw: number): SpawnArea {
  const places = [-1, 1].flatMap((column) => [-1, 0, 1].map((row): FlatPlace => [x + column, z + row * 2]));
  return { yaw, places };
}

export type Stand<Kind> = readonly [kind: Kind, x: number, z: number];

/** Vehicles that a team starts with, all of which face the same way. */
export function standsOf<Kind>(team: Team, yaw: number, stands: readonly Stand<Kind>[]): VehicleStand<Kind>[] {
  return stands.map(([kind, x, z]) => ({ kind, make: team, team, at: [x, z], yaw }));
}

export type Nest = {
  kind: GunKind;
  team: Team;
  at: FlatPlace;
  yaw: number;
  /** Guns in the open stand in a pit that is open at their back. Those in a house have none. */
  open: readonly [east: -1 | 0 | 1, south: -1 | 0 | 1] | null;
};

export function gunsIn(nests: readonly Nest[]): VehicleStand<GunKind>[] {
  return nests.map(({ kind, team, at, yaw }) => ({ kind, make: team, team, at, yaw }));
}

export function digPits(world: VoxelWorld, nests: readonly Nest[]): void {
  for (const { kind, at, open } of nests) {
    if (open !== null) {
      const [x, z] = inBlocks(at);
      buildPit(world, { x, z, reach: kind === GunKind.flak ? PIT_BLOCKS.flak : PIT_BLOCKS.nest, open });
    }
  }
}
