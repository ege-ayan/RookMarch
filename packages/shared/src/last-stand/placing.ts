import type { FlatPlace } from "../maps/game-map.ts";
import { directionOf } from "../movement/angles.ts";
import { isFree, type Position } from "../movement/collision.ts";
import { PLAYER_HALF_WIDTH } from "../movement/player.ts";
import { asSentPlace } from "../protocol/quantities.ts";
import { BLOCK_METRES } from "../world/dimensions.ts";
import { firstBlock } from "../world/raycast.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { DeviceKind, StandDevice } from "./devices.ts";

/** What somebody wants to set up, where, and which way it looks. */
export type BuildOrder = { kind: DeviceKind; place: Position; yaw: number };

/** Why nothing can be set up at a place. */
export const Hindrance = {
  /** There is no floor, or something stands in the way. */
  noRoom: 0,
  /** Another device is too near. */
  crowded: 1,
  /** People have as many as there can be. */
  tooMany: 2,
} as const;
export type Hindrance = (typeof Hindrance)[keyof typeof Hindrance];

/** So many can stand at the same time. */
export const MOST_DEVICES = 24;
/** How far from their feet somebody can set something up, in metres. */
const ARM = { least: 1.3, most: 5 } as const;
/** Where there is no floor, one is looked for nearer to them in steps of so many metres. */
const STEP_BACK = 0.25;
/** The server sees people a moment later than they see themselves. */
const LAG_METRES = 1.5;
const APART_METRES = 1.4;
/** How far above and below their feet somebody can work, in metres, and how much room a device needs. */
const LEVELS = { up: 1.5, down: 3 } as const;
const DEVICE_HEIGHT = 1;
/** Walls are looked for at this height, above whatever is low enough to set something up on. */
const WALL_HEIGHT = 1.7;
/** Nothing is set up nearer to a wall than this. */
const OFF_THE_WALL = 0.4;

/** The floor at a place that is nearest to this height, from a step above it downwards, or null. */
export function floorNear(world: VoxelWorld, [x, z]: FlatPlace, height: number): Position | null {
  const top = Math.round((height + LEVELS.up) / BLOCK_METRES);
  const bottom = Math.round((height - LEVELS.down) / BLOCK_METRES);
  for (let level = top; level >= bottom; level -= 1) {
    const feet: Position = [x, level * BLOCK_METRES, z];
    const isHeld = world.isSolidAt(Math.floor(x / BLOCK_METRES), level - 1, Math.floor(z / BLOCK_METRES));
    if (isHeld && isFree(world, { feet, halfWidth: PLAYER_HALF_WIDTH, height: DEVICE_HEIGHT })) {
      return feet;
    }
  }
  return null;
}

/** Where somebody would set something up who looks that way, or null if there is no floor for it. */
export function placeAhead(
  world: VoxelWorld,
  { feet, eyes, yaw, pitch }: { feet: Position; eyes: Position; yaw: number; pitch: number },
): Position | null {
  const down = Math.tan(Math.max(0, -pitch));
  const looked = down === 0 ? ARM.most : (eyes[1] - feet[1]) / down;
  const metres = Math.min(ARM.most, Math.max(ARM.least, looked));
  const [aheadX, , aheadZ] = directionOf(yaw, 0);
  const from: Position = [feet[0], feet[1] + WALL_HEIGHT, feet[2]];
  const reach = metres + OFF_THE_WALL;
  const wall = firstBlock(world, from, [from[0] + aheadX * reach, from[1], from[2] + aheadZ * reach]);
  const free = Math.min(metres, wall === null ? metres : wall.share * reach - OFF_THE_WALL);
  for (let way = free; way > 0; way -= STEP_BACK) {
    // Exactly as the server will read it, which may otherwise find a corner in the way.
    const [x, , z] = asSentPlace([feet[0] + aheadX * way, feet[1], feet[2] + aheadZ * way]);
    const floor = floorNear(world, [x, z], feet[1]);
    if (floor !== null) {
      return floor;
    }
  }
  return null;
}

/** What keeps something from being set up there, or null. */
export function hindranceAt(
  world: VoxelWorld,
  devices: readonly Pick<StandDevice, "place">[],
  place: Position | null,
): Hindrance | null {
  if (devices.length >= MOST_DEVICES) {
    return Hindrance.tooMany;
  }
  const floor = place === null ? null : floorNear(world, [place[0], place[2]], place[1]);
  if (place === null || floor === null || Math.abs(floor[1] - place[1]) > BLOCK_METRES) {
    return Hindrance.noRoom;
  }
  return devices.some((device) => metresBetween(device.place, place) < APART_METRES) ? Hindrance.crowded : null;
}

/** Whether somebody could have set that up from there, as far as the server can tell. */
export function isInArmsReach(feet: Position, place: Position): boolean {
  const isLevel = Math.abs(place[1] - feet[1]) < LEVELS.down + LAG_METRES;
  return isLevel && Math.hypot(place[0] - feet[0], place[2] - feet[2]) < ARM.most + LAG_METRES;
}

function metresBetween([x, y, z]: Position, to: Position): number {
  return Math.hypot(to[0] - x, to[1] - y, to[2] - z);
}
