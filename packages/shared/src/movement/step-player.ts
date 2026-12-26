import { TICKS_PER_SECOND } from "../rules.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { type Body, isFree, moved, type Position, sweep } from "./collision.ts";
import { CROUCHED, PLAYER_HALF_WIDTH, type PlayerInput, type PlayerState, STANDING } from "./player.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second. */
const WALK_SPEED = 4.5;
const SPRINT_SPEED = 6.8;
const CROUCH_SPEED = 2.2;
const AIM_SPEED = 2.8;
/** Clears two blocks, but not three. */
const JUMP_SPEED = 6.9;
const FALL_SPEED_LIMIT = 50;
const PARACHUTE_SPEED = 5.5;

/** Metres per second, per second. */
const GRAVITY = 20;
const GROUND_ACCELERATION = 55;
const AIR_ACCELERATION = 14;

/** One block: walked over without a jump. */
const STEP_METRES = 0.5;

type Horizontal = readonly [x: number, z: number];

/**
 * Moves a player by one tick. The same world, state and input always give the same result, rounded to
 * 32 bits so that it stays the same when it is sent.
 */
export function stepPlayer(world: VoxelWorld, state: PlayerState, input: PlayerInput): PlayerState {
  const isCrouched = input.crouch || !hasRoomToStand(world, state);
  const body: Body = {
    feet: state.feet,
    halfWidth: PLAYER_HALF_WIDTH,
    height: (isCrouched ? CROUCHED : STANDING).height,
  };
  const isJumping = input.jump && state.isGrounded;
  const wanted = accelerate(state, wantedVelocity(input, isCrouched));
  const walk = walkAlong(world, body, wanted, state.isGrounded && !isJumping);

  const fallLimit = state.isParachuting ? PARACHUTE_SPEED : FALL_SPEED_LIMIT;
  const rise = isJumping ? JUMP_SPEED : Math.max(state.velocity[1] - GRAVITY * TICK_SECONDS, -fallLimit);
  const climbed = sweep(world, walk.body, 1, rise * TICK_SECONDS);
  const isStopped = climbed !== rise * TICK_SECONDS;
  const landed = moved(walk.body, 1, climbed);

  if (state.isGrounded && !isJumping && !isStopped) {
    const drop = sweep(world, landed, 1, -STEP_METRES);
    if (drop > -STEP_METRES) {
      return stateOf(moved(landed, 1, drop), walk.velocity, 0, { isGrounded: true, isCrouched, isParachuting: false });
    }
  }
  const isGrounded = isStopped && rise <= 0;
  const isParachuting = state.isParachuting && !isGrounded;
  return stateOf(landed, walk.velocity, isStopped ? 0 : rise, { isGrounded, isCrouched, isParachuting });
}

function stateOf(
  body: Body,
  [x, z]: Horizontal,
  rise: number,
  stance: Pick<PlayerState, "isGrounded" | "isCrouched" | "isParachuting">,
): PlayerState {
  return { feet: rounded(body.feet), velocity: rounded([x, rise, z]), ...stance };
}

function rounded([x, y, z]: Position): Position {
  return [Math.fround(x), Math.fround(y), Math.fround(z)];
}

function hasRoomToStand(world: VoxelWorld, { feet, isCrouched }: PlayerState): boolean {
  return !isCrouched || isFree(world, { feet, halfWidth: PLAYER_HALF_WIDTH, height: STANDING.height });
}

function wantedVelocity(input: PlayerInput, isCrouched: boolean): Horizontal {
  const length = Math.hypot(input.forward, input.right);
  if (length === 0) {
    return [0, 0];
  }
  // Diagonal keys give no extra speed.
  const speed = speedOf(input, isCrouched) / Math.max(1, length);
  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  return [(input.right * cos - input.forward * sin) * speed, (-input.right * sin - input.forward * cos) * speed];
}

function speedOf(input: PlayerInput, isCrouched: boolean): number {
  if (isCrouched) {
    return CROUCH_SPEED;
  }
  if (input.aim) {
    return AIM_SPEED;
  }
  return isSprinting(input, { isCrouched }) ? SPRINT_SPEED : WALK_SPEED;
}

/** Whether someone runs as fast as they can. */
export function isSprinting(
  { sprint, forward, aim }: Pick<PlayerInput, "sprint" | "forward" | "aim">,
  { isCrouched }: Pick<PlayerState, "isCrouched">,
): boolean {
  return sprint && forward > 0 && !aim && !isCrouched;
}

/** Brings the velocity closer to the wanted one, as fast as the ground or the air allows. */
function accelerate({ velocity, isGrounded }: PlayerState, [wantedX, wantedZ]: Horizontal): Horizontal {
  const missingX = wantedX - velocity[0];
  const missingZ = wantedZ - velocity[2];
  const missing = Math.hypot(missingX, missingZ);
  const gain = (isGrounded ? GROUND_ACCELERATION : AIR_ACCELERATION) * TICK_SECONDS;
  if (missing <= gain) {
    return [wantedX, wantedZ];
  }
  return [velocity[0] + (missingX / missing) * gain, velocity[2] + (missingZ / missing) * gain];
}

type Walk = { body: Body; velocity: Horizontal };

/** Moves sideways, sliding along walls and, from the ground, up single blocks. */
function walkAlong(world: VoxelWorld, body: Body, velocity: Horizontal, canStep: boolean): Walk {
  const direct = slide(world, body, velocity);
  if (!canStep || direct.velocity === velocity) {
    return direct;
  }
  const raised = moved(body, 1, sweep(world, body, 1, STEP_METRES));
  const over = slide(world, raised, velocity);
  if (progress(body, over.body) <= progress(body, direct.body)) {
    return direct;
  }
  const settled = moved(over.body, 1, sweep(world, over.body, 1, body.feet[1] - over.body.feet[1]));
  return { body: settled, velocity: over.velocity };
}

/** Returns the very velocity it was given when nothing was in the way. */
function slide(world: VoxelWorld, body: Body, velocity: Horizontal): Walk {
  const x = velocity[0] * TICK_SECONDS;
  const z = velocity[1] * TICK_SECONDS;
  const freeX = sweep(world, body, 0, x);
  const alongX = moved(body, 0, freeX);
  const freeZ = sweep(world, alongX, 2, z);
  const isClear = freeX === x && freeZ === z;
  return {
    body: moved(alongX, 2, freeZ),
    velocity: isClear ? velocity : [freeX === x ? velocity[0] : 0, freeZ === z ? velocity[1] : 0],
  };
}

function progress(from: Body, to: Body): number {
  return Math.hypot(to.feet[0] - from.feet[0], to.feet[2] - from.feet[2]);
}
