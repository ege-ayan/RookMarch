import type { PlayerInput } from "../movement/player.ts";

/**
 * What a weapon does to whom it hits. Damage sinks evenly between the two distances, to `leastShare` of it.
 * Only what has `armour` hurts a tank.
 */
export type BulletForce = { damage: number; from: number; to: number; leastShare: number; armour?: ArmourDamage };

/**
 * What a weapon does where it bursts: `damage` in the middle, sinking to nothing at `metres`. So does
 * `nearArmour`, for tanks that are not hit themselves. `power` is what it breaks blocks with.
 */
export type Blast = { damage: number; metres: number; armour: ArmourDamage; nearArmour: number; power: number };

/** What a direct hit takes from a tank, by the side that is hit. */
export type ArmourDamage = { front: number; side: number; rear: number };

export type Firearm = {
  magazine: number;
  ticksPerShot: number;
  reloadTicks: number;
  /** Goes on firing while the trigger is held. */
  isAutomatic: boolean;
  /** Is loaded again as soon as it is empty. */
  loadsItself: boolean;
  /** Metres per second. */
  muzzleSpeed: number;
  /** Long enough to leave the map, or the fuse of what bounces. */
  lifetimeTicks: number;
  /** Bounces off blocks and bursts at the end of its time, not where it hits. */
  bounces: boolean;
  /** How far a shot may stray, in radians. */
  spread: { aimed: number; hip: number };
  /** Null for what bursts. */
  force: BulletForce | null;
  /** Null for what does not burst. */
  blast: Blast | null;
  /** What a hit takes from an aircraft. */
  planeDamage: number;
  /** A shell with a fuse goes off this many metres from an aircraft. 0 for what must hit it. */
  fuseMetres: number;
  /** How many full magazines its holder carries besides the one in it, null for no end of them. */
  spares: number | null;
  /** The same for a night, where that is not worked out from what the weapon does. */
  nightSpares?: number;
  /** Steady only in the hands of someone who aims and crouches. */
  needsRest: boolean;
  /** Is aimed through a telescope. */
  hasScope: boolean;
  /** How many bullets leave it at once. */
  pellets: number;
  /** So many people does a bullet go through before one stops it. */
  pierces: number;
  /** Strikes whoever is within reach. Never needs to be loaded. */
  isBlade: boolean;
};

/** Everything about a firearm that carries over from one tick to the next. */
export type FirearmState = {
  rounds: number;
  /** Ticks until the next shot is possible. */
  waitTicks: number;
  /** Ticks until it is loaded, 0 when not reloading. */
  reloadTicks: number;
  /** Each shot takes a pull of its own, unless the weapon is automatic. */
  isTriggerFree: boolean;
  /** How many rounds its holder has left to load, null for no end of them. */
  reserve: number | null;
};

export type Trigger = Pick<PlayerInput, "fire" | "reload">;

export function loaded({ magazine, spares }: Firearm): FirearmState {
  return {
    rounds: magazine,
    waitTicks: 0,
    reloadTicks: 0,
    isTriggerFree: true,
    reserve: spares === null ? null : spares * magazine,
  };
}

/** Stands in for a weapon that somebody does not have. */
export const NO_FIREARM: FirearmState = {
  rounds: 0,
  waitTicks: 0,
  reloadTicks: 0,
  isTriggerFree: true,
  reserve: null,
};

/** Lets a firearm do what its holder asks for in one tick. */
export function stepFirearm(
  firearm: Firearm,
  state: FirearmState,
  input: Trigger,
): { state: FirearmState; hasFired: boolean } {
  const isTriggerFree = state.isTriggerFree || !input.fire;
  const waitTicks = Math.max(0, state.waitTicks - 1);
  const { reserve } = state;
  if (state.reloadTicks > 0) {
    return { state: { ...reloading(firearm, state), waitTicks, isTriggerFree }, hasFired: false };
  }
  const isAsked = input.fire && (isTriggerFree || firearm.isAutomatic) && waitTicks === 0;
  if (isAsked && state.rounds > 0) {
    const rounds = state.rounds - (firearm.isBlade ? 0 : 1);
    const fired = { rounds, waitTicks: firearm.ticksPerShot, reloadTicks: 0, isTriggerFree: false, reserve };
    return { state: fired, hasFired: true };
  }
  const isEmpty = state.rounds === 0 && (isAsked || firearm.loadsItself);
  const wantsReload = isEmpty || (input.reload && state.rounds < firearm.magazine);
  const reloadTicks = wantsReload && reserve !== 0 ? firearm.reloadTicks : 0;
  return { state: { ...state, waitTicks, reloadTicks, isTriggerFree }, hasFired: false };
}

/** A tick nearer to being loaded. */
function reloading({ magazine }: Firearm, state: FirearmState): FirearmState {
  const reloadTicks = state.reloadTicks - 1;
  if (reloadTicks > 0) {
    return { ...state, reloadTicks };
  }
  const missing = magazine - state.rounds;
  const taken = state.reserve === null ? missing : Math.min(missing, state.reserve);
  return {
    ...state,
    reloadTicks,
    rounds: state.rounds + taken,
    reserve: state.reserve === null ? null : state.reserve - taken,
  };
}

const NO_ARMOUR_DAMAGE: ArmourDamage = { front: 0, side: 0, rear: 0 };

/** What a hit takes from a tank, whether the weapon bursts there or not. */
export function armourDamageOf({ blast, force }: Pick<Firearm, "blast" | "force">): ArmourDamage {
  return blast?.armour ?? force?.armour ?? NO_ARMOUR_DAMAGE;
}

/** What is left of the force of a bullet each time that it has gone through someone. */
const PIERCED_SHARE = 0.8;

export function shareAfter(pierced: number): number {
  return PIERCED_SHARE ** pierced;
}

/** What a hit takes at a distance in metres, before the part of the body counts. */
export function damageAt({ damage, from, to, leastShare }: BulletForce, metres: number): number {
  const beyond = Math.min(1, Math.max(0, (metres - from) / (to - from)));
  return damage * (1 - beyond * (1 - leastShare));
}
