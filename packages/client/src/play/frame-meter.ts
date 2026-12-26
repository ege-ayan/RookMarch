import type { FrameCost } from "../scene/world-view.ts";

/** How the game ran over the last half second. */
export type FrameReport = FrameCost & {
  framesPerSecond: number;
  /** Milliseconds between the two frames furthest apart. */
  slowestFrame: number;
};

const REPORT_INTERVAL_MS = 500;

export class FrameMeter {
  #startedAt = performance.now();
  #lastAt = this.#startedAt;
  #frames = 0;
  #slowest = 0;

  /** Counts a frame. Returns a report twice a second and otherwise null. */
  count(now: number, cost: FrameCost): FrameReport | null {
    this.#frames += 1;
    this.#slowest = Math.max(this.#slowest, now - this.#lastAt);
    this.#lastAt = now;
    const elapsed = now - this.#startedAt;
    if (elapsed < REPORT_INTERVAL_MS) {
      return null;
    }
    const report = { ...cost, framesPerSecond: (this.#frames * 1000) / elapsed, slowestFrame: this.#slowest };
    this.#startedAt = now;
    this.#frames = 0;
    this.#slowest = 0;
    return report;
  }
}
