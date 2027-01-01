import { directionOf } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerCommand, PlayerInput } from "../movement/player.ts";
import { TICKS_PER_SECOND } from "../rules.ts";
import { ARSENAL, type Weapon } from "./arsenal.ts";
import { eyesOf, heldWeapon, MOST_UNREST, type Soldier } from "./soldier.ts";

const TICK_SECONDS = 1 / TICKS_PER_SECOND;

/** Metres per second, per second. */
export const GRAVITY = 9.81;

/** How much further a shot may stray from the most unsteady hands, in radians. */
const UNREST_RADIANS = 0.065;

/** What is left of the spread of a weapon that needs rest, for someone who aims it standing. */
const AIMED_STANDING_SHARE = 0.3;

/** What sandbags nearby leave of any spread. */
const BRACED_SHARE = 0.5;

/** Sets the pellets of a shot apart from those of the next ones. */
const PELLET_SEED = 7919;

/** Anything that was fired: bullets, but rockets and shells too. */
export type Bullet = {
  weapon: Weapon;
  position: Position;
  /** Metres per second. */
  velocity: Position;
};

/** The bullets of a soldier who fires `weapon` with this command. Client and server get the very same ones. */
export function firedBullets(
  weapon: Weapon,
  shooterId: number,
  soldier: Soldier,
  { sequence, input }: PlayerCommand,
): Bullet[] {
  const spread = ARSENAL[weapon].isBlade ? 0 : spreadOf(soldier, input);
  return Array.from({ length: ARSENAL[weapon].pellets }, (_, pellet) =>
    strayBullet(
      weapon,
      eyesOf(soldier.body),
      { sequence: sequence + pellet * PELLET_SEED, input },
      { shooterId, spread },
    ),
  );
}

/** How far a shot of the weapon in a soldier's hands may stray now, in radians. */
export function spreadOf({ body, arms }: Soldier, input: Pick<PlayerInput, "aim">): number {
  const weapon = heldWeapon(arms);
  const { isBlade, spread } = ARSENAL[weapon];
  const unsteady = input.aim ? spread.hip * AIMED_STANDING_SHARE : spread.hip;
  const steady = isSteady(weapon, { body, arms }, input) ? spread.aimed : unsteady;
  const share = arms.isBraced || body.isProne ? BRACED_SHARE : 1;
  return isBlade ? 0 : (steady + (arms.unrest / MOST_UNREST) * UNREST_RADIANS) * share;
}

/** Whether a weapon shoots as well as it can. */
export function isSteady(
  weapon: Weapon,
  { body, arms }: Pick<Soldier, "body" | "arms">,
  { aim }: Pick<PlayerInput, "aim">,
): boolean {
  return aim && (body.isCrouched || arms.isBraced || !ARSENAL[weapon].needsRest);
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
