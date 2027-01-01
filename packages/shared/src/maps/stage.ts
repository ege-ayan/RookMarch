import { isFree, type Position } from "../movement/collision.ts";
import { PLAYER_HALF_WIDTH, STANDING } from "../movement/player.ts";
import type { Team } from "../team.ts";
import type { GunKind } from "../vehicles/fixed-gun.ts";
import type { PlaneKind } from "../vehicles/plane-kinds.ts";
import type { TankKind } from "../vehicles/tank-kinds.ts";
import { BLOCK_METRES, CRATER_BLOCKS } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import { VoxelWorld } from "../world/voxel-world.ts";
import { Climate, type FlatPlace, type GameMap, type VehicleSite, type VehicleStand } from "./game-map.ts";

/** A map and the world that is built after it. */
export type Stage = { map: GameMap; world: VoxelWorld };

/** So near to one of the places where a team starts is still its base, in metres. */
const BASE_METRES = 9;

export type SpawnSite = { feet: Position; yaw: number };

/** Whether trees grow on the land around a map, and what covers it. */
const LANDS: Readonly<Record<Climate, { isWooded: boolean; surface: Material }>> = {
  [Climate.summer]: { isWooded: true, surface: Material.grass },
  [Climate.smoke]: { isWooded: true, surface: Material.grass },
  [Climate.desert]: { isWooded: false, surface: Material.sand },
  [Climate.winter]: { isWooded: true, surface: Material.snow },
  [Climate.floodlights]: { isWooded: true, surface: Material.grass },
};

export function buildStage(map: GameMap): Stage {
  const stage = bareStage(map);
  map.build(stage.world);
  return stage;
}

/** A map on which nothing has been built yet, for a world that was saved. */
export function bareStage(map: GameMap): Stage {
  const { isWooded, surface } = LANDS[map.climate];
  return { map, world: new VoxelWorld(map.ground, isWooded, surface) };
}

/** The same stage before the battle, at next to no cost. */
export function copyOf({ map, world }: Stage): Stage {
  return { map, world: world.copy() };
}

/** A stage as it is against the dead: everyone starts at the same place, and nobody has any vehicles. */
export function atNight({ map, world }: Stage): Stage {
  const { night, sides } = map;
  if (night === null) {
    throw new RangeError(`There is no night on ${map.name}.`);
  }
  const [west, east] = sides;
  const spawns = [night.start];
  return {
    map: {
      ...map,
      sides: [
        { ...west, spawns },
        { ...east, spawns },
      ],
      tanks: [],
      cars: [],
      planes: [],
    },
    world,
  };
}

export function teamsOf({ sides: [west, east] }: GameMap): readonly [west: Team, east: Team] {
  return [west.team, east.team];
}

/** Where every tank of a match comes, on the ground as it is now. */
export function tankSites({ map, world }: Stage): VehicleSite<TankKind>[] {
  return map.tanks.map((stand) => siteOf(world, stand));
}

export function planeSites({ map, world }: Stage): VehicleSite<PlaneKind>[] {
  return map.planes.map((stand) => siteOf(world, stand));
}

export function gunSites({ map, world }: Stage): VehicleSite<GunKind>[] {
  return map.guns.map((stand) => siteOf(world, stand));
}

/** Where a team may start, area by area. */
export function spawnSites({ map, world }: Stage, team: Team): SpawnSite[] {
  const areas = map.sides.find((side) => side.team === team)?.spawns ?? [];
  return areas.flatMap(({ places, yaw, level }) => {
    return places.map((at) => ({ feet: standingAt(world, { at, ...(level === undefined ? {} : { level }) }), yaw }));
  });
}

/** Whether someone who stands there is where a team starts, and can have a vehicle. */
export function isAtBase({ map }: Pick<Stage, "map">, team: Team, [x, , z]: Position): boolean {
  const areas = map.sides.find((side) => side.team === team)?.spawns ?? [];
  return areas.some(({ places }) => places.some((place) => Math.hypot(place[0] - x, place[1] - z) < BASE_METRES));
}

/** The middle of each zone, on the ground as it was before anything was dug or built. */
export function zoneSites({ map, world }: Stage): Position[] {
  return map.zones.map((place) => onSoil(world, place));
}

/** The middle of each stronghold, in the same way. */
export function strongholdSites({ map, world }: Stage): Position[] {
  return map.strongholds.map(({ at }) => onSoil(world, at));
}

function onSoil(world: VoxelWorld, [x, z]: FlatPlace): Position {
  const blocks = world.groundAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES));
  return [x, blocks * BLOCK_METRES, z];
}

/** Where light vehicles stand until somebody takes them. */
export function carSites({ map, world }: Stage): VehicleSite<typeof TankKind.car>[] {
  return map.cars.map((stand) => siteOf(world, stand));
}

/** Where boxes of ammunition stand, on the ground as it is now. */
export function supplySites({ map, world }: Stage): Position[] {
  return map.supplies.map((place) => groundedAt(world, place));
}

function siteOf<Kind>(world: VoxelWorld, { at, ...stand }: VehicleStand<Kind>): VehicleSite<Kind> {
  return { ...stand, place: groundedAt(world, at) };
}

/** Where something of a night stands: on its floor, or on the ground where it names none. */
export function standingAt(world: VoxelWorld, { at, level }: { at: FlatPlace; level?: number }): Position {
  return level === undefined ? groundedAt(world, at) : [at[0], level, at[1]];
}

/** The lowest place there with room to stand, looking up from the bottom of the deepest crater. */
export function groundedAt(world: VoxelWorld, [x, z]: FlatPlace): Position {
  let y = (world.groundAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) - CRATER_BLOCKS) * BLOCK_METRES;
  while (!isFree(world, { feet: [x, y, z], halfWidth: PLAYER_HALF_WIDTH, height: STANDING.height })) {
    y += BLOCK_METRES;
  }
  return [x, y, z];
}
