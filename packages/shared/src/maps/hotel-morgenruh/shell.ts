import { Material } from "#/world/material.ts";

import type { DoorSite, FlatPlace } from "../game-map.ts";
import { hangDoor } from "../kit/doors.ts";
import { boxFrom, type Grounds, type Origin } from "../kit/grounds.ts";
import { BLOCKS } from "../layout.ts";
import { CELLAR, CELLARS, GROUND, HALLS, HOUSE, type Hotel, type Room, SLAB, STOREY, UPPER, UPSTAIRS } from "./plan.ts";

/**
 * The house is one block of core that its rooms are cut out of. So a rocket takes the paper off a wall and the stucco off
 * a ceiling, but opens no door that somebody has to pay for.
 */

const ROOM_HEIGHT = STOREY - SLAB;
/** From the floor of a hall to a ceiling above the storey over it. */
const HALL_HEIGHT = STOREY + ROOM_HEIGHT;
const EAVES = STOREY * 2;
/** Doors reach up to the ceiling, or nearly. */
const DOOR = { width: 4, height: 6, thick: 1.5 } as const;
/** How far up a wall is panelled. */
const DADO = 3;

type Look = { floor: Material; wall: Material; dado?: Material; ceiling?: Material };

const CELLAR_LOOK: Look = { floor: Material.stone, wall: Material.sootyBrick, ceiling: Material.sootyBrick };
const OFFICE_LOOK: Look = { floor: Material.tile, wall: Material.whitewash, dado: Material.tile };
const GRAND: Look = { floor: Material.marble, wall: Material.wallpaper, dado: Material.panelling };
const PARLOUR: Look = { floor: Material.carpet, wall: Material.wallpaper, dado: Material.panelling };
const KITCHEN_LOOK: Look = { floor: Material.tile, wall: Material.tile };
const PLAIN: Look = { floor: Material.wood, wall: Material.plaster };

/** Call it once the ground is laid. */
export function raiseHouse(hotel: Hotel): void {
  const { cellar, ground, upper } = hotel;
  const { width, depth } = HOUSE;
  for (const { from, to } of Object.values(CELLARS)) {
    cellar.fill([from[0] - 1, -1, from[1] - 1], [to[0] + 1, ROOM_HEIGHT, to[1] + 1], Material.core);
  }
  ground.fill([0, 0, 0], [width, EAVES, depth], Material.ochre);
  ground.fill([0, 0, 0], [width, 3, depth], Material.stone);
  ground.fill([0.5, -SLAB, 0.5], [width - 0.5, EAVES, depth - 0.5], Material.core);
  coverWithRoofs(ground);

  cutRoom(cellar, CELLARS.boilers, ROOM_HEIGHT, CELLAR_LOOK);
  cutRoom(cellar, CELLARS.wine, ROOM_HEIGHT, CELLAR_LOOK);
  cutRoom(cellar, CELLARS.office, ROOM_HEIGHT, OFFICE_LOOK);
  cutRoom(cellar, CELLARS.morgue, ROOM_HEIGHT, OFFICE_LOOK);

  cutRoom(ground, HALLS.lobby, HALL_HEIGHT, GRAND);
  cutRoom(ground, HALLS.ballroom, HALL_HEIGHT, { ...GRAND, floor: Material.parquet });
  cutRoom(ground, HALLS.luggage, ROOM_HEIGHT, PLAIN);
  cutRoom(ground, HALLS.kitchen, ROOM_HEIGHT, KITCHEN_LOOK);
  cutRoom(ground, HALLS.cardRoom, ROOM_HEIGHT, PARLOUR);
  cutRoom(ground, HALLS.bar, ROOM_HEIGHT, { ...PARLOUR, floor: Material.parquet });
  // Nothing is left of its glass roof.
  cutRoom(ground, HALLS.winterGarden, EAVES + 12, { floor: Material.snow, wall: Material.brick, dado: Material.stone });

  cutRoom(upper, UPSTAIRS.linen, ROOM_HEIGHT, PLAIN);
  const { linen: _, ...rooms } = UPSTAIRS;
  for (const room of Object.values(rooms)) {
    cutRoom(upper, room, ROOM_HEIGHT, PARLOUR);
  }
}

/** Takes the room out of the house, and gives it its floor, its walls and its ceiling. */
function cutRoom(grounds: Grounds, { from, to }: Room, height: number, look: Look): void {
  const { floor, wall, dado = wall, ceiling = Material.plaster } = look;
  const [[west, north], [east, south]] = [from, to];
  grounds.fill([west - 0.5, -1, north - 0.5], [east + 0.5, height + 1, south + 0.5], ceiling);
  grounds.fill([west - 0.5, 0, north - 0.5], [east + 0.5, height, south + 0.5], wall);
  grounds.fill([west - 0.5, 0, north - 0.5], [east + 0.5, DADO, south + 0.5], dado);
  grounds.fill([west, 0, north], [east, height + 1, south], Material.air);
  grounds.fill([west, height, north], [east, height + 1, south], height > HALL_HEIGHT ? Material.air : ceiling);
  grounds.fill([west, -1, north], [east, 0, south], floor);
}

/** Three wings, each under a roof that gets smaller towards its top. */
function coverWithRoofs(ground: Grounds): void {
  const wings: readonly Room[] = [
    { from: [0, 0], to: [21, HOUSE.depth] },
    { from: [43, 0], to: [HOUSE.width, HOUSE.depth] },
    { from: [18, 23], to: [46, HOUSE.depth] },
  ];
  for (const { from, to } of wings) {
    for (let up = 0; up < 12; up += 1) {
      // Out over the walls first, then in: steep below and flat above.
      const inset = up < 8 ? up * 0.5 - 0.5 : up - 4.5;
      ground.fill(
        [from[0] + inset, EAVES + up, from[1] + inset],
        [to[0] - inset, EAVES + up + 1, to[1] - inset],
        Material.slate,
      );
    }
  }
  for (const [east, south] of [
    [8, 10],
    [12, 34],
    [52, 14],
    [56, 36],
  ] as const) {
    ground.fill([east, EAVES, south], [east + 2, EAVES + 17, south + 1.5], Material.brick);
  }
}

/** A way through a wall, in a frame of wood. */
export function cutWay(grounds: Grounds, { from, to }: Room, height: number = DOOR.height): void {
  const runsEast = to[0] - from[0] >= to[1] - from[1];
  const [asideX, asideZ] = runsEast ? [0.5, 0] : [0, 0.5];
  const frame = grounds;
  frame.fill([from[0] - asideX, 0, from[1] - asideZ], [to[0] + asideX, height + 1, to[1] + asideZ], Material.panelling);
  frame.fill([from[0], 0, from[1]], [to[0], height, to[1]], Material.air);
  frame.fill([from[0], -1, from[1]], [to[0], 0, to[1]], Material.carpet);
}

/** Between two rooms of the same floor that belong together. */
const ARCHES: { readonly [Floor in keyof Hotel]: readonly Room[] } = {
  cellar: [CELLARS.passage, CELLARS.morgueArch, CELLARS.wineArch],
  ground: [{ from: [50, 32], to: [56, 33] }],
  upper: [
    { from: [8, 12], to: [12, 14] },
    { from: [47, 4], to: [48, 6] },
    { from: [47, 13], to: [48, 17] },
    { from: [47, 24], to: [48, 26] },
    { from: [47, 33], to: [48, 35] },
    { from: [47, 40], to: [48, 42] },
    // From room to room, so that nobody is caught in one.
    { from: [52, 7], to: [54, 8] },
    { from: [58, 21], to: [59, 22] },
    { from: [59, 29], to: [61, 30] },
    { from: [51, 37], to: [53, 38] },
  ],
};

type DoorPlan = { name: string; price: number; origin: Origin; wall: Room };

/** What has to be opened before anybody gets on, floor by floor. `wall` is the way through it. */
const DOOR_PLANS: readonly DoorPlan[] = [
  { name: "Bar", price: 750, origin: GROUND, wall: { from: [42, 37], to: [44, 41] } },
  { name: "Ballroom", price: 1000, origin: GROUND, wall: { from: [20, 33], to: [22, 37] } },
  { name: "Winter garden", price: 1000, origin: GROUND, wall: { from: [36, 22], to: [40, 24] } },
  { name: "Front door", price: 750, origin: GROUND, wall: { from: [30, 44], to: [34, 46] } },
  { name: "Terrace door", price: 1000, origin: GROUND, wall: { from: [8, 44], to: [12, 46] } },
  { name: "Stage door", price: 1000, origin: GROUND, wall: { from: [14, 12], to: [18, 14] } },
  { name: "Porters' door", price: 1000, origin: GROUND, wall: { from: [20, 6], to: [22, 10] } },
  { name: "Greenhouse door", price: 1000, origin: GROUND, wall: { from: [42, 6], to: [44, 10] } },
  { name: "Servants' door", price: 1000, origin: GROUND, wall: { from: [50, 22], to: [54, 24] } },
  { name: "Office of Night Work", price: 1250, origin: CELLAR, wall: { from: [30, 22], to: [34, 24] } },
  { name: "East corridor", price: 1000, origin: UPPER, wall: { from: [42, 25], to: [44, 29] } },
  { name: "Royal box", price: 750, origin: UPPER, wall: { from: [20, 25], to: [22, 29] } },
];

export const DOORS: readonly DoorSite[] = DOOR_PLANS.map(({ name, price, origin, wall: { from, to } }) => {
  const runsEast = to[0] - from[0] > to[1] - from[1];
  const [spanX, spanZ] = runsEast ? [DOOR.width, DOOR.thick] : [DOOR.thick, DOOR.width];
  const middle: FlatPlace = [origin.x + from[0] + spanX / 2, origin.z + from[1] + spanZ / 2];
  return {
    name,
    price,
    at: middle,
    level: origin.level / BLOCKS,
    box: boxFrom(origin, [from[0], 0, from[1]], [from[0] + spanX, DOOR.height, from[1] + spanZ]),
  };
});

/** Call it when everything else stands. */
export function openWays({ cellar, ground, upper }: Hotel): void {
  for (const [grounds, arches] of [
    [cellar, ARCHES.cellar],
    [ground, ARCHES.ground],
    [upper, ARCHES.upper],
  ] as const) {
    for (const arch of arches) {
      cutWay(grounds, arch);
    }
  }
  const floors = new Map([
    [CELLAR, cellar],
    [UPPER, upper],
  ]);
  for (const { origin, wall } of DOOR_PLANS) {
    cutWay(floors.get(origin) ?? ground, wall);
  }
  for (const { box } of DOORS) {
    hangDoor(ground, box);
  }
}
