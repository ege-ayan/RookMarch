import { MACHINE_GUN } from "../combat/arsenal.ts";
import { type FirearmState, stepFirearm } from "../combat/firearm.ts";
import { type Soldier, stepSoldier } from "../combat/soldier.ts";
import type { Hull } from "../movement/hulls.ts";
import type { PlayerInput } from "../movement/player.ts";
import type { VoxelWorld } from "../world/voxel-world.ts";
import { stepTank } from "./step-tank.ts";
import { Seat, type TankState } from "./tank.ts";

/** Whoever sits in a tank, with the part of it that is theirs to work. */
export type Ride =
  | { seat: typeof Seat.driver; tankId: number; tank: TankState }
  | { seat: typeof Seat.gunner; tankId: number; machineGun: FirearmState };

/** Everything that a player predicts. `ride` is null on foot. Only the server lets anyone in or out. */
export type Actor = { soldier: Soldier; ride: Ride | null };

/**
 * Plays one tick of a player, on foot or in a vehicle. `hulls` are those of all vehicles. The same
 * arguments always give the same result.
 */
export function stepActor(
  world: VoxelWorld,
  { soldier, ride }: Actor,
  input: PlayerInput,
  hulls: readonly Hull[],
): { actor: Actor; hasFired: boolean } {
  if (ride === null) {
    const { soldier: next, hasFired } = stepSoldier(world, soldier, input, hulls);
    return { actor: { soldier: next, ride }, hasFired };
  }
  switch (ride.seat) {
    case Seat.driver: {
      const orders = { forward: input.forward, right: input.right, trigger: input, aim: input };
      const others = hulls.filter(({ id }) => id !== ride.tankId);
      const { tank, hasFired } = stepTank(world, ride.tank, orders, others);
      return { actor: { soldier, ride: { ...ride, tank } }, hasFired };
    }
    case Seat.gunner: {
      const { state: machineGun, hasFired } = stepFirearm(MACHINE_GUN, ride.machineGun, input);
      return { actor: { soldier, ride: { ...ride, machineGun } }, hasFired };
    }
  }
}
