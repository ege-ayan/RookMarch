import { GROUND_MIDDLE } from "../maps/landscape.ts";
import type { PlayerInput } from "../movement/player.ts";
import type { PlaneState } from "./plane.ts";
import { turnRate } from "./turn-rate.ts";

export type Heading = Pick<PlayerInput, "yaw" | "pitch">;

/** Aircraft are kept below this height, in metres. */
export const CEILING_METRES = 130;
/** Beyond this distance from the middle of the map they are turned back. */
export const BORDER_METRES = 290;

/** An aircraft is slow to begin a turn. What it loses to that counts as this many seconds. */
const DELAY_SECONDS = 0.4;
/** Levelling out takes this much more room than in theory. */
const CAUTION = 1.4;
/** Without fuel the nose points down at least so far, in radians, or the aircraft would stall. */
const GLIDE = -0.2;

/**
 * The heading closest to the wanted one that keeps an aircraft in the battle and below the clouds.
 * Nothing keeps it from the ground: whoever dives has to pull out.
 */
export function allowedHeading(plane: PlaneState, wanted: Heading): Heading {
  const [x, , z] = plane.place;
  const yaw = isBeyondBorder(plane.place) ? Math.atan2(x - GROUND_MIDDLE, z - GROUND_MIDDLE) : wanted.yaw;
  const highest = plane.fuel === 0 ? GLIDE : highestPitch(plane);
  return { yaw, pitch: Math.min(highest, wanted.pitch) };
}

/** Whether an aircraft is being turned back. */
export function isBeyondBorder([x, , z]: PlaneState["place"]): boolean {
  return Math.hypot(x - GROUND_MIDDLE, z - GROUND_MIDDLE) > BORDER_METRES;
}

/** How steep a climb may be if there are only so many metres left to level out in. */
function highestPitch({ place, pitch, speed }: PlaneState): number {
  const rise = Math.max(0, Math.sin(pitch)) * speed;
  const metres = CEILING_METRES - place[1] - rise * DELAY_SECONDS;
  const radius = (speed / turnRate(speed)) * CAUTION;
  return Math.acos(Math.max(-1, 1 - Math.max(0, metres) / radius));
}
