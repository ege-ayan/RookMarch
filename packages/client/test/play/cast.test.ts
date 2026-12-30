import { Trade } from "@rookmarch/shared/combat/loadouts";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { impostorNames } from "#/play/cast.ts";

const EGE: RosterEntry = { id: 1, name: "Ege", team: Team.allies, trade: Trade.rifleman, isBot: false };
const ADA = { ...EGE, id: 2, name: "Ada" };
const IMPOSTOR: ZombiePose = {
  ...{ id: 7, kind: ZombieKind.impostor, action: ZombieAction.plead, feet: [4, 0, 0], yaw: 0 },
  ...{ hasHelmet: false, hasLegs: true, afflictions: 0 },
};

function namesOver(zombie: ZombiePose, people: readonly RosterEntry[]): string[] {
  const roster = new Map(people.map((person) => [person.id, person]));
  return impostorNames([zombie], { roster, viewerId: EGE.id, eyes: [0, 1.6, 0] }).map(({ name }) => name);
}

describe("an impostor", () => {
  it("goes by the name of a friend", () => {
    expect(namesOver(IMPOSTOR, [EGE, ADA])).toEqual(["Ada"]);
  });

  it("goes by the name of whoever has no friends", () => {
    expect(namesOver(IMPOSTOR, [EGE])).toEqual(["Ege"]);
  });

  it("has no name any more once it has got up", () => {
    expect(namesOver({ ...IMPOSTOR, action: ZombieAction.walk }, [EGE, ADA])).toEqual([]);
  });
});
