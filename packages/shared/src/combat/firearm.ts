import type { PlayerInput } from "../movement/player.ts";
import type { BulletForce, Firearm } from "./arsenal.ts";

/** Everything about a firearm that carries over from one tick to the next. */
export type FirearmState = {
  rounds: number;
  /** Ticks until the next shot is possible. */
  waitTicks: number;
  /** Ticks until it is loaded, 0 when not reloading. */
  reloadTicks: number;
  /** Each shot takes a pull of its own, unless the weapon is automatic. */
  isTriggerFree: boolean;
};

export type Trigger = Pick<PlayerInput, "fire" | "reload">;

export function loaded({ magazine }: Firearm): FirearmState {
  return { rounds: magazine, waitTicks: 0, reloadTicks: 0, isTriggerFree: true };
}

/** Lets a firearm do what its holder asks for in one tick. */
export function stepFirearm(
  firearm: Firearm,
  state: FirearmState,
  input: Trigger,
): { state: FirearmState; hasFired: boolean } {
  const isTriggerFree = state.isTriggerFree || !input.fire;
  const waitTicks = Math.max(0, state.waitTicks - 1);
  if (state.reloadTicks > 0) {
    const reloadTicks = state.reloadTicks - 1;
    const rounds = reloadTicks === 0 ? firearm.magazine : state.rounds;
    return { state: { rounds, waitTicks, reloadTicks, isTriggerFree }, hasFired: false };
  }
  const isAsked = input.fire && (isTriggerFree || firearm.isAutomatic) && waitTicks === 0;
  if (isAsked && state.rounds > 0) {
    const fired = { rounds: state.rounds - 1, waitTicks: firearm.ticksPerShot, reloadTicks: 0, isTriggerFree: false };
    return { state: fired, hasFired: true };
  }
  const isEmpty = state.rounds === 0 && (isAsked || firearm.loadsItself);
  const wantsReload = isEmpty || (input.reload && state.rounds < firearm.magazine);
  const reloadTicks = wantsReload ? firearm.reloadTicks : 0;
  return { state: { rounds: state.rounds, waitTicks, reloadTicks, isTriggerFree }, hasFired: false };
}

/** What a hit takes at a distance in metres, before the part of the body counts. */
export function damageAt({ damage, from, to, leastShare }: BulletForce, metres: number): number {
  const beyond = Math.min(1, Math.max(0, (metres - from) / (to - from)));
  return damage * (1 - beyond * (1 - leastShare));
}
