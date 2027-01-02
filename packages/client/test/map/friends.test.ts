import { Hour } from "@rookmarch/shared/maps/hour";
import { buildStage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BASE_POINT, baseOf } from "@rookmarch/shared/spawn-points";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { FREE_ZONE } from "@rookmarch/shared/zones";
import { describe, expect, it } from "vitest";

import { type Blip, enemiesOf, friendsOf, type Self, Side, seenEnemies, selfOn, watchersOf } from "#/map/blips.ts";
import { Lookout } from "#/map/lookout.ts";
import { NOTHING_SHOWN } from "#/play/scenery.ts";
import { spawnChoices } from "#/play/spawn-choices.ts";
import { Holder } from "#/scene/zones/holder.ts";

import { person, rosterOf, shownPlane, shownTank, standing } from "../fixtures/shown.ts";

const HERE: Position = [10, 5, 10];
const SELF: Self = { id: 1, team: Team.allies, eyes: HERE, yaw: 0, pitch: 0, isAlive: true };
const ROSTER = rosterOf(
  person(1, "Ege"),
  person(2, "Ada"),
  person(3, "Bot", { isBot: true }),
  person(4, "Foe", { team: Team.axis }),
);
const told = (blips: readonly Blip[]) => blips.map(({ side, name }) => [side, name]);

describe("friends on the map", () => {
  it("have a name only if they are people", () => {
    const poses = [standing(1, HERE), standing(2, HERE), standing(3, HERE), standing(4, HERE)];
    expect(told(friendsOf({ ...NOTHING_SHOWN, poses }, ROSTER, SELF))).toEqual([
      [Side.person, "Ada"],
      [Side.friend, null],
    ]);
  });

  it("are shown as what they sit in, and the vehicles that wait for somebody too", () => {
    const scenery = {
      ...NOTHING_SHOWN,
      poses: [standing(2, HERE), standing(3, HERE)],
      tanks: [
        shownTank(1, HERE, { driverId: 2, gunnerId: 3 }),
        shownTank(2, HERE, { team: null }),
        shownTank(3, HERE, { team: Team.axis }),
        shownTank(4, HERE, { health: 0 }),
        shownTank(5, HERE, { driverId: 1 }),
      ],
      planes: [shownPlane(1, HERE), shownPlane(2, HERE, { pilotId: 1 }), shownPlane(3, HERE, { team: Team.axis })],
    };
    expect(told(friendsOf(scenery, ROSTER, SELF))).toEqual([
      [Side.person, "Ada"],
      [Side.nobody, null],
      [Side.friend, null],
    ]);
  });
});

describe("the player on the map", () => {
  it("is where they are, or where their vehicle is, and nowhere while they are dead", () => {
    const there: Position = [90, 5, 90];
    expect(selfOn(NOTHING_SHOWN, SELF)).toMatchObject({ place: HERE, model: null });
    const inTank = { ...NOTHING_SHOWN, tanks: [shownTank(1, there, { driverId: 1 })] };
    expect(selfOn(inTank, SELF)?.place).toEqual(there);
    const inPlane = { ...NOTHING_SHOWN, planes: [shownPlane(1, there, { pilotId: 1 })] };
    expect(selfOn(inPlane, SELF)?.place).toEqual(there);
    expect(selfOn(inTank, { ...SELF, isAlive: false })).toBeNull();
  });
});

describe("whoever looks out", () => {
  it("does so from as high as they hold their head", () => {
    const eyesOf = (change: Parameters<typeof standing>[2]) =>
      watchersOf({ ...NOTHING_SHOWN, poses: [standing(2, HERE, change)] }, ROSTER, { ...SELF, isAlive: false })[0]
        ?.eyes[1];
    const heights = [{}, { isCrouched: true }, { isCrouched: true, isProne: true }].map(eyesOf);
    expect(heights).toEqual(heights.toSorted((one = 0, other = 0) => other - one));
    expect(new Set(heights).size).toBe(3);
  });

  it("is everybody alive on the team, out of their hatch in a tank", () => {
    const poses = [standing(2, HERE), standing(3, HERE, { isAlive: false }), standing(4, HERE)];
    const watchers = watchersOf(
      { ...NOTHING_SHOWN, poses, tanks: [shownTank(1, HERE, { gunnerId: 2 })] },
      ROSTER,
      SELF,
    );
    expect(watchers.map(({ eyes }) => eyes[1])).toEqual([5, 8]);
  });
});

describe("enemies", () => {
  it("are on the map once somebody has seen them or a sniper has marked them", () => {
    const seen = (isMarked: boolean) => {
      const poses = [standing(4, HERE, { isMarked, isProne: true, isCrouched: true })];
      const planes = [shownPlane(1, HERE, { team: Team.axis })];
      const scenery = { ...NOTHING_SHOWN, poses, planes };
      const enemies = enemiesOf(scenery, ROSTER, { team: Team.allies, hour: Hour.day });
      expect(enemies).toHaveLength(2);
      return seenEnemies(enemies, scenery, new Lookout(buildStage(VILLAGE).world), 0);
    };
    expect(seen(false)).toEqual([]);
    expect(seen(true)).toMatchObject([{ side: Side.enemy, freshness: 1, model: null }]);
  });
});

describe("the places to come in", () => {
  const { map } = buildStage(VILLAGE);

  it("are the base and whatever the team holds", () => {
    const held = { flag: Team.allies, raised: 1, isHeld: true, isContested: false };
    const zones = map.zones.map((_, index) => (index === 0 ? held : FREE_ZONE));
    const strongholds = map.strongholds.map(() => FREE_ZONE);
    const points = spawnChoices(
      map,
      { zones, strongholds },
      { team: Team.allies, open: [BASE_POINT, 1], chosen: BASE_POINT },
    );
    expect(points[0]).toMatchObject({ name: "Base", isOpen: true, isChosen: true });
    expect(points[1]).toMatchObject({ name: "A", isOpen: true, isChosen: false, holder: Holder.friends });
    expect(points[2]).toMatchObject({ name: "B", isOpen: false, holder: Holder.nobody });
    expect(baseOf(map, Team.allies)).not.toEqual(baseOf(map, Team.axis));
  });
});
