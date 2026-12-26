import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { FULL_PLANE_HEALTH, launchedPlane, type PlaneState, parkedPlane } from "@rookmarch/shared/vehicles/plane";

import type { Spawn } from "./spawns.ts";

/** From the end of an aircraft until there is a new one. */
export const REPLACEMENT_TICKS = TICKS_PER_SECOND * 60;
/** Whoever hit an aircraft within this time before it crashed has shot it down. */
const BLAME_TICKS = TICKS_PER_SECOND * 8;

const Phase = { parked: 0, airborne: 1, gone: 2 } as const;
type Phase = (typeof Phase)[keyof typeof Phase];

/** One of the aircraft of a match, from one replacement to the next. */
export class Plane {
  readonly id: number;
  #home: Spawn;
  #state: PlaneState;
  #phase: Phase = Phase.parked;
  #health = FULL_PLANE_HEALTH;
  #pilotId: number | null = null;
  #ticksGone = 0;
  #lastHit: { shooterId: number; ticksAgo: number } | null = null;

  constructor(id: number, home: Spawn) {
    this.id = id;
    this.#home = home;
    this.#state = parkedPlane(home.feet, home.yaw);
  }

  get state(): PlaneState {
    return this.#state;
  }

  get pilotId(): number | null {
    return this.#pilotId;
  }

  get isParked(): boolean {
    return this.#phase === Phase.parked;
  }

  get isAirborne(): boolean {
    return this.#phase === Phase.airborne;
  }

  /** Whether it can be seen: it can as it falls, but not once it has hit the ground. */
  get isThere(): boolean {
    return this.#phase !== Phase.gone;
  }

  /** Without health it still falls to the ground. */
  get isWhole(): boolean {
    return this.isThere && this.#health > 0;
  }

  get pose(): PlanePose {
    const { place, yaw, pitch, roll } = this.#state;
    const { id, isParked } = this;
    return { id, place, yaw, pitch, roll, health: this.#health, pilotId: this.#pilotId, isParked };
  }

  /** Who is to blame if it crashes now, or null. */
  get lastShooterId(): number | null {
    return this.#lastHit?.shooterId ?? null;
  }

  /** From now on it is parked there, at once if it is parked now. */
  moveHome(home: Spawn): void {
    this.#home = home;
    if (this.isParked) {
      this.#state = parkedPlane(home.feet, home.yaw);
    }
  }

  /** Puts a pilot into the parked aircraft, which takes off at once. */
  launch(pilotId: number): void {
    this.#pilotId = pilotId;
    this.#state = launchedPlane(this.#state);
    this.#phase = Phase.airborne;
  }

  /** The pilot is out of it. */
  abandon(): void {
    this.#pilotId = null;
  }

  become(state: PlaneState): void {
    this.#state = state;
  }

  /** True when it is destroyed by that. */
  suffer(damage: number, shooterId: number): boolean {
    this.#lastHit = { shooterId, ticksAgo: 0 };
    this.#health = Math.max(0, this.#health - Math.round(damage));
    if (this.#health > 0) {
      return false;
    }
    if (this.isParked) {
      this.end();
    }
    return true;
  }

  /** It is in pieces, and nothing is left of it. */
  end(): void {
    this.#phase = Phase.gone;
    this.#ticksGone = 0;
  }

  /** Lets one tick pass. After its time there is a new one where it first stood. */
  age(): void {
    if (this.#lastHit !== null) {
      const ticksAgo = this.#lastHit.ticksAgo + 1;
      this.#lastHit = ticksAgo > BLAME_TICKS ? null : { ...this.#lastHit, ticksAgo };
    }
    if (this.#phase === Phase.gone) {
      this.#ticksGone += 1;
      if (this.#ticksGone >= REPLACEMENT_TICKS) {
        this.#renew();
      }
    }
  }

  #renew(): void {
    this.#state = parkedPlane(this.#home.feet, this.#home.yaw);
    this.#health = FULL_PLANE_HEALTH;
    this.#phase = Phase.parked;
    this.#lastHit = null;
  }
}
