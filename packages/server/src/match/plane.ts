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

/** Whoever hit an aircraft within this time before it crashed has shot it down. */
const BLAME_TICKS = TICKS_PER_SECOND * 8;
/** Low over its airfield, an aircraft is served: this far away at most, and this far above, in metres. */
const SERVICE = { metres: 55, height: 40 } as const;
/** So long it takes to fill empty tanks, and to mend an aircraft that is nearly lost. */
const REFUEL_TICKS = TICKS_PER_SECOND * 4;
const REPAIR_TICKS = TICKS_PER_SECOND * 12;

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
    // It is mended by less than a point at a time, and only whole ones are sent.
    const health = Math.ceil(this.#health);
    return { id, kind, make, team, place, yaw, pitch, roll, health, pilotId: this.#pilotId };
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

  /** True when it is destroyed by that. */
  suffer(damage: number, { shooterId, weapon }: Pick<Hit, "shooterId" | "weapon">): boolean {
    this.#lastHit = { shooterId, weapon, ticksAgo: 0 };
    this.#health = Math.max(0, Math.round(this.#health - damage));
    return this.#health === 0;
  }

  /** Fills the tanks while its pilot flies low over their own airfield. Whoever has a repair kit gets it mended too. */
  serve(hasKit: boolean): void {
    const { place, fuel } = this.#state;
    const [x, y, z] = this.site.place;
    const isThere = Math.hypot(place[0] - x, place[2] - z) < SERVICE.metres && place[1] - y < SERVICE.height;
    if (this.#pilotId === null || !this.isWhole || !isThere) {
      return;
    }
    const { flightTicks, health } = this.traits;
    this.#state = { ...this.#state, fuel: Math.min(flightTicks, fuel + Math.ceil(flightTicks / REFUEL_TICKS)) };
    if (hasKit) {
      this.#health = Math.min(health, this.#health + health / REPAIR_TICKS);
    }
  }

  /** It is in pieces, and nothing is left of it. */
  end(): void {
    this.#isAirborne = false;
    this.#waitTicks = this.traits.replacementTicks;
  }

  /** Lets one tick pass. */
  age(): void {
    if (this.#lastHit !== null) {
      const ticksAgo = this.#lastHit.ticksAgo + 1;
      this.#lastHit = ticksAgo > BLAME_TICKS ? null : { ...this.#lastHit, ticksAgo };
    }
    this.#waitTicks = Math.max(0, this.#waitTicks - 1);
  }
}
