import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId, type SpawnArea } from "../game-map.ts";
import { digPits, gunsIn, Heading, type Nest } from "../layout.ts";
import { letItSnow } from "../snow.ts";
import { CORNER, castleIn, SIDE } from "./castle.ts";
import { buildGateWard } from "./gate-ward.ts";
import { buildGreatHall } from "./great-hall.ts";
import { ground, MARGIN } from "./lie-of-the-land.ts";
import { ENGINES, STORES } from "./machines.ts";
import { buildMiddleWard } from "./middle-ward.ts";
import { layLand, plantLand, SNOWED } from "./surroundings.ts";
import { buildUpperWard } from "./upper-ward.ts";
import { DOORS, raiseWalls } from "./walls.ts";

const { south } = Heading;

/** In the gate ward, looking at the gate that nobody can shut. */
const START: SpawnArea = {
  yaw: south,
  places: [
    [45, 75],
    [51, 75],
    [45, 78],
    [51, 78],
  ].map(([x = 0, z = 0]) => [CORNER.x + x, CORNER.z + z] as const),
};

const NESTS: readonly Nest[] = [
  {
    kind: GunKind.machineGun,
    team: Team.allies,
    at: [CORNER.x + 48, CORNER.z + 86],
    yaw: south,
    open: [0, -1],
  },
  {
    kind: GunKind.machineGun,
    team: Team.allies,
    at: [CORNER.x + 68, CORNER.z + 27],
    yaw: south,
    open: [0, -1],
  },
];

/** A castle in the snow, whose three wards rise one above the other. Only the dead come here, and whoever holds out. */
export const HOLLENFELS: GameMap = {
  id: MapId.hollenfels,
  name: "Hollenfels",
  climate: Climate.winter,
  sides: [
    { team: Team.allies, spawns: [START] },
    { team: Team.axis, spawns: [START] },
  ],
  ground,
  build,
  tanks: [],
  planes: [],
  guns: gunsIn(NESTS),
  hotspots: [],
  supplies: [],
  strongholds: [],
  cars: [],
  zones: [],
  tankPosts: [],
  night: {
    area: {
      x: CORNER.x - MARGIN,
      z: CORNER.z - MARGIN,
      width: SIDE + MARGIN * 2,
      depth: SIDE + MARGIN * 2,
    },
    start: START,
    stores: STORES,
    doors: DOORS,
    engines: ENGINES,
  },
};

function build(world: VoxelWorld): void {
  const castle = castleIn(world);
  layLand(world);
  buildGateWard(castle.gate);
  buildMiddleWard(castle.middle);
  buildUpperWard(castle.upper);
  raiseWalls(castle);
  buildGreatHall(castle.middle);
  digPits(world, NESTS);
  plantLand(world);
  letItSnow(world, ...SNOWED);
}
