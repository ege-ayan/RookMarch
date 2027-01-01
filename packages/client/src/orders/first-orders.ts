import type { Position } from "@rookmarch/shared/movement/collision";
import { isInZone } from "@rookmarch/shared/zones";

import { Holder } from "../scene/zones/holder.ts";
import type { ShownZone } from "../scene/zones/zones-view.ts";

/** What a newcomer is asked to do, one after the other. Together they are the whole game. */
export const Order = { reach: "reach", raise: "raise", hit: "hit", comeBack: "comeBack" } as const;
export type Order = (typeof Order)[keyof typeof Order];
export const ORDERS: readonly Order[] = Object.values(Order);

/** How a newcomer stands. `feet` are null for somebody who is not in the battle on foot. */
export type Situation = {
  zones: readonly Pick<ShownZone, "name" | "place" | "holder" | "raised">[];
  feet: Position | null;
  isChoosing: boolean;
};

/** What the player reads of an order. `goal` is where it leads, null for nowhere in particular. */
export type HudOrder = { order: Order; number: number; goal: { name: string; metres: number } | null };

const FULLY = 1;

/** Gives a newcomer the next order once they have carried out the one before. Veterans have none left. */
export class FirstOrders {
  #done: number;
  #hasHit = false;
  #hasComeBack = false;

  constructor(done: number) {
    this.#done = done;
  }

  get done(): number {
    return this.#done;
  }

  set done(done: number) {
    this.#done = done;
  }

  /** They have hit an enemy. */
  hit(): void {
    this.#hasHit = this.#now === Order.hit;
  }

  /** They have come in, near the fighting or at their base. */
  comeIn(isAhead: boolean): void {
    this.#hasComeBack = isAhead && this.#now === Order.comeBack;
  }

  /** Whether they have just carried out an order. */
  advance(situation: Situation): boolean {
    const now = this.#now;
    const isDone = now !== null && this.#isDone(now, situation);
    this.#done += isDone ? 1 : 0;
    return isDone;
  }

  /** Null for whoever needs none, or cannot follow it now. */
  hud({ zones, feet, isChoosing }: Situation): HudOrder | null {
    const order = this.#now;
    const canFollow = order === Order.comeBack ? feet !== null || isChoosing : feet !== null;
    if (order === null || zones.length === 0 || !canFollow) {
      return null;
    }
    const isForZone = order === Order.reach || order === Order.raise;
    return { order, number: this.#done + 1, goal: isForZone && feet !== null ? nearestGoal(zones, feet) : null };
  }

  get #now(): Order | null {
    return ORDERS[this.#done] ?? null;
  }

  #isDone(order: Order, { zones, feet }: Situation): boolean {
    const here = feet === null ? undefined : zones.find(({ place }) => isInZone(place, feet));
    switch (order) {
      case Order.reach:
        return here !== undefined;
      case Order.raise:
        return here !== undefined && here.holder === Holder.friends && here.raised === FULLY;
      case Order.hit:
        return this.#hasHit;
      case Order.comeBack:
        return this.#hasComeBack;
    }
  }
}

/** The nearest zone that is still to be taken, or the nearest one if all are theirs. */
function nearestGoal(zones: Situation["zones"], [x, , z]: Position): HudOrder["goal"] {
  const wanted = zones.filter(({ holder }) => holder !== Holder.friends);
  const [nearest] = (wanted.length > 0 ? wanted : zones)
    .map(({ name, place }) => ({ name, metres: Math.round(Math.hypot(place[0] - x, place[2] - z)) }))
    .toSorted((one, other) => one.metres - other.metres);
  return nearest ?? null;
}
