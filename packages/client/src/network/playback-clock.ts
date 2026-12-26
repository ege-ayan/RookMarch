import { TICKS_PER_SECOND, TICKS_PER_SNAPSHOT } from "@rookmarch/shared/rules";

const TICKS_PER_MS = TICKS_PER_SECOND / 1000;

/** How far in the past others are shown: 100 ms, and up to 250 ms when packets are held up. */
const MIN_DELAY_TICKS = TICKS_PER_SECOND / 10;
const MAX_DELAY_TICKS = TICKS_PER_SECOND / 4;

/** About five seconds of packets tell how evenly they arrive. */
const COMPARED_PACKETS = 150;

/** The share of an error that each packet corrects, so that nothing drawn by this clock jumps. */
const CORRECTION = 0.03;
const JUMP_TICKS = 30;

/** Tells which tick of the match to show: as late a one as still has news of what comes next. */
export class PlaybackClock {
  /** Server ticks minus own time in ticks, for each of the last packets. */
  readonly #leads: number[] = [];
  #next = 0;
  #shown: number | null = null;

  /** Tells the clock that a packet of server tick `tick` arrived at `now`, in milliseconds. */
  heard(tick: number, now: number): void {
    this.#leads[this.#next] = tick - now * TICKS_PER_MS;
    this.#next = (this.#next + 1) % COMPARED_PACKETS;
    const quickest = Math.max(...this.#leads);
    const spread = quickest - Math.min(...this.#leads) + TICKS_PER_SNAPSHOT;
    const wanted = quickest - Math.min(MAX_DELAY_TICKS, Math.max(MIN_DELAY_TICKS, spread));
    const error = wanted - (this.#shown ?? Number.NEGATIVE_INFINITY);
    this.#shown = this.#shown === null || Math.abs(error) > JUMP_TICKS ? wanted : this.#shown + error * CORRECTION;
  }

  /** The tick to show at `now`, with a fraction. Null before the first packet. */
  tickAt(now: number): number | null {
    return this.#shown === null ? null : now * TICKS_PER_MS + this.#shown;
  }
}
