import { ARSENAL, type Weapon } from "../combat/arsenal.ts";
import { type FirearmState, stepFirearm } from "../combat/firearm.ts";
import { type Soldier, stepSoldier } from "../combat/soldier.ts";
import type { Position } from "../movement/collision.ts";
import type { Hull } from "../movement/hulls.ts";
import type { PlayerInput } from "../movement/player.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { GUN_TRAITS, type GunKind } from "./fixed-gun.ts";
import type { PlaneState } from "./plane.ts";
import { planeTraits } from "./plane-traits.ts";
import { type GunBerth, type PlaneBerth, Seat } from "./seats.ts";
import { stepPlane } from "./step-plane.ts";
import { stepTank } from "./step-tank.ts";
import type { TankState } from "./tank.ts";
import { type TankMachineGun, tankTraits } from "./tank-traits.ts";

/** Whoever sits in a vehicle, with the part of it that is theirs to work. */
export type Ride =
  | { seat: typeof Seat.driver; tankId: number; tank: TankState }
  | { seat: typeof Seat.gunner; tankId: number; weapon: TankMachineGun; machineGun: FirearmState }
  | (PlaneBerth & { plane: PlaneState })
  /** `place` is the ground under the gun, and `yaw` the way that it was set up to face. */
  | (GunBerth & { kind: GunKind; place: Position; yaw: number; gun: FirearmState });

/** Everything that a player predicts. `ride` is null on foot. Only the server lets anyone in or out. */
export type Actor = { soldier: Soldier; ride: Ride | null };

/** What a player has done in a tick. `fired` names each weapon that went off. */
export type Deed = { actor: Actor; fired: readonly Weapon[]; hasCrashed: boolean };

/**
 * Plays one tick of a player, on foot or in a vehicle. `hulls` are those of all vehicles. The same
 * arguments always give the same result.
 */
export function stepActor(world: VoxelWorld, actor: Actor, input: PlayerInput, hulls: readonly Hull[]): Deed {
  const { soldier, ride } = actor;
  if (ride !== null) {
    return stepRide(world, soldier, ride, input, hulls);
  }
  const { soldier: next, fired } = stepSoldier(world, soldier, input, hulls);
  return deed({ soldier: next, ride }, fired === null ? [] : [fired]);
}

function stepRide(world: VoxelWorld, soldier: Soldier, ride: Ride, input: PlayerInput, hulls: readonly Hull[]): Deed {
  switch (ride.seat) {
    case Seat.driver: {
      const orders = { forward: input.forward, right: input.right, trigger: input, aim: input };
      const others = hulls.filter(({ tankId }) => tankId !== ride.tankId);
      const { tank, hasFired } = stepTank(world, ride.tank, orders, others);
      const { gun } = tankTraits(tank);
      return deed({ soldier, ride: { ...ride, tank } }, hasFired && gun !== null ? [gun] : []);
    }
    case Seat.gunner: {
      const { weapon } = ride;
      const { state: machineGun, hasFired } = stepFirearm(ARSENAL[weapon], ride.machineGun, input);
      return deed({ soldier, ride: { ...ride, machineGun } }, hasFired ? [weapon] : []);
    }
    case Seat.pilot: {
      const orders = {
        throttle: input.forward,
        roll: input.right,
        aim: input,
        guns: input,
        bombs: { fire: input.jump, reload: false },
      };
      const { plane, hasFired, hasBombed, hasCrashed } = stepPlane(world, ride.plane, orders, hulls);
      const { guns, bombs } = planeTraits(plane);
      const fired = [...(hasFired ? [guns] : []), ...(hasBombed && bombs !== null ? [bombs] : [])];
      return { actor: { soldier, ride: { ...ride, plane } }, fired, hasCrashed };
    }
    case Seat.gun: {
      const { weapon } = GUN_TRAITS[ride.kind];
      const { state: gun, hasFired } = stepFirearm(ARSENAL[weapon], ride.gun, input);
      return deed({ soldier, ride: { ...ride, gun } }, hasFired ? [weapon] : []);
    }
  }
}

function deed(actor: Actor, fired: readonly Weapon[]): Deed {
  return { actor, fired, hasCrashed: false };
}
