import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type FlatPlace, type GameMap, MapId } from "../game-map.ts";
import { digPits, gunsIn, Heading, type Nest, type Stand, spawnsAt, standsOf } from "../layout.ts";
import { growPlants, layLand, placeProps } from "./countryside.ts";
import { ground } from "./lie-of-the-land.ts";
import { buildVillage } from "./village.ts";

const { east, south, west } = Heading;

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
    [PlaneKind.interceptor, 26, 168],
    [PlaneKind.diveBomber, 26, 186],
  ],
  east: [
    [PlaneKind.fighter, 486, 156],
    [PlaneKind.interceptor, 486, 138],
    [PlaneKind.diveBomber, 486, 120],
  ],
};

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.allies, at: [132, 126], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [132, 192], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [380, 116], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [380, 180], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [227.5, 136.5], yaw: east, open: null },
  { kind: GunKind.machineGun, team: Team.axis, at: [284.5, 165.5], yaw: west, open: null },
  { kind: GunKind.machineGun, team: Team.allies, at: [174, 126], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [338, 124], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [222, 200], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.axis, at: [290, 200], yaw: south, open: [0, -1] },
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

/** What a match for zones is about. */
const ZONES: readonly FlatPlace[] = [
  [196, 168],
  [256, 148],
  [316, 138],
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
  [268, 155],
];

/** A village in Normandy: a square to fight for, orchards to go around it, and fields for tanks. */
export const SAINTE_AURORE: GameMap = {
  id: MapId.sainteAurore,
  name: "Sainte-Aurore",
  climate: Climate.summer,
  sides: [
    { team: Team.allies, spawns: [spawnsAt(142, 176, east), spawnsAt(134, 89, east), spawnsAt(134, 238, east)] },
    { team: Team.axis, spawns: [spawnsAt(370, 130, west), spawnsAt(378, 88, west), spawnsAt(378, 238, west)] },
  ],
  ground,
  build,
  tanks: [...standsOf(Team.allies, east, TANKS.west), ...standsOf(Team.axis, west, TANKS.east)],
  planes: [...standsOf(Team.allies, east, PLANES.west), ...standsOf(Team.axis, west, PLANES.east)],
  guns: gunsIn(NESTS),
  hotspots: HOTSPOTS,
  zones: ZONES,
  tankPosts: TANK_POSTS,
  night: null,
};

function build(world: VoxelWorld): void {
  layLand(world);
  growPlants(world);
  buildVillage(world);
  placeProps(world);
  digPits(world, NESTS);
}
