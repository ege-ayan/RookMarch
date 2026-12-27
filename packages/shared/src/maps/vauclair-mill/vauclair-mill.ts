import { StoreKind } from "#/night/stores.ts";
import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type FlatPlace, type GameMap, MapId, type SpawnArea, type StoreSite } from "../game-map.ts";
import { digPits, gunsIn, Heading, type Nest } from "../layout.ts";
import { buildCellars } from "./cellars.ts";
import { buildChurchyard } from "./churchyard.ts";
import { buildFarmyard } from "./farmyard.ts";
import { buildFlakHill } from "./flak-hill.ts";
import { ground, HILL, MARGIN } from "./lie-of-the-land.ts";
import { buildStreet } from "./street.ts";
import { layLand, plantLand } from "./surroundings.ts";
import { CORNER, inWorld, SIDE, Village } from "./village.ts";
import { DOORS, raiseWalls } from "./walls.ts";
import { buildWorkshop } from "./workshop.ts";

const { north, east, south, west } = Heading;

/** In the farmyard, looking at the gate that the first of them come through. */
const START: SpawnArea = {
  yaw: south,
  places: [
    [40, 84],
    [42, 84],
    [40, 86],
    [42, 86],
  ].map(([x = 0, z = 0]) => inWorld([x, z])),
};

const STORES: readonly StoreSite[] = [
  store(StoreKind.ammunition, [21, 75], east),
  store(StoreKind.guns, [66, 87], south),
  store(StoreKind.rations, [19, 60.5], east),
  store(StoreKind.ammunition, [42, 67], north),
  store(StoreKind.armourer, [57.5, 63], east),
  store(StoreKind.ammunition, [80, 66.5], south),
  store(StoreKind.rations, [31, 15.5], south),
  store(StoreKind.ammunition, [40, 32], north),
  store(StoreKind.guns, [57, 31.5], north),
  store(StoreKind.ammunition, [84, 27], west),
];

function store(kind: StoreKind, at: FlatPlace, yaw: number): StoreSite {
  return { kind, at: inWorld(at), yaw };
}

const NESTS: readonly Nest[] = [
  { kind: GunKind.machineGun, team: Team.allies, at: inWorld([32, 85]), yaw: south, open: [0, -1] },
  { kind: GunKind.flak, team: Team.allies, at: inWorld(HILL.middle), yaw: south, open: [0, -1] },
];

/** A walled mill village, whose quarters open one by one. Only the dead come here, and whoever holds out against them. */
export const VAUCLAIR_MILL: GameMap = {
  id: MapId.vauclairMill,
  name: "Vauclair Mill",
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
  },
};

function build(world: VoxelWorld): void {
  const village = new Village(world);
  layLand(world);
  buildCellars(village);
  buildFarmyard(village);
  buildStreet(village);
  buildWorkshop(village);
  buildChurchyard(village);
  buildFlakHill(village);
  raiseWalls(village);
  digPits(world, NESTS);
  plantLand(world);
}
