import type { VehicleSite } from "@rookmarch/shared/maps/game-map";
import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { launchedPlane, type PlaneState, parkedPlane } from "@rookmarch/shared/vehicles/plane";
import { PLANE_TRAITS, type PlaneKind, type PlaneTraits } from "@rookmarch/shared/vehicles/plane-kinds";

/** From the end of an aircraft until there is a new one. */
export const REPLACEMENT_TICKS = TICKS_PER_SECOND * 60;
/** Whoever hit an aircraft within this time before it crashed has shot it down. */
const BLAME_TICKS = TICKS_PER_SECOND * 8;
/** Low over where it was parked, an aircraft is served: this far away at most, and this far above, in metres. */
const SERVICE = { metres: 55, height: 40 } as const;
/** So long it takes to fill empty tanks, and to mend an aircraft that is nearly lost. */
const REFUEL_TICKS = TICKS_PER_SECOND * 4;
const REPAIR_TICKS = TICKS_PER_SECOND * 12;

const Phase = { parked: 0, airborne: 1, gone: 2 } as const;
type Phase = (typeof Phase)[keyof typeof Phase];

/** One of the aircraft of a match, from one replacement to the next. */
export class Plane {
  readonly id: number;
  #site: VehicleSite<PlaneKind>;
  #state: PlaneState;
  #phase: Phase = Phase.parked;
  #health: number;
  #pilotId: number | null = null;
  /** Whose pilot has had it last. */
  #team: Team | null;
  #ticksGone = 0;
  #lastHit: { shooterId: number; ticksAgo: number } | null = null;

  constructor(id: number, site: VehicleSite<PlaneKind>) {
    this.id = id;
    this.#site = site;
    this.#team = site.team;
    this.#state = parkedPlane(site.place, site.yaw, site.kind);
    this.#health = this.traits.health;
  }

  get traits(): PlaneTraits {
    return PLANE_TRAITS[this.#site.kind];
  }

  get team(): Team | null {
    return this.#team;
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
    const { id, team, isParked } = this;
    const { kind, make } = this.#site;
    return { id, kind, make, team, place, yaw, pitch, roll, health: this.#health, pilotId: this.#pilotId, isParked };
  }

  /** Who is to blame if it crashes now, or null. */
  get lastShooterId(): number | null {
    return this.#lastHit?.shooterId ?? null;
  }

  /** From now on it is parked there, at once if it is parked now. */
  moveHome(site: VehicleSite<PlaneKind>): void {
    this.#site = site;
    if (this.isParked) {
      this.#state = parkedPlane(site.place, site.yaw, site.kind);
    }
  }

  /** Puts a pilot into the parked aircraft, which takes off at once. */
  launch({ id, team }: { id: number; team: Team }): void {
    this.#pilotId = id;
    this.#team = team;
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
    this.#health = Math.max(0, Math.round(this.#health - damage));
    if (this.#health > 0) {
      return false;
    }
    if (this.isParked) {
      this.end();
    }
    return true;
  }

  /** Fills the tanks and mends what is broken while its pilot flies low over their own airfield. */
  serve(): void {
    const { place, fuel } = this.#state;
    const [x, y, z] = this.#site.place;
    const isThere = Math.hypot(place[0] - x, place[2] - z) < SERVICE.metres && place[1] - y < SERVICE.height;
    if (this.#pilotId === null || !this.isWhole || !isThere) {
      return;
    }
    const { flightTicks, health } = this.traits;
    this.#state = { ...this.#state, fuel: Math.min(flightTicks, fuel + Math.ceil(flightTicks / REFUEL_TICKS)) };
    this.#health = Math.min(health, this.#health + health / REPAIR_TICKS);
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
    const { place, yaw, kind, team } = this.#site;
    this.#team = team;
    this.#state = parkedPlane(place, yaw, kind);
    this.#health = this.traits.health;
    this.#phase = Phase.parked;
    this.#lastHit = null;
  }
}
