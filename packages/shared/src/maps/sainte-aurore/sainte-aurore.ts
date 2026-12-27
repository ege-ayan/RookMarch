import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { type FlatPlace, type GameMap, MapId, type SpawnArea, type VehicleStand } from "../game-map.ts";
import { buildPit, PIT_BLOCKS } from "../groundwork.ts";
import { growPlants, layLand, placeProps } from "./countryside.ts";
import { BLOCKS, ground } from "./lie-of-the-land.ts";
import { buildVillage } from "./village.ts";

/** Which way to look, in radians. */
const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
const SOUTH = Math.PI;

type Stand<Kind> = readonly [kind: Kind, x: number, z: number];
type OnBothSides<Kind> = { west: readonly Stand<Kind>[]; east: readonly Stand<Kind>[] };

const TANKS: OnBothSides<TankKind> = {
  west: [
    [TankKind.medium, 94, 216],
    [TankKind.heavy, 94, 224],
    [TankKind.flak, 82, 220],
  ],
  east: [
    [TankKind.medium, 418, 216],
    [TankKind.heavy, 418, 224],
    [TankKind.flak, 430, 220],
  ],
};
const PLANES: OnBothSides<PlaneKind> = {
  west: [
    [PlaneKind.fighter, 26, 150],
    [PlaneKind.diveBomber, 26, 186],
  ],
  east: [
    [PlaneKind.fighter, 486, 156],
    [PlaneKind.diveBomber, 486, 120],
  ],
};

type Nest = { kind: GunKind; team: Team; at: FlatPlace; yaw: number; open: readonly [-1 | 0 | 1, -1 | 0 | 1] | null };

/** Guns in the open stand in a pit that is open at their back. Those in a house have none. */
const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.allies, at: [132, 126], yaw: EAST, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [132, 192], yaw: EAST, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [380, 116], yaw: WEST, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [380, 180], yaw: WEST, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [227.5, 136.5], yaw: EAST, open: null },
  { kind: GunKind.machineGun, team: Team.axis, at: [284.5, 165.5], yaw: WEST, open: null },
  { kind: GunKind.machineGun, team: Team.allies, at: [174, 126], yaw: EAST, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [338, 124], yaw: WEST, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [222, 200], yaw: SOUTH, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.axis, at: [290, 200], yaw: SOUTH, open: [0, -1] },
];

const HOTSPOTS: readonly FlatPlace[] = [
  // The square and what lies around it.
  [256, 148],
  [240, 156],
  [272, 158],
  [224, 135],
  [288, 166],
  [256, 118],
  [246, 180],
  [270, 180],
  [222, 164],
  [288, 140],
  // The streets on both sides.
  [212, 136],
  [212, 176],
  [300, 130],
  [300, 170],
  [196, 168],
  [316, 138],
  [203, 110],
  [309, 125],
  [190, 156],
  [322, 150],
  // The sunken lane and the orchards.
  [198, 98],
  [228, 98],
  [256, 97],
  [284, 97],
  [314, 97],
  // The fields.
  [190, 210],
  [226, 212],
  [256, 224],
  [286, 212],
  [324, 215],
  [156, 206],
  [356, 212],
];

const TANK_POSTS: readonly FlatPlace[] = [
  [176, 220],
  [198, 220],
  [222, 236],
  [246, 236],
  [270, 236],
  [292, 236],
  [314, 220],
  [336, 220],
  [212, 200],
  [300, 200],
  [212, 172],
  [300, 142],
  [240, 153],
  [270, 158],
];

/** A village in Normandy: a square to fight for, orchards to go around it, and fields for tanks. */
export const SAINTE_AURORE: GameMap = {
  id: MapId.sainteAurore,
  name: "Sainte-Aurore",
  sides: [
    { team: Team.allies, spawns: [spawnsAt(142, 176, EAST), spawnsAt(134, 89, EAST), spawnsAt(134, 238, EAST)] },
    { team: Team.axis, spawns: [spawnsAt(370, 130, WEST), spawnsAt(378, 88, WEST), spawnsAt(378, 238, WEST)] },
  ],
  ground,
  build,
  tanks: standsOf(TANKS),
  planes: standsOf(PLANES),
  guns: NESTS.map(({ kind, team, at, yaw }) => ({ kind, make: team, team, at, yaw })),
  hotspots: HOTSPOTS,
  tankPosts: TANK_POSTS,
};

/** Two rows of three around a place. */
function spawnsAt(x: number, z: number, yaw: number): SpawnArea {
  const places = [-1, 1].flatMap((column) => [-1, 0, 1].map((row): FlatPlace => [x + column, z + row * 2]));
  return { yaw, places };
}

function standsOf<Kind>({ west, east }: OnBothSides<Kind>): VehicleStand<Kind>[] {
  const standsFor = (team: Team, stands: readonly Stand<Kind>[], yaw: number): VehicleStand<Kind>[] =>
    stands.map(([kind, x, z]) => ({ kind, make: team, team, at: [x, z], yaw }));
  return [...standsFor(Team.allies, west, EAST), ...standsFor(Team.axis, east, WEST)];
}

function build(world: VoxelWorld): void {
  layLand(world);
  growPlants(world);
  buildVillage(world);
  placeProps(world);
  for (const { kind, at, open } of NESTS) {
    if (open !== null) {
      const reach = kind === GunKind.flak ? PIT_BLOCKS.flak : PIT_BLOCKS.nest;
      buildPit(world, { x: at[0] * BLOCKS, z: at[1] * BLOCKS, reach, open });
    }
  }
}
