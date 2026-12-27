import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type FlatPlace, type GameMap, MapId } from "../game-map.ts";
import { Front } from "../kit/plot.ts";
import { Prop, placeProp } from "../kit/props.ts";
import { BLOCKS, digPits, gunsIn, Heading, type Nest, spawnsAt, standsOf } from "../layout.ts";
import { buildDesert, layDesert } from "./desert.ts";
import { ground } from "./lie-of-the-land.ts";
import { buildTown } from "./town.ts";

const { east, south, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.allies, at: [130, 104], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.allies, at: [130, 184], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [382, 104], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [382, 184], yaw: west, open: [1, 0] },
  // Below the southern wall of the town, by the hangar, and on the outer dunes.
  { kind: GunKind.machineGun, team: Team.allies, at: [226, 133], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.axis, at: [286, 133], yaw: south, open: [0, -1] },
  { kind: GunKind.machineGun, team: Team.allies, at: [238, 182], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [274, 182], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.allies, at: [168, 214], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [344, 214], yaw: west, open: [1, 0] },
  // Left behind in the open. Whoever dares can use it.
  { kind: GunKind.heavy, team: Team.axis, at: [256, 247], yaw: south, open: null },
];

const HOTSPOTS: readonly FlatPlace[] = [
  // The market and the town, which would stay empty if there were not more of them.
  [256, 93],
  [256, 121],
  [256, 80],
  [244, 86],
  [268, 86],
  [222, 93],
  [290, 93],
  [222, 112],
  [290, 112],
  [246, 104],
  [266, 104],
  [230, 69],
  [282, 69],
  [216, 80],
  [296, 80],
  [212, 97],
  [300, 97],
  [236, 112],
  [276, 112],
  [222, 88],
  [290, 88],
  // The wadi, the hangar, the strip and the plain.
  [256, 157],
  [256, 182],
  [226, 160],
  [286, 160],
  [244, 194],
  [268, 194],
  [214, 196],
  [298, 196],
  [192, 224],
  [320, 224],
];

/** What a match for zones is about. */
const ZONES: readonly FlatPlace[] = [
  [222, 93],
  [256, 157],
  [290, 93],
];

const TANK_POSTS: readonly FlatPlace[] = [
  [166, 93],
  [192, 93],
  [320, 93],
  [346, 93],
  [256, 93],
  [256, 138],
  [180, 134],
  [332, 134],
  [180, 176],
  [332, 176],
  [220, 196],
  [292, 196],
  [150, 236],
  [192, 236],
  [240, 236],
  [272, 236],
  [320, 236],
  [362, 236],
];

type Placed = readonly [prop: Prop, x: number, z: number, front?: Front];

/** Those of the western half, in metres. They stand in a mirror in the east. */
const PROPS: readonly Placed[] = [
  // The market.
  [Prop.stall, 243, 98],
  [Prop.stall, 249, 86, Front.south],
  [Prop.crates, 246, 90],
  [Prop.cart, 239, 90, Front.east],
  [Prop.well, 251, 99],
  [Prop.sandbags, 236, 96, Front.west],
  // The road through the town, and the souk.
  [Prop.crates, 218, 90],
  [Prop.cart, 230, 97],
  [Prop.sandbags, 209, 98, Front.west],
  [Prop.stall, 213, 111],
  [Prop.stall, 233, 114, Front.south],
  [Prop.crates, 223, 111],
  [Prop.drums, 219, 115],
  [Prop.crates, 236, 121],
  [Prop.crates, 224, 69],
  [Prop.cart, 236, 70],
  // Between the town and the wadi.
  [Prop.crates, 214, 134],
  [Prop.sandbags, 246, 135, Front.south],
  [Prop.wreck, 236, 144, Front.east],
  // In the wadi.
  [Prop.crates, 248, 156],
  [Prop.sandbags, 234, 159, Front.east],
  [Prop.wreck, 210, 156],
  [Prop.rubble, 186, 153],
  [Prop.crates, 172, 154],
  [Prop.sandbags, 156, 153, Front.east],
  // The strip.
  [Prop.drums, 242, 189],
  [Prop.crates, 233, 188],
  [Prop.lorry, 222, 188],
  [Prop.wreck, 204, 197, Front.east],
  [Prop.sandbags, 232, 200, Front.south],
  [Prop.crates, 196, 189],
  // The plain.
  [Prop.wreck, 192, 230, Front.east],
  [Prop.wreck, 238, 246],
  [Prop.crates, 250, 240],
  [Prop.sandbags, 246, 214, Front.south],
  // Where the team comes from.
  [Prop.tent, 126, 116],
  [Prop.tent, 122, 160],
  [Prop.tent, 122, 200],
  [Prop.sandbags, 144, 168, Front.east],
  [Prop.sandbags, 142, 212, Front.east],
  [Prop.crates, 143, 121],
  [Prop.crates, 142, 162],
  [Prop.lorry, 122, 176, Front.east],
  // Depot and airfield.
  [Prop.crates, 78, 220],
  [Prop.drums, 88, 218],
  [Prop.tent, 98, 220],
  [Prop.tent, 50, 130],
  [Prop.tent, 50, 176],
  [Prop.drums, 48, 190],
];

const TANKS = {
  west: [
    [TankKind.medium, 88, 228],
    [TankKind.medium, 88, 238],
    [TankKind.heavy, 88, 249],
  ],
  east: [
    [TankKind.medium, 424, 228],
    [TankKind.medium, 424, 238],
    [TankKind.heavy, 424, 249],
  ],
} as const;

/** Tunisia: a walled town, a dry valley to creep along, and open desert for tanks. */
export const KASR_EL_WADI: GameMap = {
  id: MapId.kasrElWadi,
  name: "Kasr el-Wadi",
  climate: Climate.desert,
  sides: [
    { team: Team.allies, spawns: [spawnsAt(142, 112, east), spawnsAt(132, 168, east), spawnsAt(132, 212, east)] },
    { team: Team.axis, spawns: [spawnsAt(370, 112, west), spawnsAt(380, 168, west), spawnsAt(380, 212, west)] },
  ],
  ground,
  build,
  tanks: [...standsOf(Team.allies, east, TANKS.west), ...standsOf(Team.axis, west, TANKS.east)],
  planes: [
    ...standsOf(Team.allies, east, [
      [PlaneKind.fighter, 26, 130],
      [PlaneKind.interceptor, 26, 155],
      [PlaneKind.diveBomber, 26, 180],
    ]),
    ...standsOf(Team.axis, west, [
      [PlaneKind.fighter, 486, 130],
      [PlaneKind.interceptor, 486, 155],
      [PlaneKind.diveBomber, 486, 180],
    ]),
  ],
  guns: gunsIn(NESTS),
  hotspots: HOTSPOTS,
  zones: ZONES,
  tankPosts: TANK_POSTS,
  night: null,
};

function build(world: VoxelWorld): void {
  layDesert(world);
  buildTown(world);
  buildDesert(world);
  for (const [prop, x, z, front = Front.north] of PROPS) {
    placeProp(world, { prop, x: x * BLOCKS, z: z * BLOCKS, front });
    placeProp(world, { prop, x: (512 - x) * BLOCKS, z: z * BLOCKS, front: mirrorOf(front) });
  }
  digPits(world, NESTS);
}

function mirrorOf(front: Front): Front {
  if (front === Front.east) {
    return Front.west;
  }
  return front === Front.west ? Front.east : front;
}
