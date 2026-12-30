import { TICKS_PER_SECOND } from "../rules.ts";
import { BLOCK_METRES } from "../world/dimensions.ts";
import { Material } from "../world/material.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import type { Position } from "./collision.ts";
import type { PlayerInput, PlayerState } from "./player.ts";

/** How deep someone is in the water, and how long they can still stay under it. */
export type Afloat = Pick<PlayerState, "sink" | "airTicks">;

/** How long someone holds their breath. */
export const MOST_AIR_TICKS = TICKS_PER_SECOND * 10;
/** So many ticks' worth of breath come back in one. */
const BREATH = 4;
/** Nobody goes down again before they have taken a proper breath. */
const LEAST_AIR_TICKS = TICKS_PER_SECOND * 2;

/** How far the soles are below the surface, in metres: with the head out of the water, bent under a low bridge, and under water. */
const SINK = { upright: 1.38, bent: 0.81, diving: 1.75 } as const;
/** Metres per second. */
const SINKING = { down: 5, up: 3.2 } as const;
/** Whoever is in deeper than this has no ground under their feet, and whoever is deeper than that is under water. */
const FROM = { swimming: 0.4, diving: 1.4 } as const;

/** Metres per second. */
const SWIM_SPEED = { usual: 2.3, fast: 3.3, diving: 1.8 } as const;

/** The bank of a river is shallow for so many metres. */
const SHALLOWS_METRES = 1;
const AROUND = [
  [SHALLOWS_METRES, 0],
  [-SHALLOWS_METRES, 0],
  [0, SHALLOWS_METRES],
  [0, -SHALLOWS_METRES],
] as const;

export function isSwimming({ sink }: Pick<PlayerState, "sink">): boolean {
  return sink > FROM.swimming;
}

/** Whether their head is under water. */
export function isDiving({ sink }: Pick<PlayerState, "sink">): boolean {
  return sink > FROM.diving;
}

/** Whether a swimmer has the breath to go under, or to stay there. */
export function canDive(state: Afloat): boolean {
  return state.airTicks > (isDiving(state) ? 0 : LEAST_AIR_TICKS);
}

/** Metres per second. */
export function swimSpeed({ sprint, forward }: Pick<PlayerInput, "sprint" | "forward">, isUnder: boolean): number {
  if (isUnder) {
    return SWIM_SPEED.diving;
  }
  return sprint && forward > 0 ? SWIM_SPEED.fast : SWIM_SPEED.usual;
}

/**
 * How deep someone is a tick later. Water is solid for whoever steps on it: their feet stay on the surface, and
 * only their body goes under. That way they never have to be freed from a river bed.
 */
export function afloatAfter(
  world: VoxelWorld,
  before: Afloat,
  { feet, isGrounded, isCrouched }: Pick<PlayerState, "feet" | "isGrounded" | "isCrouched">,
): Afloat {
  const wanted = isGrounded && isDeepAt(world, feet) ? depthOf(before, isCrouched) : 0;
  const missing = wanted - before.sink;
  const most = (missing > 0 ? SINKING.down : SINKING.up) / TICKS_PER_SECOND;
  const sink = Math.abs(missing) <= most ? wanted : before.sink + Math.sign(missing) * most;
  const airTicks = isDiving({ sink })
    ? Math.max(0, before.airTicks - 1)
    : Math.min(MOST_AIR_TICKS, before.airTicks + BREATH);
  return { sink: Math.fround(sink), airTicks };
}

function depthOf(before: Afloat, isCrouched: boolean): number {
  if (!isCrouched) {
    return SINK.upright;
  }
  return isSwimming(before) && canDive(before) ? SINK.diving : SINK.bent;
}

/** Whether nobody could stand in the water there. Banks are shallow, but not the foot of a quay. */
export function isDeepAt(world: VoxelWorld, [x, y, z]: Position): boolean {
  const surface = Math.round(y / BLOCK_METRES) - 1;
  const isWater = (atX: number, atZ: number): boolean =>
    world.materialAt(Math.floor(atX / BLOCK_METRES), surface, Math.floor(atZ / BLOCK_METRES)) === Material.water;
  const isWall = (atX: number, atZ: number): boolean =>
    [1, 2].every((above) =>
      world.isSolidAt(Math.floor(atX / BLOCK_METRES), surface + above, Math.floor(atZ / BLOCK_METRES)),
    );
  return isWater(x, z) && AROUND.every(([east, south]) => isWater(x + east, z + south) || isWall(x + east, z + south));
}

/** Where the soles of someone in the water are, whose body rests on its surface. */
export function sunkFeet({ feet: [x, y, z], sink }: Pick<PlayerState, "feet" | "sink">): Position {
  return sink === 0 ? [x, y, z] : [x, y - sink, z];
}

/** What others know of somebody in the water. */
type Bather = { feet: Position } & Record<"isSwimming" | "isCrouched", boolean>;

/** Whether somebody whom others see is under water. */
export function isWellUnder({ isSwimming: isAfloat, isCrouched }: Bather): boolean {
  return isAfloat && isCrouched;
}

/** Where the water ends above somebody whom others see. */
export function surfaceOver(bather: Bather): Position {
  const {
    feet: [x, y, z],
    isSwimming: isAfloat,
  } = bather;
  const swimmer = isWellUnder(bather) ? SINK.diving : SINK.upright;
  return [x, y + (isAfloat ? swimmer : 0), z];
}
