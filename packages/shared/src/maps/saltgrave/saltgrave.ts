import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type GameMap, MapId, type SpawnArea } from "../game-map.ts";
import { digPits, gunsIn, Heading, type Nest } from "../layout.ts";
import { CORNER, Island, inWorld } from "./island.ts";
import { ground } from "./lie-of-the-land.ts";
import { ENGINES, STORES } from "./machines.ts";
import { berthFreighter, buildBoatyard, buildCannery, buildFishQuay } from "./quays.ts";
import { layLand, strewLand } from "./surroundings.ts";
import { buildRock, buildVillage } from "./village.ts";
import { DOORS, raiseWalls } from "./walls.ts";

const { south } = Heading;

/** On the fish quay, looking down the slipway. */
const START: SpawnArea = {
  yaw: south,
  places: [
    [48, 57],
    [52, 57],
    [48, 60],
    [52, 60],
  ].map(([x = 0, z = 0]) => inWorld([x, z])),
};

const NESTS: readonly Nest[] = [
  { kind: GunKind.machineGun, team: Team.allies, at: inWorld([59, 64]), yaw: south, open: [0, -1] },
];

/** How much of the sea around the island the dead come from, in metres. */
const SEA = { west: 18, north: 12, width: 130, depth: 108 } as const;

/** A fishing port on an island, at low tide. Only the dead come here, out of the sea, and whoever holds out. */
export const SALTGRAVE: GameMap = {
  id: MapId.saltgrave,
  name: "Saltgrave",
  climate: Climate.summer,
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
    area: { x: CORNER.x - SEA.west, z: CORNER.z - SEA.north, width: SEA.width, depth: SEA.depth },
    start: START,
    stores: STORES,
    doors: DOORS,
    engines: ENGINES,
  },
};

function build(world: VoxelWorld): void {
  const island = new Island(world);
  layLand(world);
  buildFishQuay(island);
  buildCannery(island);
  buildBoatyard(island);
  buildVillage(island);
  buildRock(island);
  strewLand(island);
  raiseWalls(island);
  berthFreighter(island);
  digPits(world, NESTS);
}
