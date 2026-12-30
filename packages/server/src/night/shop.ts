import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { CounterType, counterAt, counterInReach } from "@rookmarch/shared/night/counters";
import { doorOffers } from "@rookmarch/shared/night/doors";
import { EngineKind } from "@rookmarch/shared/night/engines";
import type { NightState } from "@rookmarch/shared/night/night-state";
import { Call, IN_CRATES, OFFERS, type Offer, OfferKind } from "@rookmarch/shared/night/stores";

import type { Fighter } from "../match/fighter.ts";
import type { Person } from "./person.ts";
import type { Shift } from "./shift.ts";

export type Purchase = { store: number; offer: number };

/** Everything that points can be spent on. */
export class Shop {
  readonly #shift: Shift;

  constructor(shift: Shift) {
    this.#shift = shift;
  }

  /** Someone wants to buy something. Nothing happens if they cannot. */
  sell(customer: Fighter, { store, offer }: Purchase, state: NightState): void {
    const { plan } = this.#shift;
    const isThere = counterInReach(plan, state, customer.soldier.body.feet) === store;
    const isFit = customer.isAlive && !customer.isDown && customer.berth === null;
    const counter = isThere && isFit ? counterAt(plan, store) : null;
    if (counter === null) {
      return;
    }
    const person = this.#shift.personOf(customer.id);
    switch (counter.type) {
      case CounterType.store: {
        const wanted = OFFERS[counter.kind][offer];
        if (wanted !== undefined && person.buy(customer, wanted)) {
          this.#deliver(customer, wanted);
        }
        break;
      }
      case CounterType.door:
        this.#payForDoor(person, counter.index, offer);
        break;
      case CounterType.engine:
        if (offer === 0) {
          this.#startEngine(customer, person, counter.index);
        }
        break;
    }
    this.#shift.isStale = true;
  }

  /** Does what somebody has paid for that is not only for themselves. */
  #deliver(customer: Fighter, offer: Offer): void {
    if (offer.kind === OfferKind.lot) {
      const { first, second } = customer.soldier.arms.weapons;
      const others = IN_CRATES.filter((weapon) => weapon !== first && weapon !== second);
      customer.takeUp(others[Math.floor(this.#shift.random() * others.length)] ?? Weapon.nailer);
    } else if (offer.kind === OfferKind.repair) {
      this.repair();
    } else if (offer.kind === OfferKind.call) {
      this.#ring(offer.call, customer);
    }
  }

  /** Somebody asks for help by telephone. */
  #ring(call: Call, { id, team }: Fighter): void {
    if (call === Call.supplies) {
      this.supply();
    } else {
      this.#shift.calls.order(call, { id, team, tankId: null });
    }
  }

  /** Everybody who stands gets all that they can carry. */
  supply(): void {
    for (const fighter of this.#shift.standing) {
      fighter.loadUp();
      fighter.takeThrown();
    }
  }

  /** Every wall stands again, but for those that people have paid to be rid of. */
  repair(): void {
    this.#shift.battle.rebuild(this.#shift.doors.openBoxes);
  }

  #startEngine(customer: Fighter, person: Person, engine: number): void {
    const { machines, omens, plan } = this.#shift;
    const price = machines.priceOf(engine);
    if (price !== null && person.pay(price)) {
      machines.start(engine, customer);
      if (plan.engines[engine]?.kind === EngineKind.generator) {
        omens.mendFuse();
      }
    }
  }

  #payForDoor(person: Person, door: number, offer: number): void {
    const { doors, battle } = this.#shift;
    const missing = doors.missing(battle.fighters.length)[door] ?? 0;
    const points = doorOffers(missing)[offer] ?? 0;
    if (person.pay(points)) {
      doors.pay(door, points);
    }
  }

  /** Takes away what stands in doors that have been paid for. */
  openDoors(): void {
    const { doors, battle } = this.#shift;
    for (const box of doors.takePaid(battle.fighters.length)) {
      battle.clear(box);
      this.#shift.isStale = true;
    }
  }
}
