import type { Position } from "./collision.ts";

/** Everything about a player's movement that carries over from one tick to the next. */
export type PlayerState = {
  feet: Position;
  /** Metres per second. */
  velocity: Position;
  isGrounded: boolean;
  isCrouched: boolean;
  /** Sinks slowly under an open parachute, until they touch the ground. */
  isParachuting: boolean;
  /** Falls out of an aircraft with a parachute that is still closed. */
  hasParachute: boolean;
};

/** What is chosen with the number keys: a weapon on foot, a seat in a tank. */
export const Slot = { none: 0, first: 1, second: 2 } as const;
export type Slot = (typeof Slot)[keyof typeof Slot];

/** What a player asks for in one tick. */
export type PlayerInput = {
  /** 1 is forward, -1 is back. */
  forward: number;
  /** 1 is right, -1 is left. */
  right: number;
  /** Radians, turning left from facing -z. */
  yaw: number;
  /** Radians up from level. */
  pitch: number;
  jump: boolean;
  sprint: boolean;
  crouch: boolean;
  /** Whether the trigger is held. */
  fire: boolean;
  /** Through the sights: steadier and slower. */
  aim: boolean;
  reload: boolean;
  /** Pulls out a grenade, and throws it once this is false again. */
  grenade: boolean;
  /** Strikes with whatever is in the hands. */
  melee: boolean;
  /** Gets into a vehicle or out of it. */
  use: boolean;
  /** Puts up a wall of sandbags. */
  build: boolean;
  slot: Slot;
};

/** One tick's input. A player's commands are numbered from 1 without gaps. */
export type PlayerCommand = { sequence: number; input: PlayerInput };

export const PLAYER_HALF_WIDTH = 0.3;
export const STANDING = { height: 1.8, eyes: 1.62 } as const;
export const CROUCHED = { height: 1.2, eyes: 1.05 } as const;

export function standingAt(feet: Position): PlayerState {
  const upright = { isGrounded: false, isCrouched: false, isParachuting: false, hasParachute: false };
  return { feet, velocity: [0, 0, 0], ...upright };
}
