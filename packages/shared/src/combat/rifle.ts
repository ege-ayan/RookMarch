import type { PlayerInput } from "../movement/player.ts";
import { TICKS_PER_SECOND } from "../rules.ts";

/** The semi-automatic rifle that everyone carries for now, modelled on the M1 Garand. */
export const RIFLE = {
  damage: 50,
  /** Damage sinks evenly between these distances in metres, to this share of it. */
  falloff: { from: 80, to: 200, leastShare: 0.7 },
  magazine: 8,
  /** 240 rounds a minute. */
  ticksPerShot: TICKS_PER_SECOND / 4,
  reloadTicks: TICKS_PER_SECOND * 2.1,
  /** Metres per second. */
  muzzleSpeed: 850,
} as const;

/** Everything about a rifle that carries over from one tick to the next. */
export type RifleState = {
  rounds: number;
  /** Ticks until the next shot is possible. */
  waitTicks: number;
  /** Ticks until the new magazine is in, 0 when not reloading. */
  reloadTicks: number;
  /** Each shot takes a pull of its own. */
  isTriggerFree: boolean;
};

export const LOADED_RIFLE: RifleState = {
  rounds: RIFLE.magazine,
  waitTicks: 0,
  reloadTicks: 0,
  isTriggerFree: true,
};

/** Lets a rifle do what its holder asks for in one tick. */
export function stepRifle(state: RifleState, input: PlayerInput): { state: RifleState; hasFired: boolean } {
  const isTriggerFree = state.isTriggerFree || !input.fire;
  const waitTicks = Math.max(0, state.waitTicks - 1);
  if (state.reloadTicks > 0) {
    const reloadTicks = state.reloadTicks - 1;
    const rounds = reloadTicks === 0 ? RIFLE.magazine : state.rounds;
    return { state: { rounds, waitTicks, reloadTicks, isTriggerFree }, hasFired: false };
  }
  const isAsked = input.fire && isTriggerFree && waitTicks === 0;
  if (isAsked && state.rounds > 0) {
    const fired = { rounds: state.rounds - 1, waitTicks: RIFLE.ticksPerShot, reloadTicks: 0, isTriggerFree: false };
    return { state: fired, hasFired: true };
  }
  const wantsReload = (input.reload && state.rounds < RIFLE.magazine) || isAsked;
  const reloadTicks = wantsReload ? RIFLE.reloadTicks : 0;
  return { state: { rounds: state.rounds, waitTicks, reloadTicks, isTriggerFree }, hasFired: false };
}

/** What a hit takes at a distance in metres, before the part of the body counts. */
export function damageAt(metres: number): number {
  const { from, to, leastShare } = RIFLE.falloff;
  const beyond = Math.min(1, Math.max(0, (metres - from) / (to - from)));
  return RIFLE.damage * (1 - beyond * (1 - leastShare));
}
