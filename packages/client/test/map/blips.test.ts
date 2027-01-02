import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { Trade } from "@rookmarch/shared/combat/loadouts";
import { Hour } from "@rookmarch/shared/maps/hour";
import type { PlayerPose, TankPose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { parkedTank } from "@rookmarch/shared/vehicles/tank";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { enemiesOf } from "#/map/blips.ts";
import type { Roster } from "#/play/cast.ts";
import { NOTHING_SHOWN } from "#/play/scenery.ts";

const ROSTER: Roster = new Map(
  [1, 2].map((id) => [id, { id, name: `Bot ${id}`, team: Team.axis, trade: Trade.rifleman, isBot: true }]),
);

function pose(id: number, isLit: boolean): PlayerPose {
  return {
    ...{ id, feet: [50 + id, 20, 50], yaw: 0, pitch: 0, lean: 0, weapon: Weapon.gewehr43, isLit, isAlive: true },
    ...{
      isCrouched: false,
      isProne: false,
      isAiming: false,
      isParachuting: false,
      isReloading: false,
      isMarked: false,
      isDown: false,
    },
    ...{ isClimbing: false, isSwimming: false },
  };
}

/** From how far a soldier and the tank that another one drives are noticed. */
function reaches(hour: Hour, isLit: boolean): number[] {
  const parked = parkedTank([80, 20, 50], 0, { kind: TankKind.medium, make: Team.axis });
  const tank: TankPose = {
    ...parked,
    id: 0,
    team: Team.axis,
    driverId: 2,
    gunnerId: null,
    isFused: false,
    health: 900,
  };
  const scenery = { ...NOTHING_SHOWN, poses: [pose(1, isLit), pose(2, isLit)], tanks: [tank] };
  return enemiesOf(scenery, ROSTER, { team: Team.allies, hour }).map(({ quarry }) => quarry.reach);
}

describe("enemies on the map", () => {
  it("are noticed from much nearer by night, unless they carry a light", () => {
    const [soldier = 0, tank = 0] = reaches(Hour.day, false);
    expect(reaches(Hour.day, true)).toEqual([soldier, tank]);
    for (const [index, reach] of reaches(Hour.night, false).entries()) {
      expect(reach).toBeLessThan([soldier, tank][index] ?? 0);
    }
    for (const [index, reach] of reaches(Hour.night, true).entries()) {
      expect(reach).toBeGreaterThan([soldier, tank][index] ?? 0);
    }
  });
});
