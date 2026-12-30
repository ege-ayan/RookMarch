import { describe, expect, it } from "vitest";

import { FILM_SECONDS, SCREENPLAY, shotAt } from "#/film/screenplay.ts";

describe("the screenplay", () => {
  it("lets everybody finish before the picture changes", () => {
    for (const { seconds, speeches = [], titles = [], cues = [] } of SCREENPLAY) {
      for (const speech of speeches) {
        expect(speech.at + speech.seconds, speech.text).toBeLessThanOrEqual(seconds);
      }
      for (const { until, lines } of titles) {
        expect(until, lines.join()).toBeLessThanOrEqual(seconds);
      }
      for (const { at } of cues) {
        expect(at).toBeLessThan(seconds);
      }
    }
  });

  it("has only one person talk at a time", () => {
    for (const { speeches = [] } of SCREENPLAY) {
      for (const [index, { at, text }] of speeches.entries()) {
        const before = speeches[index - 1];
        expect(at, text).toBeGreaterThanOrEqual(before === undefined ? 0 : before.at + before.seconds);
      }
    }
  });

  it("can show every moment, with everybody somewhere", () => {
    for (const { seconds, picture } of SCREENPLAY) {
      for (let at = 0; at < seconds; at += 0.25) {
        const { view, cast = [], dead = [] } = picture?.(at) ?? { view: { eyes: [0, 0, 0], yaw: 0, pitch: 0 } };
        const places = [view.eyes, ...cast.map(({ place }) => place), ...dead.map(({ feet }) => feet)].flat();
        expect(places.every(Number.isFinite)).toBe(true);
        expect(new Set(dead.map(({ id }) => id)).size).toBe(dead.length);
      }
    }
  });

  it("goes from one shot to the next, and ends", () => {
    expect(shotAt(0)?.index).toBe(0);
    expect(shotAt((SCREENPLAY[0]?.seconds ?? 0) + 0.1)?.index).toBe(1);
    expect(shotAt(FILM_SECONDS + 0.1)).toBeNull();
  });
});
