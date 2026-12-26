import { firstObstacle } from "../maps/landscape.ts";
import { directionOf } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerCommand } from "../movement/player.ts";
import { BLOCK_METRES } from "../world/dimensions.ts";
import { placeBetween } from "../world/raycast.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { ThrownWeapon } from "./arsenal.ts";
import { type Bullet, bulletAlong, flown } from "./bullet.ts";
import { eyesOf, type Soldier } from "./soldier.ts";

/** Thrown this much higher than where one looks, in radians. */
export const LIFT = 0.16;
const STEEPEST = Math.PI / 2 - 0.01;

/** The shares of its speed that a grenade keeps, away from what it hits and along it. */
const BOUNCE = 0.38;
const SLIDE = 0.55;
/** How far from a block it is turned back, in metres, so that it is never inside of one. */
const CLEARANCE = 0.04;

/** What a soldier throws with this command. Client and server get the very same. */
export function thrownBy({ body }: Soldier, weapon: ThrownWeapon, { input }: PlayerCommand): Bullet {
  const direction = directionOf(input.yaw, Math.min(STEEPEST, input.pitch + LIFT));
  return bulletAlong(weapon, eyesOf(body), direction);
}

/** Where something that bounces is a tick later. */
export function bounced(world: VoxelWorld, bullet: Bullet): Bullet {
  const next = flown(bullet);
  const met = firstObstacle(world, bullet.position, next.position);
  if (met === null) {
    return next;
  }
  const { normal } = met;
  const [x, y, z] = placeBetween(bullet.position, next.position, met.share);
  const turned: Position = [x + normal[0] * CLEARANCE, y + normal[1] * CLEARANCE, z + normal[2] * CLEARANCE];
  const [speedX, speedY, speedZ] = next.velocity;
  const velocity: Position = [
    normal[0] === 0 ? speedX * SLIDE : -speedX * BOUNCE,
    normal[1] === 0 ? speedY * SLIDE : -speedY * BOUNCE,
    normal[2] === 0 ? speedZ * SLIDE : -speedZ * BOUNCE,
  ];
  // In a corner, the way back from one block may lead into another.
  return { weapon: bullet.weapon, position: isInBlock(world, turned) ? bullet.position : turned, velocity };
}

function isInBlock(world: VoxelWorld, [x, y, z]: Position): boolean {
  return world.isSolidAt(Math.floor(x / BLOCK_METRES), Math.floor(y / BLOCK_METRES), Math.floor(z / BLOCK_METRES));
}
