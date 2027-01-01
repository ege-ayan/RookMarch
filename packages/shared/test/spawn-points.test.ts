import { expect, test } from "vitest";

import { BASE_POINT, type Flags, flagOfPoint, frontOf, frontPoint, openPoints } from "#/spawn-points.ts";
import { Team } from "#/team.ts";
import { FREE_ZONE, type ZoneState } from "#/zones.ts";

import { VILLAGE } from "./fixtures/village.ts";

const [WEST, EAST] = [Team.allies, Team.axis];
/** Everybody starts on a line, with a zone at the door of each side and one halfway. */
const map = {
  ...VILLAGE,
  sides: [
    { team: WEST, spawns: [{ places: [[100, 200]], yaw: 0 }] },
    { team: EAST, spawns: [{ places: [[500, 200]], yaw: 0 }] },
  ],
  zones: [
    [150, 200],
    [300, 200],
    [450, 200],
  ],
  strongholds: [],
} as const;

function heldBy(...teams: readonly (Team | null)[]): Flags {
  const zones = teams.map(
    (team): ZoneState => (team === null ? FREE_ZONE : { ...FREE_ZONE, flag: team, raised: 1, isHeld: true }),
  );
  return { zones, strongholds: [] };
}

test("the front lies before the next zone, for both sides alike", () => {
  const flags = heldBy(WEST, null, EAST);
  expect(frontOf(map, flags, WEST)).toEqual({ at: [230, 200], zone: [300, 200] });
  expect(frontOf(map, flags, EAST)).toEqual({ at: [370, 200], zone: [300, 200] });
  expect(openPoints(map, flags, WEST)).toEqual([BASE_POINT, 1, frontPoint(map)]);
  expect(flagOfPoint(map, frontPoint(map))).toBeNull();
});

test("only a side that does not hold more than the other comes in there", () => {
  const flags = heldBy(WEST, WEST, EAST);
  expect(frontOf(map, flags, WEST)).toBeNull();
  expect(frontOf(map, flags, EAST)).toEqual({ at: [370, 200], zone: [300, 200] });
});

test("there is none before a zone at their own door, and none in a battle without zones", () => {
  expect(frontOf(map, heldBy(null, null, null), WEST)).toBeNull();
  expect(frontOf(map, { zones: [] }, WEST)).toBeNull();
});
