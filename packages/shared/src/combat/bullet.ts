import type { Position } from "../movement/collision.ts";
import type { PlayerCommand, PlayerInput, PlayerState } from "../movement/player.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { RIFLE } from "./rifle.ts";
import { eyesOf } from "./soldier.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second, per second. */
const GRAVITY = 9.81;

/** Far beyond the map. */
export const BULLET_LIFETIME_TICKS = TICKS_PER_SECOND;

/** How far a shot may stray, in radians. */
const Spread = { aimed: 0.0005, hip: 0.022, running: 0.02, airborne: 0.05 } as const;

export type Bullet = {
  position: Position;
  /** Metres per second. */
  velocity: Position;
};

/** The bullet of a soldier who fires with this command. Client and server get the very same one. */
export function firedBullet(shooterId: number, body: PlayerState, { sequence, input }: PlayerCommand): Bullet {
  const [turn, distance] = twoShares(shooterId * 0x1_00_00_01 + sequence);
  // The root spreads shots evenly over the circle instead of crowding its middle.
  const stray = Math.sqrt(distance) * spreadOf(body, input);
  const yaw = input.yaw + Math.cos(turn * Math.PI * 2) * stray;
  const pitch = input.pitch + Math.sin(turn * Math.PI * 2) * stray;
  return bulletTowards(eyesOf(body), yaw, pitch);
}

export function bulletTowards(from: Position, yaw: number, pitch: number): Bullet {
  const [x, y, z] = directionOf(yaw, pitch);
  const speed = RIFLE.muzzleSpeed;
  return { position: from, velocity: [x * speed, y * speed, z * speed] };
}

/** Which way a bullet flies, as someone would look to follow it. */
export function headingOf({ velocity: [x, y, z] }: Bullet): { yaw: number; pitch: number } {
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}

/** One metre the way that someone looks. */
export function directionOf(yaw: number, pitch: number): Position {
  return [-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];
}

/** Where a bullet is a tick later if nothing stops it. */
export function flown({ position: [x, y, z], velocity }: Bullet): Bullet {
  const fall = GRAVITY * TICK_SECONDS;
  return {
    position: [
      x + velocity[0] * TICK_SECONDS,
      y + (velocity[1] - fall / 2) * TICK_SECONDS,
      z + velocity[2] * TICK_SECONDS,
    ],
    velocity: [velocity[0], velocity[1] - fall, velocity[2]],
  };
}

function spreadOf({ velocity, isGrounded }: PlayerState, { aim }: PlayerInput): number {
  if (!isGrounded) {
    return Spread.airborne;
  }
  const haste = Math.hypot(velocity[0], velocity[2]) / 6.8;
  return (aim ? Spread.aimed : Spread.hip) + haste * Spread.running;
}

/** Two numbers from 0 to 1 that look random but always follow from the seed. */
function twoShares(seed: number): [number, number] {
  const first = scrambled(seed);
  return [first / 0x1_00_00_00_00, scrambled(first) / 0x1_00_00_00_00];
}

function scrambled(seed: number): number {
  let bits = (seed + 0x9e_37_79_b9) | 0;
  bits = Math.imul(bits ^ (bits >>> 16), 0x21_f0_aa_ad);
  bits = Math.imul(bits ^ (bits >>> 15), 0x73_5a_2d_97);
  return (bits ^ (bits >>> 15)) >>> 0;
}
