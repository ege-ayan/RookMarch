import { Weapon } from "../combat/arsenal.ts";
import { entryInto } from "../combat/boxes.ts";
import { shortestTurn, wrapped } from "../movement/angles.ts";
import type { Position } from "../movement/collision.ts";
import type { PlayerInput } from "../movement/player.ts";

/** Guns that stand where they are. Whoever steps up to one can fire it, whichever side set it up. */
export const GunKind = { flak: 0, machineGun: 1, heavy: 2 } as const;
export type GunKind = (typeof GunKind)[keyof typeof GunKind];
export const GUN_KINDS: readonly GunKind[] = Object.values(GunKind);

export type FixedGunWeapon = typeof Weapon.flak | typeof Weapon.machineGun | typeof Weapon.heavyCannon;

type GunTraits = {
  weapon: FixedGunWeapon;
  health: number;
  /** Metres above the ground that it turns and tilts about. */
  mount: number;
  /** Half as wide as the part of it that stops a rocket, in metres. */
  girth: number;
  /** How far behind that its gunner stands. */
  behind: number;
  /** How high above the ground their eyes are while it is level, and once they stand up to look down along it. */
  eyes: { level: number; down: number };
  /** How far it turns to each side, in radians. Null for all the way around. */
  arc: number | null;
  /** How far it tilts, in radians. */
  reach: { down: number; up: number };
};

export const GUN_TRAITS: Readonly<Record<GunKind, GunTraits>> = {
  [GunKind.flak]: {
    weapon: Weapon.flak,
    health: 260,
    mount: 1.35,
    girth: 0.6,
    behind: 0.95,
    eyes: { level: 1.62, down: 2.25 },
    arc: null,
    reach: { down: -0.3, up: 1.5 },
  },
  /** Rules a street, but cannot be raised at aircraft. */
  [GunKind.machineGun]: {
    weapon: Weapon.machineGun,
    health: 130,
    mount: 1.2,
    girth: 0.35,
    behind: 0.75,
    eyes: { level: 1.62, down: 2.25 },
    arc: 0.95,
    reach: { down: -0.4, up: 0.16 },
  },
  /** Breaks any tank from afar, but whoever fires it stands in the open. */
  [GunKind.heavy]: {
    weapon: Weapon.heavyCannon,
    health: 340,
    mount: 1.5,
    girth: 0.9,
    behind: 1.7,
    eyes: { level: 2.1, down: 2.6 },
    arc: null,
    reach: { down: -0.15, up: 0.6 },
  },
};

/** How much higher than its mount a gun is, in metres. */
const ABOVE_MOUNT = 0.2;

/** How much of the way from one place to another something flies until it hits a gun, or null if it does not. */
export function firstIron(
  { kind, place: [x, y, z] }: { kind: GunKind; place: Position },
  from: Position,
  to: Position,
): number | null {
  const { girth, mount } = GUN_TRAITS[kind];
  const box = { from: [x - girth, y, z - girth], to: [x + girth, y + mount + ABOVE_MOUNT, z + girth] } as const;
  return entryInto(box, from, to)?.share ?? null;
}

type Look = Pick<PlayerInput, "yaw" | "pitch">;

/** Where a gun points whose gunner looks there. `yaw` is the way that it was set up to face. */
export function gunLook({ kind, yaw: front }: { kind: GunKind; yaw: number }, look: Look): Look {
  const { arc, reach } = GUN_TRAITS[kind];
  const aside = shortestTurn(front, look.yaw);
  return {
    yaw: arc === null ? look.yaw : wrapped(front + Math.min(arc, Math.max(-arc, aside))),
    pitch: Math.min(reach.up, Math.max(reach.down, look.pitch)),
  };
}

/** How high above the ground a gunner sees from. The further down the gun points, the more they stand up behind it. */
export function gunnerHeight(kind: GunKind, pitch: number): number {
  const { eyes, reach } = GUN_TRAITS[kind];
  return eyes.level + (eyes.down - eyes.level) * Math.min(1, Math.max(0, pitch / reach.down));
}

/** Where a gunner sees and fires from. */
export function gunnerEyes(kind: GunKind, place: Position, { yaw, pitch }: Look): Position {
  const [x, y, z] = gunCrewFeet(kind, place, yaw);
  return [x, y + gunnerHeight(kind, pitch), z];
}

/** Where the gunner stands, who walks around the gun as they turn it. */
export function gunCrewFeet(kind: GunKind, [x, y, z]: Position, yaw: number): Position {
  const { behind } = GUN_TRAITS[kind];
  return [x + Math.sin(yaw) * behind, y, z + Math.cos(yaw) * behind];
}
