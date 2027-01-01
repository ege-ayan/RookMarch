import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { isFree } from "./collision.ts";
import { type PlayerInput, type PlayerState, sizeOf, UPRIGHT } from "./player.ts";
import { isSprinting } from "./step-player.ts";
import { isSwimming } from "./swimming.ts";

/** How far a head comes out from behind a corner. */
export const LEAN_METRES = 0.55;
/** Metres per second. */
const LEAN_SPEED = 3.6;
/** The room that a head and the shoulder under it need. */
const HEAD = { halfWidth: 0.16, height: 0.5 } as const;
const HEAD_BELOW_EYES = 0.25;

type Lean = PlayerState["lean"];

/** Where someone's head is a tick later. It never goes into a wall. */
export function leanAfter(world: VoxelWorld, before: Lean, state: PlayerState, input: PlayerInput): Lean {
  const isUpright =
    input.lean === 0 ||
    !state.isGrounded ||
    state.isProne ||
    state.climbTicks > 0 ||
    isSwimming(state) ||
    isSprinting(input, state);
  const metres = isUpright ? 0 : Math.sign(input.lean) * LEAN_METRES;
  const wanted: Lean = [Math.cos(input.yaw) * metres, -Math.sin(input.yaw) * metres];
  const missing = Math.hypot(wanted[0] - before[0], wanted[1] - before[1]);
  if (missing === 0) {
    return before;
  }
  const share = Math.min(1, LEAN_SPEED / TICKS_PER_SECOND / missing);
  const next: Lean = [
    Math.fround(before[0] + (wanted[0] - before[0]) * share),
    Math.fround(before[1] + (wanted[1] - before[1]) * share),
  ];
  if (hasRoom(world, state, next)) {
    return next;
  }
  return hasRoom(world, state, before) ? before : UPRIGHT;
}

function hasRoom(world: VoxelWorld, state: PlayerState, [leanX, leanZ]: Lean): boolean {
  const [x, y, z] = state.feet;
  const below = y + sizeOf(state).eyes - HEAD_BELOW_EYES;
  return isFree(world, { feet: [x + leanX, below, z + leanZ], ...HEAD });
}

/** How far someone leans to their own right, in metres, or to their left when that is less than nothing. */
export function leanToRight([x, z]: Lean, yaw: number): number {
  return x * Math.cos(yaw) - z * Math.sin(yaw);
}
