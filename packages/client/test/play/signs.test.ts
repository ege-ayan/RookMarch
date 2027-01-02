import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { freshSoldier } from "@rookmarch/shared/combat/soldier";
import type { Position } from "@rookmarch/shared/movement/collision";
import { CrateKind, type CratePose } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { Material } from "@rookmarch/shared/world/material";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Beacons, beaconSigns, pointedAt } from "#/play/beacons.ts";
import {
  droppedSigns,
  marksOnEnemies,
  shownGuns,
  shownSelf,
  shownSoldiers,
  shownTanks,
  supplySigns,
} from "#/play/cast.ts";
import { NOTHING_SHOWN, riddenBy } from "#/play/scenery.ts";
import { TankSprings } from "#/scene/tanks/tank-springs.ts";
import { Holder } from "#/scene/zones/holder.ts";

import { person, rosterOf, shownGun, shownPlane, shownTank, standing } from "../fixtures/shown.ts";

const ORIGIN: Position = [0, 0, 0];
const ROSTER = rosterOf(person(1, "Ege"), person(2, "Ada"), person(3, "Bot", { isBot: true }));
const VIEWER = { id: 1, team: Team.allies, look: { yaw: 0.2, pitch: 0.1 } };

describe("the soldiers that are seen", () => {
  const seen = (scenery: Partial<typeof NOTHING_SHOWN>) =>
    shownSoldiers({ ...NOTHING_SHOWN, ...scenery }, ROSTER, { springs: new TankSprings(), areWeaponsDropped: true });

  it("have their weapon in their hands until they fall", () => {
    expect(seen({ poses: [standing(2, ORIGIN)] })).toMatchObject([{ weapon: Weapon.garand, isCarried: false }]);
    expect(seen({ poses: [standing(2, ORIGIN, { isAlive: false })] })).toMatchObject([{ weapon: null }]);
  });

  it("are shut in as pilots and drivers of tanks, and not in a car or as gunners", () => {
    const poses = [standing(2, ORIGIN)];
    expect(seen({ poses, planes: [shownPlane(5, ORIGIN, { pilotId: 2 })] })).toEqual([]);
    expect(seen({ poses, tanks: [shownTank(5, ORIGIN, { driverId: 2 })] })).toEqual([]);
    const car = shownTank(5, ORIGIN, { driverId: 2, kind: TankKind.car });
    expect(seen({ poses, tanks: [car] })).toMatchObject([{ weapon: null, isCarried: true }]);
    expect(seen({ poses, tanks: [shownTank(5, ORIGIN, { gunnerId: 2 })] })).toMatchObject([
      { weapon: null, isCarried: true },
    ]);
  });

  it("stand still behind a fixed gun", () => {
    const poses = [standing(2, ORIGIN, { isProne: true })];
    const [gunner] = seen({ poses, guns: [shownGun(5, ORIGIN, { gunnerId: 2 })] });
    expect(gunner).toMatchObject({ weapon: null, isCarried: false, pose: { isProne: false, isAiming: true } });
  });

  it("include the player, with their feet under their eyes", () => {
    const soldier = freshSoldier(ORIGIN, PRESETS[Trade.rifleman][Team.allies]);
    const self = shownSelf(soldier, [3, 1.62, 4], VIEWER, true);
    expect(self.pose).toMatchObject({ id: 1, isAiming: true, yaw: 0.2 });
    expect(self.pose.feet[1]).toBeCloseTo(0);
  });
});

describe("the guns of vehicles", () => {
  const scenery = {
    ...NOTHING_SHOWN,
    poses: [standing(2, ORIGIN, { yaw: 1 })],
    tanks: [shownTank(5, ORIGIN, { gunnerId: 2 }), shownTank(6, ORIGIN, { gunnerId: 1 }), shownTank(7, ORIGIN)],
    guns: [shownGun(8, ORIGIN, { gunnerId: 1 }), shownGun(9, ORIGIN)],
  };

  it("point where their gunner looks, and the player's own without any delay", () => {
    const gunners = shownTanks(scenery, VIEWER, null).map(({ gunner }) => gunner?.yaw);
    expect(gunners).toEqual([1, 0.2, undefined]);
    expect(shownGuns(scenery, VIEWER).map(({ gunner }) => gunner?.yaw)).toEqual([0.2, undefined]);
  });

  it("leave out the tank through whose sight the player looks", () => {
    expect(shownTanks(scenery, VIEWER, 6).map(({ pose }) => pose.id)).toEqual([5, 7]);
  });

  it("tell what somebody rides in", () => {
    const flown = { ...scenery, planes: [shownPlane(4, ORIGIN, { pilotId: 3 })] };
    expect(riddenBy(2, flown)).toMatchObject({ kind: TankKind.medium });
    expect(riddenBy(3, flown)).not.toBeNull();
    expect(riddenBy(9, flown)).toBeNull();
  });
});

describe("the signs in the picture", () => {
  const crate = (id: number, x: number, change: Partial<CratePose> = {}): CratePose => ({
    ...{ id, kind: CrateKind.ammunition, team: Team.allies, place: [x, 0, 0] },
    ...change,
  });

  it("hang over enemies on foot whom a sniper has marked", () => {
    const poses = [
      standing(4, ORIGIN, { isMarked: true }),
      standing(5, ORIGIN),
      standing(6, ORIGIN, { isMarked: true }),
    ];
    const tanks = [shownTank(1, ORIGIN, { driverId: 6 })];
    expect(marksOnEnemies({ ...NOTHING_SHOWN, poses, tanks }).map(({ id }) => id)).toEqual([4]);
  });

  it("lead to the two nearest boxes of the own team, but to no mine", () => {
    const crates = [
      crate(1, 60),
      crate(2, 20, { kind: CrateKind.medicine }),
      crate(3, 30),
      crate(4, 10, { team: Team.axis }),
      crate(5, 12, { kind: CrateKind.mine }),
      crate(6, 1),
    ];
    expect(supplySigns(crates, Team.allies, ORIGIN).map(({ name }) => name)).toEqual([
      "Medicine 20 m",
      "Ammunition 30 m",
    ]);
  });

  it("name the nearest weapons on the ground", () => {
    const weapons = [8, 2, 4, 6, 20].map((x) => ({ weapon: Weapon.garand, place: [x, 0, 0] as const, yaw: 0 }));
    const signs = droppedSigns(weapons, ORIGIN);
    expect(signs.map(({ place }) => place[0])).toEqual([2, 4, 6]);
    expect(signs[0]?.name).toBe("M1 Garand");
  });
});

describe("what people point out", () => {
  const world = new VoxelWorld();
  world.fill({ from: [0, 0, 0], to: [200, 10, 200] }, Material.soil);

  it("is the block that they look at, and nothing in the sky", () => {
    const eyes: Position = [50, 7, 50];
    expect(pointedAt(world, { eyes, yaw: 0, pitch: -Math.PI / 2 })?.[1]).toBeCloseTo(5.1);
    expect(pointedAt(world, { eyes, yaw: 0, pitch: 1 })).toBeNull();
  });

  it("is seen for a while, and only the last of each", () => {
    const beacons = new Beacons();
    beacons.hear({ playerId: 2, place: [1, 0, 0] }, 0);
    beacons.hear({ playerId: 2, place: [2, 0, 0] }, 1000);
    expect(beacons.shown(1000)).toEqual([{ playerId: 2, place: [2, 0, 0], age: 0 }]);
    expect(beacons.shown(60_000)).toEqual([]);
    beacons.hear({ playerId: 2, place: [1, 0, 0] }, 0);
    beacons.forget();
    expect(beacons.shown(0)).toEqual([]);
  });

  it("is told with who it was, in which zone, and how far that is", () => {
    const zone = {
      ...{
        name: "A",
        kind: null,
        place: [30, 0, 0] as const,
        border: [],
        holder: Holder.nobody,
        flag: null,
        raised: 0,
        isContested: false,
      },
    };
    const shown = [
      { playerId: 2, place: [30, 0, 0] as const, age: 0 },
      { playerId: 9, place: [0, 0, 80] as const, age: 0 },
    ];
    const signs = beaconSigns(shown, { roster: ROSTER, zones: [zone], eyes: ORIGIN });
    expect(signs.map(({ name }) => name)).toEqual(["Ada: A 30 m", "Someone: 80 m"]);
  });
});
