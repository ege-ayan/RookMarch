import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { Trade } from "@rookmarch/shared/combat/loadouts";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { friendsNames, shownSoldiers } from "#/play/cast.ts";
import { NOTHING_SHOWN } from "#/play/scenery.ts";
import { TankSprings } from "#/scene/tanks/tank-springs.ts";

const EGE: RosterEntry = { id: 1, name: "Ege", team: Team.allies, trade: Trade.rifleman, isBot: false };
const ADA: RosterEntry = { ...EGE, id: 2, name: "Ada" };

function standing(id: number, feet: Position): PlayerPose {
  return {
    ...{ id, feet, yaw: 0, pitch: 0, lean: 0, weapon: Weapon.garand },
    ...{ isAlive: true, isCrouched: false, isProne: false, isAiming: false, isReloading: false, isParachuting: false },
    ...{ isMarked: false, isDown: false, isClimbing: false, isLit: false, isSwimming: false },
  };
}

/** What Ege reads over somebody who stands that many metres away. */
function namesOver(other: RosterEntry, metres: number): string[] {
  const roster = new Map([EGE, other].map((entry) => [entry.id, entry]));
  const scenery = { ...NOTHING_SHOWN, poses: [standing(other.id, [metres, 0, 0])] };
  const soldiers = shownSoldiers(scenery, roster, { springs: new TankSprings(), areWeaponsDropped: true });
  return friendsNames(scenery, soldiers, { roster, viewerId: EGE.id, eyes: [0, 1.6, 0] }).map(({ name }) => name);
}

describe("the names over soldiers", () => {
  it("lead to friends from everywhere, and tell how far away they are", () => {
    expect(namesOver(ADA, 10)).toEqual(["Ada"]);
    expect(namesOver(ADA, 200)).toEqual(["Ada 200 m"]);
  });

  it("show bots only from nearby", () => {
    const bot = { ...ADA, isBot: true };
    expect(namesOver(bot, 10)).toEqual(["Ada"]);
    expect(namesOver(bot, 200)).toEqual([]);
  });

  it("do not give enemies away", () => {
    expect(namesOver({ ...ADA, team: Team.axis }, 10)).toEqual([]);
  });
});
