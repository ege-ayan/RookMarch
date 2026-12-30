import { BEACON_TICKS } from "@rookmarch/shared/beacons";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { Beacons } from "#/match/beacons.ts";

const HERE: Position = [10, 0, 20];
const THERE: Position = [90, 0, 40];

describe("pointing something out", () => {
  it("shows a team the last word of each of its players, for a while", () => {
    const beacons = new Beacons();
    beacons.add({ playerId: 1, place: HERE, team: Team.allies }, 0);
    beacons.add({ playerId: 2, place: HERE, team: Team.axis }, 0);
    beacons.add({ playerId: 1, place: THERE, team: Team.allies }, 100);
    expect(beacons.seenBy(Team.allies, 100)).toMatchObject([{ playerId: 1, place: THERE }]);
    expect(beacons.seenBy(Team.allies, 100 + BEACON_TICKS)).toEqual([]);
  });

  it("is not done several times at once", () => {
    const beacons = new Beacons();
    const beacon = { playerId: 1, place: HERE, team: Team.allies };
    expect([0, 10, 60].map((tick) => beacons.add(beacon, tick))).toEqual([true, false, true]);
  });
});
