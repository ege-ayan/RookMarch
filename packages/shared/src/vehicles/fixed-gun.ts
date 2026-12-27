import { Weapon } from "../combat/arsenal.ts";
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
  /** Metres above the ground that it turns and tilts about. */
  mount: number;
  /** How far behind that its gunner stands. */
  behind: number;
  /** How far it turns to each side, in radians. Null for all the way around. */
  arc: number | null;
  /** How far it tilts, in radians. */
  reach: { down: number; up: number };
};

export const GUN_TRAITS: Readonly<Record<GunKind, GunTraits>> = {
  [GunKind.flak]: { weapon: Weapon.flak, mount: 1.35, behind: 0.95, arc: null, reach: { down: -0.3, up: 1.5 } },
  /** Rules a street, but cannot be raised at aircraft. */
  [GunKind.machineGun]: {
    weapon: Weapon.machineGun,
    mount: 1.2,
    behind: 0.75,
    arc: 0.95,
    reach: { down: -0.4, up: 0.16 },
  },
  /** Breaks any tank from afar, but whoever fires it stands in the open. */
  [GunKind.heavy]: { weapon: Weapon.heavyCannon, mount: 1.5, behind: 1.7, arc: null, reach: { down: -0.15, up: 0.6 } },
};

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

/** Where the gunner stands, who walks around the gun as they turn it. */
export function gunCrewFeet(kind: GunKind, [x, y, z]: Position, yaw: number): Position {
  const { behind } = GUN_TRAITS[kind];
  return [x + Math.sin(yaw) * behind, y, z + Math.cos(yaw) * behind];
}
