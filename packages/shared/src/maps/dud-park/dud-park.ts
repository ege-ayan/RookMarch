import { PITCH } from "#/football/pitch.ts";
import { Team } from "#/team.ts";
import { TankKind } from "#/vehicles/tank-kinds.ts";
import { WORLD_METRES } from "#/world/dimensions.ts";
import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type FlatPlace, type GameMap, MapId, type VehicleStand } from "../game-map.ts";
import { layGround } from "../groundwork.ts";
import type { Rect } from "../kit/lines.ts";
import { field, painted, patches, way } from "../kit/paint.ts";
import { Front } from "../kit/plot.ts";
import { Prop } from "../kit/props.ts";
import { plain, sculpt } from "../kit/sculpt.ts";
import { SitePlan } from "../kit/site-plan.ts";
import { growAll, type Placed, placeAll } from "../kit/strew.ts";
import { growBeech, growBirch, growOak, growThicket } from "../kit/trees.ts";
import { Heading, spawnsAt, standsOf } from "../layout.ts";
import { rolling } from "../terrain.ts";
import { coverAt, GRASS, raiseStadium } from "./stadium.ts";

const [MIDDLE_X, MIDDLE_Z] = PITCH.middle;

/** All that is level: the stadium, and the ground before it where everybody has left what they came in. */
const LEVEL: Rect = [MIDDLE_X - 92, MIDDLE_Z - 62, 184, 138];
const CAR_PARK: Rect = [MIDDLE_X - 46, MIDDLE_Z + 50, 92, 22];
const ROAD: readonly FlatPlace[] = [
  [MIDDLE_X, MIDDLE_Z + 60],
  [MIDDLE_X + 6, MIDDLE_Z + 110],
  [MIDDLE_X - 20, MIDDLE_Z + 180],
  [MIDDLE_X + 10, MIDDLE_Z + 330],
];

/**
 * Where the tanks of a side line up, in metres from the middle of the pitch towards its own goal, and aside. A keeper
 * and two lines come first. The last ones are only used when somebody stands on all others.
 */
const LINE_UP: readonly (readonly [back: number, aside: number])[] = [
  [18, 0],
  [26, -13],
  [26, 13],
  [43, 0],
  [34, 0],
  [43, -14],
  [43, 14],
  [34, -21],
  [34, 21],
];

const PARKED: readonly Placed[] = [
  [Prop.lorry, MIDDLE_X - 38, MIDDLE_Z + 57],
  [Prop.lorry, MIDDLE_X - 31, MIDDLE_Z + 57],
  [Prop.bus, MIDDLE_X - 20, MIDDLE_Z + 58, Front.east],
  [Prop.car, MIDDLE_X + 16, MIDDLE_Z + 56],
  [Prop.car, MIDDLE_X + 22, MIDDLE_Z + 56],
  [Prop.lorry, MIDDLE_X + 30, MIDDLE_Z + 57],
  [Prop.tent, MIDDLE_X + 38, MIDDLE_Z + 66],
  [Prop.tent, MIDDLE_X - 38, MIDDLE_Z + 67],
  [Prop.stall, MIDDLE_X - 8, MIDDLE_Z + 67],
  [Prop.stall, MIDDLE_X + 14, MIDDLE_Z + 67],
  [Prop.shells, MIDDLE_X + 40, MIDDLE_Z + 57],
  [Prop.crates, MIDDLE_X + 44, MIDDLE_Z + 61],
  [Prop.fallenPlane, MIDDLE_X + 104, MIDDLE_Z + 92],
  [Prop.wreck, MIDDLE_X - 102, MIDDLE_Z + 84, Front.east],
  [Prop.tankHull, MIDDLE_X - 112, MIDDLE_Z - 40],
];

/** An aerodrome was bombed here, and not everything went off. The ground has been used for something else since. */
export const DUD_PARK: GameMap = {
  id: MapId.dudPark,
  name: "Dud Park",
  climate: Climate.floodlights,
  sides: [
    { team: Team.allies, spawns: [spawnsAt(MIDDLE_X - 40, MIDDLE_Z, Heading.east)] },
    { team: Team.axis, spawns: [spawnsAt(MIDDLE_X + 40, MIDDLE_Z, Heading.west)] },
  ],
  ground: sculpt((x, z) => 38 + rolling(x, z, 110) * 13 + rolling(x + 900, z, 37) * 4, [plain(GRASS, LEVEL, 46)]),
  build,
  tanks: [...lineUp(Team.allies), ...lineUp(Team.axis)],
  planes: [],
  guns: [],
  hotspots: [],
  supplies: [],
  strongholds: [],
  cars: [],
  zones: [],
  tankPosts: [],
  night: null,
};

function lineUp(team: typeof Team.allies | typeof Team.axis): VehicleStand<TankKind>[] {
  const [end, yaw] = team === Team.allies ? [-1, Heading.east] : [1, Heading.west];
  return standsOf(
    team,
    yaw,
    LINE_UP.map(([back, aside]) => [TankKind.medium, MIDDLE_X + end * back, MIDDLE_Z + aside] as const),
  );
}

function build(world: VoxelWorld): void {
  const meadow = painted(patches(9, Material.grass, Material.grass, Material.grass, Material.soil), [
    way(ROAD, 7, patches(3, Material.gravel, Material.gravel, Material.soil)),
    field(CAR_PARK, patches(4, Material.gravel, Material.gravel, Material.mud)),
  ]);
  layGround(world, { surface: (x, z) => coverAt(x, z) ?? meadow(x, z), below: Material.soil });
  raiseStadium(world);
  const plan = new SitePlan();
  plan.take(LEVEL);
  plan.takeWay(ROAD, 14);
  placeAll(world, plan, PARKED);
  const everywhere: Rect = [0, 0, WORLD_METRES.x, WORLD_METRES.z];
  growAll(
    world,
    plan,
    { within: everywhere, spacing: 9, seed: 211, share: (x, z) => (rolling(x + 400, z, 60) > 0.52 ? 62 : 7) },
    [growOak, growBeech, growThicket, growBirch, growOak],
    2,
  );
}
