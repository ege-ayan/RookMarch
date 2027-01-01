import type { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { launchedPlane, type PlaneState } from "@rookmarch/shared/vehicles/plane";
import type { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { type PlaneTraits, planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { planeModel } from "@rookmarch/shared/vehicles/vehicle-model";

import type { Kept } from "./depot.ts";

/** A single hit as heavy as this tears an aircraft apart that it destroys, and its pilot has no time to get out. */
const TEARING_DAMAGE = 300;
/** Whoever hit an aircraft within this time before it crashed has shot it down. */
const BLAME_TICKS = TICKS_PER_SECOND * 8;

type Hit = { shooterId: number; weapon: Weapon; ticksAgo: number };

/** One of the aircraft of a match. It comes with a pilot, and is replaced a while after it was lost. */
export class Plane {
  readonly id: number;
  readonly site: VehicleSite<PlaneKind>;
  #state: PlaneState;
  #isAirborne = false;
  #health: number;
  #pilotId: number | null = null;
  /** Until its team has it again. */
  #waitTicks = 0;
  #lastHit: Hit | null = null;

  constructor(id: number, site: VehicleSite<PlaneKind>) {
    this.id = id;
    this.site = site;
    this.#state = launchedPlane(site.place, site.yaw, site);
    this.#health = this.traits.health;
  }

  get traits(): PlaneTraits {
    return planeTraits(this.site);
  }

  get team(): Team {
    return this.site.make;
  }

  get state(): PlaneState {
    return this.#state;
  }

  get pilotId(): number | null {
    return this.#pilotId;
  }

  /** Whether it can be seen: it can as it falls, but not once it has hit the ground. */
  get isThere(): boolean {
    return this.#isAirborne;
  }

  get isReady(): boolean {
    return !this.#isAirborne && this.#waitTicks === 0;
  }

  /** What its team is told of it. */
  get kept(): Kept {
    const waitTicks = this.isThere ? null : this.#waitTicks;
    return { model: planeModel(this.site), isReady: this.isReady, waitTicks };
  }

  /** Without health it still falls to the ground. */
  get isWhole(): boolean {
    return this.isThere && this.#health > 0;
  }

  get pose(): PlanePose {
    const { place, yaw, pitch, roll } = this.#state;
    const { id, team } = this;
    const { kind, make } = this.site;
    return { id, kind, make, team, place, yaw, pitch, roll, health: this.#health, pilotId: this.#pilotId };
  }

  /** Who is to blame if it crashes now, or null. */
  get lastHit(): Pick<Hit, "shooterId" | "weapon"> | null {
    return this.#lastHit;
  }

  /** Brings it over its airfield, as good as new and with a pilot. */
  launch(pilotId: number): void {
    const { place, yaw } = this.site;
    this.#pilotId = pilotId;
    this.#state = launchedPlane(place, yaw, this.site);
    this.#health = this.traits.health;
    this.#lastHit = null;
    this.#isAirborne = true;
  }

  /** The pilot is out of it. */
  abandon(): void {
    this.#pilotId = null;
  }

  become(state: PlaneState): void {
    this.#state = state;
  }

  /** Tells whether that is its end, and whether its pilot dies at once. */
  suffer(
    damage: number,
    { shooterId, weapon }: Pick<Hit, "shooterId" | "weapon">,
  ): { isShotDown: boolean; isTornApart: boolean } {
    this.#lastHit = { shooterId, weapon, ticksAgo: 0 };
    this.#health = Math.max(0, Math.round(this.#health - damage));
    const isShotDown = this.#health === 0;
    this.#state = { ...this.#state, isLost: isShotDown };
    return { isShotDown, isTornApart: isShotDown && damage >= TEARING_DAMAGE };
  }

  /** It is in pieces, and nothing is left of it. */
  end(): void {
    this.#isAirborne = false;
    this.#waitTicks = this.traits.replacementTicks;
  }

  /** Lets one tick pass. */
  age(): void {
    // Whoever shot it down is to blame for all that comes of it, however long it falls.
    if (this.#lastHit !== null && !this.#state.isLost) {
      const ticksAgo = this.#lastHit.ticksAgo + 1;
      this.#lastHit = ticksAgo > BLAME_TICKS ? null : { ...this.#lastHit, ticksAgo };
    }
    this.#waitTicks = Math.max(0, this.#waitTicks - 1);
  }
}
