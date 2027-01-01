import type { Position } from "@rookmarch/shared/movement/collision";
import { expect, test } from "vitest";

import { FirstOrders, ORDERS, Order, type Situation } from "#/orders/first-orders.ts";
import { Holder } from "#/scene/zones/holder.ts";

const NEAR = { name: "Mill", place: [0, 0, 0], holder: Holder.nobody, raised: 0 } as const;
const FAR = { name: "Depot", place: [200, 0, 0], holder: Holder.nobody, raised: 0 } as const;
const OUTSIDE: Position = [50, 0, 0];
const INSIDE: Position = [0, 0, 0];

function standing(feet: Position | null, zones: Situation["zones"] = [NEAR, FAR]): Situation {
  return { zones, feet, isChoosing: feet === null };
}

test("a newcomer is led to the nearest zone that is not yet theirs", () => {
  const orders = new FirstOrders(0);
  expect(orders.hud(standing(OUTSIDE))).toEqual({
    order: Order.reach,
    number: 1,
    goal: { name: "Mill", metres: 50 },
  });
  const isMillTheirs = [{ ...NEAR, holder: Holder.friends, raised: 1 }, FAR];
  expect(orders.hud(standing(OUTSIDE, isMillTheirs))?.goal).toEqual({ name: "Depot", metres: 150 });
});

test("each order is carried out once, and the next one follows", () => {
  const orders = new FirstOrders(0);
  expect(orders.advance(standing(OUTSIDE))).toBe(false);
  expect(orders.advance(standing(INSIDE))).toBe(true);
  expect(orders.advance(standing(INSIDE))).toBe(false);

  const halfway = [{ ...NEAR, holder: Holder.friends, raised: 0.5 }, FAR];
  expect(orders.advance(standing(INSIDE, halfway))).toBe(false);
  const raised = [{ ...NEAR, holder: Holder.friends, raised: 1 }, FAR];
  expect(orders.advance(standing(INSIDE, raised))).toBe(true);

  orders.hit();
  expect(orders.advance(standing(INSIDE))).toBe(true);

  orders.comeIn(false);
  expect(orders.advance(standing(INSIDE))).toBe(false);
  orders.comeIn(true);
  expect(orders.advance(standing(INSIDE))).toBe(true);
  expect(orders.done).toBe(ORDERS.length);
  expect(orders.hud(standing(INSIDE))).toBeNull();
});

test("what was done before its order came does not count", () => {
  const orders = new FirstOrders(ORDERS.indexOf(Order.raise));
  orders.hit();
  orders.done = ORDERS.indexOf(Order.hit);
  expect(orders.advance(standing(INSIDE))).toBe(false);
});

test("an order is shown only to somebody who can follow it", () => {
  expect(new FirstOrders(0).hud(standing(null))).toBeNull();
  expect(new FirstOrders(ORDERS.indexOf(Order.comeBack)).hud(standing(null))?.order).toBe(Order.comeBack);
  expect(new FirstOrders(0).hud(standing(OUTSIDE, []))).toBeNull();
});
