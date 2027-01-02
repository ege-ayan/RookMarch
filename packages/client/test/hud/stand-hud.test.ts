import { Trade } from "@rookmarch/shared/combat/loadouts";
import { Bearing } from "@rookmarch/shared/last-stand/bearing";
import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { Find, NO_FINDS, withFind } from "@rookmarch/shared/last-stand/finds";
import { RushKind } from "@rookmarch/shared/last-stand/pushes";
import { type Defender, StandPhase, type StandState } from "@rookmarch/shared/last-stand/stand-state";
import { MapId } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate } from "@rookmarch/shared/night/night-state";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { expect, test } from "vitest";

import { choiceOf, findOf, type HudStand, hudStand } from "#/hud/stand-hud-state.ts";

const SELF = 1;
const FRIEND = 2;
const QUARTER = Math.PI / 2;

const QUIET: StandState = {
  ...{ phase: StandPhase.push, push: 2, held: 1, endsAt: 100, overrun: 0, rushes: 1, rushAt: 40, drop: null },
  ...{ position: 0, condition: Condition.none, choices: [], rush: RushKind.radio },
  ...{ parts: 4, caches: [], devices: [] },
  bearings: [Bearing.north],
  defenders: [defender(SELF), defender(FRIEND)],
};

test("the announcement of a push tells every side that the dead come from", () => {
  const { herald } = seen({ bearings: [Bearing.northEast, Bearing.south, Bearing.west] });
  expect(herald).toEqual({
    title: "Voices on the radio",
    text: "They come from the north-east, the south and the west",
  });
});

test("nobody is told from where they come while the radio is silent", () => {
  const silence = { bearings: [], condition: Condition.silence };
  expect(seen(silence)).toMatchObject({ sides: [], condition: { name: "Radio silence" } });
  expect(seen(silence).herald.text).toBe("They could come from anywhere");
  expect(seen({ ...silence, phase: StandPhase.preparation }).herald.text).toContain("Nobody knows");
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

test("a crossroads tells what waits where, and who wants to go there", () => {
  const { choices, herald } = seen({
    phase: StandPhase.crossroads,
    push: 3,
    choices: [
      { goal: 1, condition: Condition.fog, boxes: 3 },
      { goal: null, condition: Condition.none, boxes: 0 },
    ],
    defenders: [
      { ...defender(SELF), vote: 0 },
      { ...defender(FRIEND), vote: 0 },
    ],
  });
  expect(choices[0]).toMatchObject({ key: 4, name: "Chapel", boxes: 3, isOwn: true, isHarder: true });
  expect(choices[0]?.voters.map(({ name, isSelf }) => [name, isSelf])).toEqual([
    ["Tom", true],
    ["Nora", false],
  ]);
  expect(choices[0]?.road?.metres).toBe(143);
  expect(choices[1]).toMatchObject({ key: 5, road: null, voters: [], isOwn: false });
  expect(choices[0]?.condition.name).toBe("Fog");
  expect(herald.title).toBe("Night 1 has held");
});

test("only the keys of the choices stand for one", () => {
  const choices = [{ goal: 1, condition: Condition.none, boxes: 0 }];
  expect([1, 4, 5].map((key) => choiceOf(key, { choices }))).toEqual([null, 0, null]);
});

test("people take something before they are asked where to go", () => {
  const offer = withFind(withFind(NO_FINDS, Find.pliers), Find.boots);
  const crossroads = {
    phase: StandPhase.crossroads,
    choices: [{ goal: 1, condition: Condition.none, boxes: 0 }],
  };
  const before = seen({ ...crossroads, defenders: [{ ...defender(SELF), offer }, defender(FRIEND)] });
  expect(before.choices).toEqual([]);
  expect(before.offer.map(({ key, name }) => [key, name])).toEqual([
    [4, "Good boots"],
    [5, "Good pliers"],
  ]);
  expect([4, 5, 6].map((key) => findOf(key, offer))).toEqual([Find.boots, Find.pliers, null]);
  const finds = withFind(NO_FINDS, Find.boots);
  const after = seen({
    ...crossroads,
    defenders: [
      { ...defender(SELF), finds },
      { ...defender(FRIEND), offer },
    ],
  });
  expect(after).toMatchObject({ offer: [], finds: [{ name: "Good boots" }] });
  expect(after.choices).toHaveLength(1);
});

test("pushes are counted within their night", () => {
  expect(seen({ push: 3 })).toMatchObject({ night: 1, pushOfNight: 3 });
  expect(seen({ push: 4 })).toMatchObject({ night: 2, pushOfNight: 1 });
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

test("somebody who is down is told who could be there first, and which way that is", () => {
  const defenders = [{ ...defender(SELF), fate: Fate.down }, defender(FRIEND)];
  const { nearest } = seen({ defenders }, { friend: [12, 0, 0] });
  expect(nearest).toMatchObject({ name: "Nora", metres: 12 });
  expect(nearest?.turn).toBeCloseTo(QUARTER);
  const nobody = defenders.map((one) => ({ ...one, fate: Fate.down }));
  expect(seen({ defenders: nobody }).nearest).toBeNull();
});

function seen(changes: Partial<StandState>, { yaw = 0, friend = [0, 0, 0] as Position } = {}): HudStand {
  return hudStand(
    { ...QUIET, ...changes },
    {
      playerId: SELF,
      map: MapId.mortain,
      ...{ tools: null, device: null },
      feet: [0, 0, 0],
      place: [0, 0, 0],
      path: [0],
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
  return { playerId, fate: Fate.up, until: 0, revival: 0, hasHope: false, vote: null, finds: 0, offer: 0 };
}

function entry(id: number, name: string): RosterEntry {
  return { id, name, team: Team.allies, trade: Trade.rifleman, isBot: false };
}
