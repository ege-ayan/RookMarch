import type { Position } from "../movement/collision.ts";
import { CROUCHED, type PlayerInput, type PlayerState, STANDING, standingAt } from "../movement/player.ts";
import { stepPlayer } from "../movement/step-player.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { LOADED_RIFLE, type RifleState, stepRifle } from "./rifle.ts";

export const FULL_HEALTH = 100;

/** Everything about a soldier that their player predicts. */
export type Soldier = { body: PlayerState; rifle: RifleState; isAlive: boolean };

export function freshSoldier(feet: Position): Soldier {
  return { body: standingAt(feet), rifle: LOADED_RIFLE, isAlive: true };
}

/** Plays one tick of a soldier. The same world, soldier and input always give the same result. */
export function stepSoldier(
  world: VoxelWorld,
  { body, rifle, isAlive }: Soldier,
  input: PlayerInput,
): { soldier: Soldier; hasFired: boolean } {
  if (!isAlive) {
    return { soldier: { body: stepPlayer(world, body, idle(input, body)), rifle, isAlive }, hasFired: false };
  }
  const { state, hasFired } = stepRifle(rifle, input);
  return { soldier: { body: stepPlayer(world, body, input), rifle: state, isAlive }, hasFired };
}

/** Looks the same way and keeps the stance, but does nothing. */
export function idle(
  { yaw, pitch }: Pick<PlayerInput, "yaw" | "pitch">,
  { isCrouched }: Pick<PlayerState, "isCrouched">,
): PlayerInput {
  return {
    yaw,
    pitch,
    crouch: isCrouched,
    forward: 0,
    right: 0,
    jump: false,
    sprint: false,
    fire: false,
    aim: false,
    reload: false,
  };
}

export function eyesOf({ feet: [x, y, z], isCrouched }: Pick<PlayerState, "feet" | "isCrouched">): Position {
  return [x, y + (isCrouched ? CROUCHED : STANDING).eyes, z];
}
