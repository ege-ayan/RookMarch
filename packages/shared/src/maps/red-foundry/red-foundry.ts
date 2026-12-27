import { Team } from "#/team.ts";
import { GunKind } from "#/vehicles/fixed-gun.ts";
import { PlaneKind } from "#/vehicles/plane-kinds.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type FlatPlace, type GameMap, MapId } from "../game-map.ts";
import { Front } from "../kit/plot.ts";
import { Prop, placeProp } from "../kit/props.ts";
import { BLOCKS, digPits, gunsIn, Heading, type Nest, spawnsAt, standsOf } from "../layout.ts";
import { buildCity, growPlants, layLand } from "./city.ts";
import { buildFactory } from "./factory.ts";
import { ground } from "./lie-of-the-land.ts";

const { north, east, west } = Heading;

const NESTS: readonly Nest[] = [
  { kind: GunKind.flak, team: Team.axis, at: [146, 146], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.axis, at: [146, 206], yaw: east, open: [-1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [366, 146], yaw: west, open: [1, 0] },
  { kind: GunKind.flak, team: Team.comintern, at: [366, 206], yaw: west, open: [1, 0] },
  // At both ends of the hall, along the boulevard, and over the yard.
  { kind: GunKind.machineGun, team: Team.axis, at: [219, 163], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [293, 157], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [200, 122], yaw: east, open: [-1, 0] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [312, 122], yaw: west, open: [1, 0] },
  { kind: GunKind.machineGun, team: Team.axis, at: [240, 228], yaw: north, open: [0, 1] },
  { kind: GunKind.machineGun, team: Team.comintern, at: [272, 228], yaw: north, open: [0, 1] },
];

const HOTSPOTS: readonly FlatPlace[] = [
  // The hall.
  [256, 164],
  [226, 160],
  [286, 160],
  [240, 145],
  [272, 145],
  [240, 175],
  [272, 175],
  // Around it.
  [231, 132],
  [281, 132],
  [209, 158],
  [301, 158],
  [256, 188],
  [230, 187],
  [282, 187],
  // The workshops.
  [188, 157],
  [324, 157],
  [188, 140],
  [324, 140],
  // The boulevard and its houses.
  [256, 106],
  [196, 101],
  [316, 101],
  [256, 126],
  [224, 92],
  [288, 92],
  // The yard.
  [195, 200],
  [317, 200],
  [222, 198],
  [290, 198],
  [256, 206],
  [256, 226],
  [218, 236],
  [294, 236],
  [190, 215],
  [322, 215],
];

/** What a match for zones is about. */
const ZONES: readonly FlatPlace[] = [
  [209, 158],
  [256, 164],
  [301, 158],
];

const TANK_POSTS: readonly FlatPlace[] = [
  [160, 112],
  [186, 111],
  [212, 110],
  [244, 118],
  [268, 118],
  [300, 110],
  [326, 111],
  [352, 112],
  [210, 146],
  [210, 172],
  [301, 146],
  [301, 172],
  [256, 189],
];

type Placed = readonly [prop: Prop, x: number, z: number, front?: Front];

/** In metres. */
const PROPS: readonly Placed[] = [
  // The boulevard.
  [Prop.tram, 233, 109],
  [Prop.tram, 279, 109],
  [Prop.wreck, 172, 108, Front.south],
  [Prop.lorry, 340, 116],
  [Prop.wreck, 256, 122],
  [Prop.sandbags, 205, 116, Front.east],
  [Prop.sandbags, 307, 116, Front.west],
  [Prop.rubble, 190, 104],
  [Prop.rubble, 322, 104],
  [Prop.crates, 156, 118],
  [Prop.crates, 356, 118],
  [Prop.sandbags, 250, 106, Front.south],
  [Prop.sandbags, 263, 106, Front.south],
  // Between the boulevard and the hall.
  [Prop.girders, 224, 121],
  [Prop.girders, 288, 121],
  [Prop.crates, 218, 131],
  [Prop.crates, 294, 131],
  [Prop.drums, 206, 132],
  [Prop.drums, 298, 131],
  // Beside the hall.
  [Prop.crates, 206, 154],
  [Prop.sandbags, 204, 162, Front.east],
  [Prop.drums, 206, 178],
  [Prop.sandbags, 309, 164, Front.west],
  [Prop.crates, 309, 150],
  // Where the teams come from.
  [Prop.sandbags, 171, 142, Front.east],
  [Prop.crates, 171, 176],
  [Prop.lorry, 154, 142, Front.east],
  [Prop.sandbags, 341, 142, Front.west],
  [Prop.crates, 341, 176],
  [Prop.lorry, 358, 142, Front.east],
  [Prop.rubble, 178, 121],
  [Prop.rubble, 334, 121],
  // The yard and what is south of it.
  [Prop.coal, 278, 221],
  [Prop.coal, 180, 222],
  [Prop.coal, 330, 200],
  [Prop.crates, 256, 199],
  [Prop.sandbags, 248, 214, Front.north],
  [Prop.sandbags, 264, 214, Front.north],
  [Prop.crates, 212, 207],
  [Prop.crates, 300, 207],
  [Prop.wreck, 236, 240],
  [Prop.wreck, 276, 240, Front.south],
  [Prop.girders, 256, 238],
  [Prop.rubble, 196, 242],
  [Prop.rubble, 318, 242],
  [Prop.crates, 160, 240],
  [Prop.crates, 352, 240],
  // Depots and airfields.
  [Prop.crates, 94, 122],
  [Prop.drums, 104, 124],
  [Prop.lorry, 116, 122],
  [Prop.crates, 418, 122],
  [Prop.drums, 408, 124],
  [Prop.lorry, 396, 122],
  [Prop.tent, 48, 140],
  [Prop.tent, 48, 180],
  [Prop.drums, 46, 190],
  [Prop.tent, 464, 140],
  [Prop.tent, 464, 180],
  [Prop.drums, 466, 190],
];

/** Stalingrad: a tank factory that still builds tanks while both armies fight over it. */
export const RED_FOUNDRY: GameMap = {
  id: MapId.redFoundry,
  name: "Red Foundry",
  climate: Climate.smoke,
  sides: [
    { team: Team.axis, spawns: [spawnsAt(158, 160, east), spawnsAt(156, 98, east), spawnsAt(158, 226, east)] },
    { team: Team.comintern, spawns: [spawnsAt(354, 160, west), spawnsAt(356, 98, west), spawnsAt(354, 226, west)] },
  ],
  ground,
  build,
  tanks: [
    ...standsOf(Team.axis, east, [
      [TankKind.medium, 104, 112],
      [TankKind.medium, 96, 112],
    ]),
    ...standsOf(Team.comintern, west, [
      [TankKind.medium, 408, 112],
      [TankKind.medium, 416, 112],
    ]),
  ],
  planes: [
    ...standsOf(Team.axis, east, [
      [PlaneKind.fighter, 26, 140],
      [PlaneKind.diveBomber, 26, 160],
    ]),
    ...standsOf(Team.comintern, west, [
      [PlaneKind.fighter, 486, 180],
      [PlaneKind.diveBomber, 486, 160],
    ]),
  ],
  guns: gunsIn(NESTS),
  hotspots: HOTSPOTS,
  zones: ZONES,
  tankPosts: TANK_POSTS,
  night: null,
};

function build(world: VoxelWorld): void {
  layLand(world);
  growPlants(world);
  buildFactory(world);
  buildCity(world);
  for (const [prop, x, z, front = Front.north] of PROPS) {
    placeProp(world, { prop, x: x * BLOCKS, z: z * BLOCKS, front });
  }
  digPits(world, NESTS);
}
