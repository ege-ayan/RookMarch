import type { JSX } from "preact";

import { Action } from "../controls/key-bindings.ts";
import { useKeyNames } from "../controls/key-names.ts";
import { type HudOrder, ORDERS, Order } from "./first-orders.ts";

type Wording = { title: string; detail: string };

/** What a newcomer is to do now, and how. */
export function OrderCard({ order }: { order: HudOrder }): JSX.Element {
  const key = useKeyNames();
  const { title, detail } = wordingOf(order, key);
  return (
    <section class="order" aria-label="Orders">
      <small>
        Order {order.number} of {ORDERS.length}
      </small>
      <strong>{title}</strong>
      <p>{detail}</p>
    </section>
  );
}

function wordingOf({ order, goal }: HudOrder, key: (action: Action) => string): Wording {
  const zone = goal?.name ?? "the zone";
  switch (order) {
    case Order.reach:
      return { title: `Go to ${zone}`, detail: `${goal?.metres ?? 0} m. Follow the letter, on foot.` };
    case Order.raise:
      return { title: `Hold ${zone}`, detail: "Stay inside until your flag is all the way up. That is how you win." };
    case Order.hit:
      return { title: "Hit an enemy", detail: `Stand still and aim with ${key(Action.aim)}. Nobody hits on the run.` };
    case Order.comeBack:
      return {
        title: "Come back near the fight",
        detail: "Once you have fallen, pick a flag of yours or the front on the map.",
      };
  }
}
