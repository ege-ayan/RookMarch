import type { Position } from "./collision.ts";
import { MOST_AIR_TICKS } from "./swimming.ts";

/** Everything about a player's movement that carries over from one tick to the next. */
export type PlayerState = {
  feet: Position;
  /** Metres per second. */
  velocity: Position;
  isGrounded: boolean;
  /** Keeps low, on their knees or flat on the ground. */
  isCrouched: boolean;
  /** Lies flat on the ground. Whoever does is crouched too. */
  isProne: boolean;
  /** Sinks slowly under an open parachute, until they touch the ground. */
  isParachuting: boolean;
  /** Falls out of an aircraft with a parachute that is still closed. */
  hasParachute: boolean;
  /** How far their head is out to the side of their feet, in metres along x and z. */
  lean: readonly [x: number, z: number];
  /** Ticks until they are up on what they climb, or over it. 0 while they do not. */
  climbTicks: number;
  /** How far their soles are under the surface of the water, in metres. 0 on dry land. */
  sink: number;
  /** Ticks for which they can still hold their breath. */
  airTicks: number;
};

/** What is chosen with the number keys: a weapon on foot, a seat in a vehicle. */
export const Slot = { none: 0, first: 1, second: 2, blade: 3 } as const;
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
  /** Wants to lie, for as long as this is true. */
  prone: boolean;
  /** Whether the trigger is held. */
  fire: boolean;
  /** Through the sights: steadier and slower. */
  aim: boolean;
  reload: boolean;
  /** Gets their utility ready, and throws it or sets it down once this is false again. */
  utility: boolean;
  /** Strikes with the blade, whatever is in the hands. */
  melee: boolean;
  /** Gets into a vehicle or out of it. */
  use: boolean;
  /** Out from behind a corner: 1 is right, -1 is left. */
  lean: number;
  slot: Slot;
  /** Keeps the torch in their hand lit, or the lamps of what they drive. Everybody sees that. */
  light: boolean;
};

/** One tick's input. A player's commands are numbered from 1 without gaps. */
export type PlayerCommand = { sequence: number; input: PlayerInput };

export const PLAYER_HALF_WIDTH = 0.3;
export const STANDING = { height: 1.8, eyes: 1.62 } as const;
export const CROUCHED = { height: 1.2, eyes: 1.05 } as const;
/** Propped up on the elbows, which is just enough to see over a single block. */
export const PRONE = { height: 0.7, eyes: 0.55 } as const;

/** How somebody holds themselves. Nobody lies unless it is said. */
export type Posture = Pick<PlayerState, "isCrouched"> & Partial<Pick<PlayerState, "isProne">>;

/** How tall somebody is now, and where their eyes are, in metres from their feet. */
export function sizeOf({ isCrouched, isProne = false }: Posture): { height: number; eyes: number } {
  if (isProne) {
    return PRONE;
  }
  return isCrouched ? CROUCHED : STANDING;
}

/** The head right above the feet. */
export const UPRIGHT: PlayerState["lean"] = [0, 0];

export function standingAt(feet: Position): PlayerState {
  const upright = { isGrounded: false, isCrouched: false, isProne: false, isParachuting: false, hasParachute: false };
  return { feet, velocity: [0, 0, 0], ...upright, lean: UPRIGHT, climbTicks: 0, sink: 0, airTicks: MOST_AIR_TICKS };
}
