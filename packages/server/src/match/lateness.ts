import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

const REMEMBERED_TICKS = TICKS_PER_SECOND * 10;

export type LatenessReport = { median: number; p99: number; worst: number };

/** How long after their scheduled times the ticks of the last ten seconds ran, in milliseconds. */
export class Lateness {
  readonly #times: number[] = [];
  #next = 0;

  get count(): number {
    return this.#times.length;
  }

  add(milliseconds: number): void {
    this.#times[this.#next] = milliseconds;
    this.#next = (this.#next + 1) % REMEMBERED_TICKS;
  }

  report(): LatenessReport {
    const sorted = this.#times.toSorted((one, other) => one - other);
    const at = (share: number): number => sorted[Math.floor((sorted.length - 1) * share)] ?? 0;
    return { median: at(0.5), p99: at(0.99), worst: at(1) };
  }
}
