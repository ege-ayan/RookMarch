/** A worse network than the real one, to feel and test the game on. */
export type NetworkConditions = {
  /** Added to the round trip, in milliseconds. */
  lag: number;
  /** The share of packets that are lost, from 0 to 1. */
  loss: number;
};

/** A lost packet is sent again after about this long, and everything behind it waits, as TCP does it. */
const RETRANSMISSION_MS = 200;

/** Reads `?lag=150&loss=2`, the loss in percent. Null when neither is asked for. */
export function networkConditions(query: string): NetworkConditions | null {
  const parameters = new URLSearchParams(query);
  const lag = amount(parameters.get("lag"), 2000);
  const loss = amount(parameters.get("loss"), 50) / 100;
  return lag === 0 && loss === 0 ? null : { lag, loss };
}

/** When packets sent one way arrive: late, but always in order. */
export class ArrivalTimes {
  readonly #conditions: NetworkConditions;
  readonly #random: () => number;
  #last = 0;

  constructor(conditions: NetworkConditions, random: () => number) {
    this.#conditions = conditions;
    this.#random = random;
  }

  next(sentAt: number): number {
    const { lag, loss } = this.#conditions;
    const delay = lag / 2 + (this.#random() < loss ? RETRANSMISSION_MS : 0);
    this.#last = Math.max(this.#last, sentAt + delay);
    return this.#last;
  }
}

/** `deliver` as it is reached over such a network, or directly when there are no conditions. */
export function deliveredOver<Packet>(
  conditions: NetworkConditions | null,
  deliver: (packet: Packet) => void,
): (packet: Packet) => void {
  if (conditions === null) {
    return deliver;
  }
  const arrivals = new ArrivalTimes(conditions, Math.random);
  const underway: Packet[] = [];
  return (packet) => {
    const now = performance.now();
    underway.push(packet);
    setTimeout(() => {
      // Timers may overtake each other by a millisecond, so each delivers the oldest packet.
      for (const oldest of underway.splice(0, 1)) {
        deliver(oldest);
      }
    }, arrivals.next(now) - now);
  };
}

function amount(text: string | null, most: number): number {
  const value = Number(text);
  return Number.isFinite(value) ? Math.min(most, Math.max(0, value)) : 0;
}
