import { Team } from "#/team.ts";
import { BLOCK_METRES } from "#/world/dimensions.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import { Climate, type FlatPlace, type GameMap, MapId, type SpawnArea } from "../game-map.ts";
import { Heading } from "../layout.ts";
import { letItSnow } from "../snow.ts";
import { furnishBallroom } from "./ballroom.ts";
import { furnishUpstairs } from "./bedrooms.ts";
import { BREACHES, breakIn } from "./breaches.ts";
import { furnishBoilerRoom, furnishMorgue, furnishOffice, furnishWineCellar } from "./cellars.ts";
import { buildForecourt } from "./forecourt.ts";
import { furnishLobby } from "./lobby.ts";
import { ENGINES, STORES } from "./machines.ts";
import { furnishBar, furnishCardRoom } from "./parlours.ts";
import { CELLAR, CORNER, FORECOURT, GROUND, HOUSE, hotelIn, SLAB, STOREY, UPPER } from "./plan.ts";
import { furnishKitchen, furnishLuggageRoom } from "./service-rooms.ts";
import { DOORS, openWays, raiseHouse } from "./shell.ts";
import { buildStairs } from "./stairs.ts";
import { ground, growWoods, layLand, SNOWED } from "./surroundings.ts";
import { furnishWinterGarden } from "./winter-garden.ts";

/** Just inside the front door, looking at the stairs. */
const START: SpawnArea = {
  yaw: Heading.north,
  level: GROUND.level * BLOCK_METRES,
  places: [
    [31, 41],
    [33, 41],
    [31, 43],
    [33, 43],
  ].map(([east = 0, south = 0]): FlatPlace => [CORNER.x + east, CORNER.z + south]),
};

/** A grand hotel in the snow, on the last night of the year. Somebody has ordered a wake-up call for everybody. */
export const HOTEL_MORGENRUH: GameMap = {
  id: MapId.hotelMorgenruh,
  name: "Hotel Morgenruh",
  climate: Climate.winter,
  sides: [
    { team: Team.allies, spawns: [START] },
    { team: Team.axis, spawns: [START] },
  ],
  ground,
  build,
  tanks: [],
  planes: [],
  guns: [],
  hotspots: [],
  supplies: [],
  strongholds: [],
  cars: [],
  zones: [],
  tankPosts: [],
  night: {
    area: { x: CORNER.x, z: CORNER.z, width: HOUSE.width, depth: FORECOURT.to[1] },
    start: START,
    breaches: BREACHES,
    stores: STORES,
    doors: DOORS,
    engines: ENGINES,
    house: {
      area: { x: CORNER.x, z: CORNER.z, ...HOUSE },
      ceilings: [CELLAR, GROUND, UPPER].map(({ level }) => (level + STOREY - SLAB) * BLOCK_METRES),
    },
  },
};

function build(world: VoxelWorld): void {
  const hotel = hotelIn(world);
  layLand(world);
  raiseHouse(hotel);
  furnishLobby(hotel);
  furnishBallroom(hotel);
  furnishBar(hotel);
  furnishCardRoom(hotel);
  furnishKitchen(hotel);
  furnishLuggageRoom(hotel);
  furnishWinterGarden(hotel);
  furnishBoilerRoom(hotel);
  furnishOffice(hotel);
  furnishMorgue(hotel);
  furnishWineCellar(hotel);
  furnishUpstairs(hotel);
  buildStairs(hotel);
  buildForecourt(hotel);
  openWays(hotel);
  breakIn(hotel);
  growWoods(world);
  letItSnow(world, ...SNOWED);
}
