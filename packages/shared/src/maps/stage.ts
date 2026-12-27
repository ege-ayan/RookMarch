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

export type SpawnSite = { feet: Position; yaw: number };

/** Whether trees grow on the land around a map, and what covers it. */
const LANDS: Readonly<Record<Climate, { isWooded: boolean; surface: Material }>> = {
  [Climate.summer]: { isWooded: true, surface: Material.grass },
  [Climate.smoke]: { isWooded: true, surface: Material.grass },
  [Climate.desert]: { isWooded: false, surface: Material.sand },
  [Climate.winter]: { isWooded: true, surface: Material.snow },
};

export function buildStage(map: GameMap): Stage {
  const { isWooded, surface } = LANDS[map.climate];
  const world = new VoxelWorld(map.ground, isWooded, surface);
  map.build(world);
  return { map, world };
}

/** The same stage before the battle, at next to no cost. */
export function copyOf({ map, world }: Stage): Stage {
  return { map, world: world.copy() };
}

/** A stage as it is against the dead: everyone starts at the same place, and no vehicle waits for them. */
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
      planes: [],
    },
    world,
  };
}

export function teamsOf({ sides: [west, east] }: GameMap): readonly [west: Team, east: Team] {
  return [west.team, east.team];
}

/** Every tank of a match, on the ground as it is now. */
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
  return areas.flatMap(({ places, yaw }) => places.map((place) => ({ feet: groundedAt(world, place), yaw })));
}

function siteOf<Kind>(world: VoxelWorld, { at, ...stand }: VehicleStand<Kind>): VehicleSite<Kind> {
  return { ...stand, place: groundedAt(world, at) };
}

/** The lowest place there with room to stand, looking up from the bottom of the deepest crater. */
function groundedAt(world: VoxelWorld, [x, z]: FlatPlace): Position {
  let y = (world.groundAt(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES)) - CRATER_BLOCKS) * BLOCK_METRES;
  while (!isFree(world, { feet: [x, y, z], halfWidth: PLAYER_HALF_WIDTH, height: STANDING.height })) {
    y += BLOCK_METRES;
  }
  return [x, y, z];
}
