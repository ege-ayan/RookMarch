import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type FlatPlace, type GameMap, MapId } from "../game-map.ts";
import { Front } from "../kit/plot.ts";
import { Prop, placeProp } from "../kit/props.ts";
import { BLOCKS, digPits, gunsIn, Heading, inBlocks, type Nest, spawnsAt, standsOf } from "../layout.ts";
import { letItSnow } from "../snow.ts";
import { buildForest, growTown, growWoods, layLand, layTracks } from "./country.ts";
import { ground } from "./lie-of-the-land.ts";
import { buildRiver, freezeRiver } from "./river.ts";
import { buildTown } from "./town.ts";

const { east, south, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.allies, at: [138, 128], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [140, 196], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [374, 192], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [372, 124], yaw: west, open: [1, 0] },
  // In the bunkers of the forest.
  { kind: GunKind.machineGun, team: Team.allies, at: [231.5, 96.5], yaw: east, open: null },
  { kind: GunKind.machineGun, team: Team.comintern, at: [281.5, 97.5], yaw: west, open: null },
  // On the quays, each beside its bridge.
  { kind: GunKind.machineGun, team: Team.allies, at: [224, 163], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [288, 157], yaw: west, open: [1, 0] },
  // Over the ice road.
  { kind: GunKind.machineGun, team: Team.allies, at: [214, 230], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [300, 230], yaw: west, open: [1, 0] },
];

const HOTSPOTS: readonly FlatPlace[] = [
  // The island and the ice around it.
  [256, 160],
  [256, 148],
  [256, 172],
  [257, 182],
  [262, 137],
  [235, 136],
  [277, 184],
  [235, 178],
  [277, 142],
  [256, 128],
  [256, 193],
  // The western bank.
  [197, 145],
  [203, 127],
  [223, 150],
  [212, 153],
  [223, 180],
  [200, 176],
  [189, 170],
  [178, 140],
  [178, 190],
  [168, 164],
  // The eastern bank.
  [315, 179],
  [309, 193],
  [289, 170],
  [300, 167],
  [289, 140],
  [312, 144],
  [323, 150],
  [334, 180],
  [334, 130],
  [344, 156],
  // The forest.
  [256, 97],
  [194, 98],
  [220, 96],
  [293, 96],
  [312, 97],
  [218, 84],
  [294, 84],
  [256, 84],
  [240, 107],
  [273, 107],
  [206, 111],
  [304, 110],
  // The ice road, the barge and the railway.
  [255, 207],
  [240, 224],
  [272, 224],
  [212, 212],
  [300, 212],
  [190, 243],
  [322, 243],
  [256, 240],
];

const TANK_POSTS: readonly FlatPlace[] = [
  [150, 214],
  [176, 215],
  [204, 213],
  [234, 222],
  [256, 226],
  [278, 222],
  [308, 213],
  [336, 215],
  [362, 214],
  [154, 164],
  [202, 151],
  [222, 146],
  [223, 184],
  [256, 152],
  [256, 168],
  [289, 180],
  [316, 168],
  [364, 157],
];

type Placed = readonly [prop: Prop, x: number, z: number, front?: Front];

/** In metres. */
const PROPS: readonly Placed[] = [
  // The market, and the yard of the brewery.
  [Prop.stall, 188, 138],
  [Prop.stall, 188, 143, Front.east],
  [Prop.stall, 205, 138, Front.south],
  [Prop.brazier, 192, 138],
  [Prop.brazier, 203, 143],
  [Prop.snowman, 193, 146],
  [Prop.crates, 201, 136],
  [Prop.sledge, 205, 146],
  [Prop.drums, 307, 183],
  [Prop.drums, 311, 184],
  [Prop.crates, 318, 183],
  [Prop.lorry, 322, 176, Front.east],
  [Prop.woodpile, 306, 175, Front.east],
  [Prop.brazier, 312, 175],
  [Prop.cart, 315, 173],
  // The main street of each bank.
  [Prop.sandbags, 212, 148.5],
  [Prop.sandbags, 300, 171.5, Front.south],
  [Prop.wreck, 194, 156.5],
  [Prop.wreck, 318, 163.5, Front.south],
  [Prop.lorry, 158, 160.5],
  [Prop.lorry, 354, 159.5, Front.south],
  [Prop.sandbags, 171, 169],
  [Prop.sandbags, 341, 151, Front.south],
  [Prop.crates, 180, 147],
  [Prop.crates, 332, 173],
  // Along the quays.
  [Prop.crates, 224, 127],
  [Prop.sandbags, 226, 141, Front.east],
  [Prop.woodpile, 225, 173, Front.east],
  [Prop.sandbags, 226, 180, Front.east],
  [Prop.drums, 219, 188],
  [Prop.crates, 288, 193],
  [Prop.sandbags, 286, 179, Front.west],
  [Prop.woodpile, 287, 147, Front.east],
  [Prop.sandbags, 286, 140, Front.west],
  [Prop.drums, 293, 132],
  // The lanes and gardens.
  [Prop.woodpile, 176, 130, Front.east],
  [Prop.sledge, 181, 126, Front.east],
  [Prop.crates, 177, 183],
  [Prop.cart, 181, 196, Front.east],
  [Prop.woodpile, 336, 190, Front.east],
  [Prop.sledge, 331, 194, Front.east],
  [Prop.crates, 335, 137],
  [Prop.cart, 331, 124, Front.east],
  [Prop.snowman, 202, 176],
  [Prop.trough, 197, 179],
  [Prop.woodpile, 200, 169],
  [Prop.snowman, 310, 144],
  [Prop.trough, 315, 141],
  [Prop.woodpile, 311, 151],
  [Prop.crates, 162, 128],
  [Prop.crates, 350, 192],
  [Prop.hayBale, 162, 184],
  [Prop.hayBale, 350, 136],
  [Prop.woodpile, 145, 134, Front.east],
  [Prop.crates, 147, 178],
  [Prop.woodpile, 367, 186, Front.east],
  [Prop.crates, 365, 142],
  // The island.
  [Prop.sandbags, 246, 160, Front.east],
  [Prop.sandbags, 266, 160, Front.west],
  [Prop.crates, 252, 137],
  [Prop.crates, 260, 183],
  [Prop.brazier, 247, 170],
  [Prop.brazier, 265, 150],
  [Prop.lorry, 247, 145, Front.east],
  [Prop.lorry, 265, 176, Front.east],
  // On the ice.
  [Prop.wreck, 236, 188, Front.east],
  [Prop.wreck, 276, 134, Front.east],
  [Prop.sledge, 233, 155],
  [Prop.sledge, 279, 166],
  [Prop.brazier, 262, 200],
  [Prop.crates, 249, 201],
  [Prop.drums, 264, 212],
  [Prop.boulder, 252, 111],
  [Prop.boulder, 262, 113],
  [Prop.boulder, 249, 97],
  [Prop.boulder, 257, 87],
  [Prop.boulder, 266, 84],
  [Prop.boulder, 255, 101],
  // The sawmill, the lodge and the forest.
  [Prop.logs, 212, 100, Front.east],
  [Prop.logs, 192, 109],
  [Prop.logs, 204, 110],
  [Prop.logs, 180, 97, Front.east],
  [Prop.sledge, 210, 92],
  [Prop.logs, 300, 100, Front.east],
  [Prop.woodpile, 314, 105],
  [Prop.sledge, 308, 107],
  [Prop.logs, 322, 92, Front.east],
  [Prop.brazier, 321, 98],
  [Prop.brazier, 209, 105],
  [Prop.logs, 160, 100],
  [Prop.logs, 352, 102],
  [Prop.boulder, 198, 82],
  [Prop.boulder, 184, 78],
  [Prop.boulder, 314, 82],
  [Prop.boulder, 328, 80],
  [Prop.crates, 233, 107],
  [Prop.crates, 281, 109],
  [Prop.sandbags, 160, 92, Front.east],
  [Prop.sandbags, 352, 92, Front.west],
  // The fields on both sides of the ice road.
  [Prop.hayBale, 158, 210],
  [Prop.hayBale, 170, 222],
  [Prop.wreck, 184, 222, Front.east],
  [Prop.boulder, 196, 208],
  [Prop.crates, 200, 224],
  [Prop.hayBale, 212, 220],
  [Prop.sandbags, 216, 206, Front.south],
  [Prop.hayBale, 354, 210],
  [Prop.hayBale, 342, 222],
  [Prop.wreck, 328, 222, Front.east],
  [Prop.boulder, 316, 208],
  [Prop.crates, 312, 224],
  [Prop.hayBale, 300, 220],
  [Prop.sandbags, 296, 206, Front.south],
  // The railway: a train for the wounded, and an express that got no further.
  [Prop.wagon, 152, 237.25],
  [Prop.wagon, 160, 237.25],
  [Prop.wagon, 168, 237.25],
  [Prop.flatWagon, 200, 242.25],
  [Prop.wagon, 208, 242.25],
  [Prop.wagon, 214, 237.25],
  [Prop.locomotive, 310, 242.25],
  [Prop.wagon, 323, 242.25],
  [Prop.wagon, 331, 242.25],
  [Prop.wagon, 354, 237.25],
  [Prop.flatWagon, 346, 237.25],
  [Prop.wagon, 299, 237.25],
  [Prop.crates, 186, 245.5],
  [Prop.coal, 326, 251],
  [Prop.crates, 332, 248],
  [Prop.logs, 164, 250],
  [Prop.sandbags, 156, 247, Front.east],
  [Prop.sandbags, 356, 247, Front.west],
  [Prop.crates, 222, 250],
  [Prop.crates, 292, 251],
  // Depots and airfields.
  [Prop.crates, 86, 208],
  [Prop.drums, 100, 228],
  [Prop.lorry, 110, 226],
  [Prop.crates, 426, 208],
  [Prop.drums, 412, 228],
  [Prop.lorry, 402, 226],
  [Prop.tent, 48, 130],
  [Prop.tent, 48, 184],
  [Prop.brazier, 48, 138],
  [Prop.drums, 46, 192],
  [Prop.tent, 464, 130],
  [Prop.tent, 464, 184],
  [Prop.brazier, 464, 138],
  [Prop.drums, 466, 192],
];

const TANKS = {
  west: [
    [TankKind.medium, 98, 213],
    [TankKind.heavy, 98, 221],
    [TankKind.flak, 86, 217],
  ],
  east: [
    [TankKind.medium, 414, 213],
    [TankKind.heavy, 414, 221],
    [TankKind.flak, 426, 217],
  ],
} as const;

/** From when on somebody has got the engine of the tank on the island to start, in seconds. */
const THAWED_SECONDS = 75;

/** A town on the Elbe in a winter after the war, with the river frozen between two armies that were allies. */
export const EISBRUCK: GameMap = {
  id: MapId.eisbruck,
  name: "Eisbrück",
  climate: Climate.winter,
  sides: [
    { team: Team.allies, spawns: [spawnsAt(145, 149, east), spawnsAt(147, 94, east), spawnsAt(146, 251, east)] },
    { team: Team.comintern, spawns: [spawnsAt(371, 172, west), spawnsAt(365, 94, west), spawnsAt(366, 251, west)] },
  ],
  ground,
  build,
  tanks: [
    ...standsOf(Team.allies, east, TANKS.west),
    ...standsOf(Team.comintern, west, TANKS.east),
    // Left behind by those who lost the war. It belongs to whoever climbs in first.
    { kind: TankKind.heavy, make: Team.axis, team: null, at: [256, 143], yaw: south, comesAfter: THAWED_SECONDS },
  ],
  planes: [
    ...standsOf(Team.allies, east, [
      [PlaneKind.fighter, 26, 140],
      [PlaneKind.diveBomber, 26, 180],
    ]),
    ...standsOf(Team.comintern, west, [
      [PlaneKind.fighter, 486, 180],
      [PlaneKind.diveBomber, 486, 140],
    ]),
  ],
  guns: gunsIn(NESTS),
  hotspots: HOTSPOTS,
  tankPosts: TANK_POSTS,
  night: null,
};

/** Within these, in metres, snow lies on all that stands. Woods further out bring their own. */
const SNOWED_IN = { from: [80, 68], to: [432, 264] } as const;

function build(world: VoxelWorld): void {
  layLand(world);
  freezeRiver(world);
  growWoods(world);
  layTracks(world);
  buildTown(world);
  buildRiver(world);
  buildForest(world);
  growTown(world);
  for (const [prop, x, z, front = Front.north] of PROPS) {
    placeProp(world, { prop, x: x * BLOCKS, z: z * BLOCKS, front });
  }
  letItSnow(world, inBlocks(SNOWED_IN.from), inBlocks(SNOWED_IN.to));
  digPits(world, NESTS);
}
