import { Trade } from "@rookmarch/shared/combat/loadouts";
import { Bearing } from "@rookmarch/shared/last-stand/bearing";
import { pushAt } from "@rookmarch/shared/last-stand/pushes";
import { type Defender, StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate } from "@rookmarch/shared/night/night-state";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { expect, test } from "vitest";

import { type HudStand, hudStand } from "#/hud/stand-hud-state.ts";

const SELF = 1;
const FRIEND = 2;
const QUARTER = Math.PI / 2;

const QUIET: StandState = {
  ...{ phase: StandPhase.push, push: 2, endsAt: 100, dawnAt: 500, overrun: 0, rushes: 1, rushAt: 40, drop: null },
  ...{ leg: 1, parts: 4, caches: [], devices: [] },
  bearings: [Bearing.north],
  defenders: [defender(SELF), defender(FRIEND)],
};

test("the announcement of a push tells every side that the dead come from", () => {
  const { herald } = seen({ bearings: [Bearing.northEast, Bearing.south, Bearing.west] });
  expect(herald).toEqual({
    title: pushAt(2).rushes[0]?.name,
    text: "They come from the north-east, the south and the west",
  });
  expect(seen({ rushes: 2 }).herald.title).toBe(pushAt(2).rushes[1]?.name);
});

test("the sign of a side points there from where the player looks", () => {
  expect(seen({ bearings: [Bearing.east] }).sides[0]?.turn).toBeCloseTo(QUARTER);
  // Somebody who looks to the west has the north on their right.
  expect(seen({ bearings: [Bearing.north] }, { yaw: QUARTER }).sides[0]?.turn).toBeCloseTo(QUARTER);
});

test("it is told how long the quiet lasts, as long as another rush follows", () => {
  expect(seen({ rushAt: 40 }).secondsToRush).toBe(40);
  expect(seen({ rushAt: 0 }).secondsToRush).toBeNull();
});

test("on the march it is told where to go, and that there is something to fetch on the way", () => {
  const march = { phase: StandPhase.march, rushes: 0 };
  expect(seen(march).herald.text).toBe("Get to the Market Square");
  const drop = { place: [0, 0, 0] as const, landsAt: 0 };
  expect(seen({ ...march, drop }).herald.text).toContain("Supplies");
});

test("only a friend who is down and near can be helped up", () => {
  const defenders = [defender(SELF), { ...defender(FRIEND), fate: Fate.down, until: 30 }];
  expect(seen({ defenders }, { friend: [1, 0, 1] }).patient).toMatchObject({ name: "Nora", seconds: 30 });
  expect(seen({ defenders }, { friend: [5, 0, 0] }).patient).toBeNull();
  expect(seen({}, { friend: [1, 0, 1] }).patient).toBeNull();
});

test("nobody helps themselves up", () => {
  const defenders = [{ ...defender(SELF), fate: Fate.down }, defender(FRIEND)];
  expect(seen({ defenders }, { friend: [1, 0, 1] })).toMatchObject({ patient: null, isDown: true });
  expect(seen({}).isDown).toBe(false);
});

function seen(changes: Partial<StandState>, { yaw = 0, friend = [0, 0, 0] as Position } = {}): HudStand {
  return hudStand(
    { ...QUIET, ...changes },
    {
      playerId: SELF,
      position: "Market Square",
      ...{ tools: null, device: null },
      feet: [0, 0, 0],
      yaw,
      poses: [
        { id: SELF, feet: [0, 0, 0] },
        { id: FRIEND, feet: friend },
      ],
      roster: new Map([
        [SELF, entry(SELF, "Tom")],
        [FRIEND, entry(FRIEND, "Nora")],
      ]),
      secondsUntil: (tick) => tick,
    },
  );
}

function defender(playerId: number): Defender {
  return { playerId, fate: Fate.up, until: 0, revival: 0, hasHope: false };
}

function entry(id: number, name: string): RosterEntry {
  return { id, name, team: Team.allies, trade: Trade.rifleman, isBot: false };
}
