import { describe, expect, it } from "vitest";

import { TICKS_PER_SECOND } from "#/rules.ts";
import { Team } from "#/team.ts";
import { FREE_ZONE, holderOf, stepZone, type ZoneState } from "#/zones.ts";

type Crowds = readonly (readonly [Team, number])[];

function later(seconds: number, zone: ZoneState, crowds: Crowds): ZoneState {
  const present = new Map(crowds);
  let state = zone;
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick += 1) {
    state = stepZone(state, present);
  }
  return state;
}

const HELD: ZoneState = { flag: Team.axis, raised: 1, isHeld: true, isContested: false };

describe("a zone", () => {
  it("belongs to whoever has stood there alone for long enough", () => {
    const half = later(3, FREE_ZONE, [[Team.allies, 1]]);
    expect(half.flag).toBe(Team.allies);
    expect(half.raised).toBeCloseTo(0.5, 1);
    expect(holderOf(half)).toBeNull();
    expect(holderOf(later(7, FREE_ZONE, [[Team.allies, 1]]))).toBe(Team.allies);
  });

  it("stays with its team until the flag is down, and then goes to the other", () => {
    const lowering = later(5, HELD, [[Team.allies, 1]]);
    expect(holderOf(lowering)).toBe(Team.axis);
    const free = later(7, HELD, [[Team.allies, 1]]);
    expect(holderOf(free)).toBeNull();
    expect(free.flag).toBe(Team.allies);
    expect(holderOf(later(13, HELD, [[Team.allies, 1]]))).toBe(Team.allies);
  });

  it("changes hands more quickly with more people, up to a point", () => {
    const raisedBy = (people: number): number => later(1, FREE_ZONE, [[Team.allies, people]]).raised;
    expect(raisedBy(3)).toBeGreaterThan(raisedBy(1) * 1.8);
    expect(raisedBy(12)).toBe(raisedBy(5));
  });

  it("stands still while both teams are there", () => {
    const half = later(3, FREE_ZONE, [[Team.allies, 1]]);
    const crowds: Crowds = [
      [Team.allies, 5],
      [Team.axis, 1],
    ];
    expect(later(20, half, crowds)).toEqual({ ...half, isContested: true });
  });

  it("goes back to how it was once everybody has left", () => {
    const lowering = later(4, HELD, [[Team.allies, 1]]);
    expect(later(20, lowering, [])).toEqual(HELD);
    expect(later(20, later(4, FREE_ZONE, [[Team.allies, 1]]), [])).toEqual(FREE_ZONE);
  });

  it("is the very same object as long as nothing changes", () => {
    const nobody = new Map<Team, number>();
    expect(stepZone(HELD, nobody)).toBe(HELD);
    expect(stepZone(HELD, new Map([[Team.axis, 2]]))).toBe(HELD);
    expect(stepZone(FREE_ZONE, nobody)).toBe(FREE_ZONE);
  });
});
