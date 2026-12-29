import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import type { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { Team } from "@rookmarch/shared/team";
import type { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import type { PlaneType } from "@rookmarch/shared/vehicles/plane-kinds";
import type { TankType } from "@rookmarch/shared/vehicles/tank-kinds";

export const ExhibitType = {
  soldier: "soldier",
  weapon: "weapon",
  equipment: "equipment",
  tank: "tank",
  plane: "plane",
  gun: "gun",
  zombie: "zombie",
} as const;
export type ExhibitType = (typeof ExhibitType)[keyof typeof ExhibitType];

/** Something of the game that can be looked at from all sides. */
export type Exhibit =
  | { type: typeof ExhibitType.soldier; team: Team; weapon: HandWeapon }
  | { type: typeof ExhibitType.weapon; weapon: HandWeapon }
  | { type: typeof ExhibitType.equipment; weapon: ThrownWeapon; make: Team }
  | ({ type: typeof ExhibitType.tank } & TankType)
  | ({ type: typeof ExhibitType.plane } & PlaneType)
  | { type: typeof ExhibitType.gun; kind: GunKind; make: Team }
  | { type: typeof ExhibitType.zombie; kind: ZombieKind };
