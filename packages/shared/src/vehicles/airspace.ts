import type { PlayerInput } from "../movement/player.ts";
import { WORLD_METRES } from "../world/dimensions.ts";
import type { PlaneState } from "./plane.ts";
import { powerShare, pullOf } from "./plane-faults.ts";
import { turnRate } from "./turn-rate.ts";

export type Heading = Pick<PlayerInput, "yaw" | "pitch">;

/** Aircraft are kept below this height, in metres. */
export const CEILING_METRES = 140;
/**
 * So far beyond the edge of the world of blocks they are turned back. Places are only sent up to 256 m from the edge,
 * which leaves them 150 m to turn around in.
 */
export const BORDER_METRES = 100;
/** So much further out they turn twice as tightly, or the fastest would not get round in time. */
const TIGHTER_METRES = 60;

/** An aircraft is slow to begin a turn. What it loses to that counts as this many seconds. */
const DELAY_SECONDS = 0.4;
/** Levelling out takes this much more room than in theory. */
const CAUTION = 1.4;
/** Without power the nose points down at least so far, in radians, or the aircraft would stall. */
const GLIDE = -0.2;
/** The same with a broken wing, which no longer carries its half. */
const SAG = -0.13;

/**
 * The heading closest to the wanted one that keeps an aircraft in the battle and below the clouds.
 * Nothing keeps it from the ground: whoever dives has to pull out.
 */
export function allowedHeading(plane: PlaneState, wanted: Heading): Heading {
  const [x, , z] = plane.place;
  const yaw = isBeyondBorder(plane.place) ? Math.atan2(x - WORLD_METRES.x / 2, z - WORLD_METRES.z / 2) : wanted.yaw;
  return { yaw, pitch: Math.min(highestPitch(plane), steepestClimb(plane), wanted.pitch) };
}

/** Whether an aircraft is being turned back. */
export function isBeyondBorder(place: PlaneState["place"]): boolean {
  return metresBeyond(place) > 0;
}

/** How many times as tightly as elsewhere an aircraft turns at a place. */
export function tightness(place: PlaneState["place"]): number {
  return 1 + Math.max(0, metresBeyond(place)) / TIGHTER_METRES;
}

function metresBeyond([x, , z]: PlaneState["place"]): number {
  return Math.max(-x, x - WORLD_METRES.x, -z, z - WORLD_METRES.z) - BORDER_METRES;
}

/** How far a damaged aircraft can still lift its nose. With full power nothing holds it back. */
function steepestClimb(plane: PlaneState): number {
  const pulled = GLIDE + (Math.PI / 2 - GLIDE) * powerShare(plane);
  return pullOf(plane) === 0 ? pulled : Math.min(SAG, pulled);
}

/** How steep a climb may be if there are only so many metres left to level out in. */
function highestPitch({ place, pitch, speed }: PlaneState): number {
  const rise = Math.max(0, Math.sin(pitch)) * speed;
  const metres = CEILING_METRES - place[1] - rise * DELAY_SECONDS;
  const radius = (speed / turnRate(speed)) * CAUTION;
  return Math.acos(Math.max(-1, 1 - Math.max(0, metres) / radius));
}
