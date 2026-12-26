import { GROUND_MIDDLE, surfaceAt } from "../maps/landscape.ts";
import type { PlayerInput } from "../movement/player.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { PlaneState } from "./plane.ts";
import { turnRate } from "./turn-rate.ts";

export type Heading = Pick<PlayerInput, "yaw" | "pitch">;

/** Aircraft are kept below this height, in metres. */
export const CEILING_METRES = 130;
/** Beyond this distance from the middle of the map they are turned back. */
export const BORDER_METRES = 290;

/** How far above everything an aircraft is kept. */
const CLEARANCE_METRES = 8;
/** Seconds ahead for which everything is looked at that the aircraft could reach by turning. */
const NEAR_OUTLOOK = [0.3, 0.6, 0.9, 1.2, 1.5, 1.8] as const;
/** After that, only what lies on its way. */
const FAR_OUTLOOK = [2.2, 2.7, 3.2] as const;
/** How far apart it is looked, in metres. No tower is narrower. */
const OUTLOOK_SPACING = 6;
/** To both sides of the way, in metres, so that no wing touches anything. */
const WINGS = [-6, 0, 6] as const;

/** How far a wing reaches, and what must be free under its tip, in metres. */
const WING_METRES = 5;
const WING_CLEARANCE = 3.5;

/** An aircraft is slow to begin a turn. What it loses to that counts as this many seconds. */
const DELAY_SECONDS = 0.4;
/** Pulling out takes this much more room than in theory. */
const CAUTION = 1.4;
/** The steepest that an aircraft is made to climb. */
const STEEPEST_RESCUE = 1.2;

/**
 * The heading closest to the wanted one that does not end in the ground, in the clouds or outside of
 * the map. With this, somebody who has never flown only has to look where they want to go.
 */
export function safeHeading(world: VoxelWorld, plane: PlaneState, wanted: Heading): Heading {
  const [x, , z] = plane.place;
  const yaw = isBeyondBorder(plane.place) ? Math.atan2(x - GROUND_MIDDLE, z - GROUND_MIDDLE) : wanted.yaw;
  return { yaw, pitch: Math.max(lowestPitch(world, plane), Math.min(highestPitch(plane), wanted.pitch)) };
}

/** The furthest that an aircraft may lean, in radians, so that its lower wing stays clear of what is beneath it. */
export function widestBank(world: VoxelWorld, { place: [x, y, z] }: Pick<PlaneState, "place">): number {
  const top = Math.max(...WINGS.flatMap((east) => WINGS.map((south) => surfaceAt(world, x + east, z + south))));
  return Math.asin(Math.min(1, Math.max(0.1, (y - top - WING_CLEARANCE) / WING_METRES)));
}

/** Whether an aircraft is being turned back. */
export function isBeyondBorder([x, , z]: PlaneState["place"]): boolean {
  return Math.hypot(x - GROUND_MIDDLE, z - GROUND_MIDDLE) > BORDER_METRES;
}

function highestPitch(plane: PlaneState): number {
  const rise = Math.max(0, Math.sin(plane.pitch)) * plane.speed;
  return steepestWith(CEILING_METRES - plane.place[1] - rise * DELAY_SECONDS, plane.speed);
}

/** How steeply an aircraft may point down so that it still gets over everything ahead. */
function lowestPitch(world: VoxelWorld, plane: PlaneState): number {
  const sinking = Math.max(0, -Math.sin(plane.pitch)) * plane.speed;
  // Pulling out of a dive carries it further than the dive itself would.
  const pace = plane.speed * Math.max(0.6, Math.cos(plane.pitch));
  const lowestOver = (top: number, metres: number): number => {
    const room = plane.place[1] - top - CLEARANCE_METRES - sinking * DELAY_SECONDS;
    return room > 0 ? -steepestWith(room, plane.speed) : rescue(-room, metres);
  };
  const near = NEAR_OUTLOOK.map((seconds) => {
    const metres = pace * seconds;
    const aside = Math.min(metres * 0.8, (metres * turnRate(plane.speed) * seconds) / 2);
    return lowestOver(highestAhead(world, plane, metres, WINGS[2] + aside), metres);
  });
  const far = FAR_OUTLOOK.map((seconds) => {
    const turned = { ...plane, yaw: plane.yaw + (plane.turn * seconds) / 2 };
    return lowestOver(highestAhead(world, turned, pace * seconds, WINGS[2]), pace * seconds);
  });
  return Math.max(...near, ...far);
}

/** The highest thing that is so far away, up to `aside` metres to the left and right of the way ahead. */
function highestAhead(world: VoxelWorld, { place, yaw }: PlaneState, metres: number, aside: number): number {
  const [aheadX, aheadZ] = [-Math.sin(yaw), -Math.cos(yaw)];
  const steps = Math.ceil(aside / OUTLOOK_SPACING);
  let highest = 0;
  for (let step = -steps; step <= steps; step += 1) {
    const side = (step / steps) * aside;
    const ahead = Math.sqrt(Math.max(0, metres ** 2 - side ** 2));
    const [x, z] = [place[0] + aheadX * ahead - aheadZ * side, place[2] + aheadZ * ahead + aheadX * side];
    highest = Math.max(highest, surfaceAt(world, x, z));
  }
  return highest;
}

/** How steep a climb or dive may be if there are only so many metres left to level out in. */
function steepestWith(metres: number, speed: number): number {
  const radius = (speed / turnRate(speed)) * CAUTION;
  return Math.acos(Math.max(-1, 1 - Math.max(0, metres) / radius));
}

/** The climb that brings an aircraft `metres` higher by the time that it has flown so far. */
function rescue(metres: number, distance: number): number {
  return Math.min(STEEPEST_RESCUE, Math.atan2(metres * CAUTION + 1, Math.max(1, distance - 6)));
}
