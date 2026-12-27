import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { gearOf, Kit, type Outfit } from "@rookmarch/shared/combat/kits";
import type { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { Team } from "@rookmarch/shared/team";
import type { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import type { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

export const ExhibitType = {
  soldier: "soldier",
  weapon: "weapon",
  tank: "tank",
  plane: "plane",
  gun: "gun",
  zombie: "zombie",
} as const;
export type ExhibitType = (typeof ExhibitType)[keyof typeof ExhibitType];

/** Something of the game that can be looked at from all sides. */
export type Exhibit =
  | { type: typeof ExhibitType.soldier; outfit: Outfit }
  | { type: typeof ExhibitType.weapon; weapon: HandWeapon }
  | { type: typeof ExhibitType.tank; kind: TankKind; make: Team }
  | { type: typeof ExhibitType.plane; kind: PlaneKind; make: Team }
  | { type: typeof ExhibitType.gun; kind: GunKind; make: Team }
  | { type: typeof ExhibitType.zombie; kind: ZombieKind };

/** What somebody chooses a kit for. */
export function mainWeapon(outfit: Outfit): HandWeapon {
  const { first, second } = gearOf(outfit);
  return outfit.kit === Kit.antiTank && second !== null ? second : first;
}
