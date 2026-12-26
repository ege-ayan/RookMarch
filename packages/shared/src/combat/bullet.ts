import { directionOf } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerCommand, PlayerInput, PlayerState } from "../movement/player.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { ARSENAL, type Weapon } from "./arsenal.ts";
import { eyesOf, heldWeapon, type Soldier } from "./soldier.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second, per second. */
export const GRAVITY = 9.81;

/** How much further a shot may stray, in radians. */
const Unrest = { running: 0.02, airborne: 0.05 } as const;

/** Anything that was fired: bullets, but rockets and shells too. */
export type Bullet = {
  weapon: Weapon;
  position: Position;
  /** Metres per second. */
  velocity: Position;
};

/** The bullet of a soldier who fires with this command. Client and server get the very same one. */
export function firedBullet(shooterId: number, { body, arms }: Soldier, command: PlayerCommand): Bullet {
  const weapon = heldWeapon(arms);
  const { aimed, hip } = ARSENAL[weapon].spread;
  const spread = unrestOf(body) + (command.input.aim ? aimed : hip);
  return strayBullet(weapon, eyesOf(body), command, { shooterId, spread });
}

/** A bullet that strays by up to `spread` radians from where the command looks. */
export function strayBullet(
  weapon: Weapon,
  from: Position,
  { sequence, input }: { sequence: number; input: Pick<PlayerInput, "yaw" | "pitch"> },
  { shooterId, spread }: { shooterId: number; spread: number },
): Bullet {
  const [turn, distance] = twoShares(shooterId * 0x1_00_00_01 + sequence);
  // The root spreads shots evenly over the circle instead of crowding its middle.
  const stray = Math.sqrt(distance) * spread;
  const yaw = input.yaw + Math.cos(turn * Math.PI * 2) * stray;
  const pitch = input.pitch + Math.sin(turn * Math.PI * 2) * stray;
  return bulletTowards(weapon, from, yaw, pitch);
}

export function bulletTowards(weapon: Weapon, from: Position, yaw: number, pitch: number): Bullet {
  return bulletAlong(weapon, from, directionOf(yaw, pitch));
}

/** `direction` is one metre long. `speed` is in metres per second, for what does not leave a muzzle. */
export function bulletAlong(
  weapon: Weapon,
  from: Position,
  [x, y, z]: Position,
  speed: number = ARSENAL[weapon].muzzleSpeed,
): Bullet {
  return { weapon, position: from, velocity: [x * speed, y * speed, z * speed] };
}

/** Where a bullet is a tick later if nothing stops it. */
export function flown({ weapon, position: [x, y, z], velocity }: Bullet): Bullet {
  const fall = GRAVITY * TICK_SECONDS;
  return {
    weapon,
    position: [
      x + velocity[0] * TICK_SECONDS,
      y + (velocity[1] - fall / 2) * TICK_SECONDS,
      z + velocity[2] * TICK_SECONDS,
    ],
    velocity: [velocity[0], velocity[1] - fall, velocity[2]],
  };
}

function unrestOf({ velocity, isGrounded }: PlayerState): number {
  return isGrounded ? (Math.hypot(velocity[0], velocity[2]) / 6.8) * Unrest.running : Unrest.airborne;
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
