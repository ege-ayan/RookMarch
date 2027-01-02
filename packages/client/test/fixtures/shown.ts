import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { Trade } from "@rookmarch/shared/combat/loadouts";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { GunPose, PlanePose, PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { launchedPlane } from "@rookmarch/shared/vehicles/plane";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

/** Somebody who stands there with a rifle. */
export function standing(id: number, feet: Position, change: Partial<PlayerPose> = {}): PlayerPose {
  return {
    ...{ id, feet, yaw: 0, pitch: 0, lean: 0, weapon: Weapon.garand },
    ...{ isAlive: true, isCrouched: false, isProne: false, isAiming: false, isReloading: false, isParachuting: false },
    ...{ isMarked: false, isDown: false, isClimbing: false, isLit: false, isSwimming: false },
    ...change,
  };
}

/** An American tank that nobody sits in. */
export function shownTank(id: number, place: Position, change: Partial<TankPose> = {}): TankPose {
  return {
    ...parkedTank(place, 0, { kind: change.kind ?? TankKind.medium, make: change.make ?? Team.allies }),
    ...{ id, team: Team.allies, health: 900, driverId: null, gunnerId: null, isFused: false },
    ...change,
  };
}

/** An American fighter that nobody flies. */
export function shownPlane(id: number, place: Position, change: Partial<PlanePose> = {}): PlanePose {
  const plane = launchedPlane(place, 0, { kind: PlaneKind.fighter, make: Team.allies });
  return { ...plane, place, id, team: Team.allies, health: 300, pilotId: null, ...change };
}

export function shownGun(id: number, place: Position, change: Partial<GunPose> = {}): GunPose {
  return {
    ...{ id, kind: GunKind.machineGun, make: Team.axis, place, yaw: 0, gunnerId: null, health: 100 },
    ...change,
  };
}

export function person(id: number, name: string, change: Partial<RosterEntry> = {}): RosterEntry {
  return { id, name, team: Team.allies, trade: Trade.rifleman, isBot: false, ...change };
}

export function rosterOf(...entries: readonly RosterEntry[]): ReadonlyMap<number, RosterEntry> {
  return new Map(entries.map((entry) => [entry.id, entry]));
}
