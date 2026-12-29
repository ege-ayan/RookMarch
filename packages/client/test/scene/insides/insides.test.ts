import { TEAMS } from "@rookmarch/shared/team";
import { PLANE_KINDS } from "@rookmarch/shared/vehicles/plane-kinds";
import { organsOf } from "@rookmarch/shared/vehicles/tank-insides";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { Box3, Color, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import type { InsideModel } from "#/scene/insides/inside.ts";
import { LAUNCHER_INSIDES } from "#/scene/insides/launcher-insides.ts";
import { openedTank } from "#/scene/insides/open-tank.ts";
import { openedWeapon } from "#/scene/insides/open-weapon.ts";
import { type Opened, OpenedView } from "#/scene/insides/opened.ts";
import { pieceGeometry } from "#/scene/insides/piece.ts";
import { openedPlane } from "#/scene/insides/plane-insides.ts";
import { GUN_PLANS } from "#/scene/insides/weapon-plans.ts";
import { xrayLight } from "#/scene/insides/xray-materials.ts";
import { TANK_VOXEL_METRES } from "#/scene/tanks/tank-parts.ts";

const TANKS = Object.values(TankKind).flatMap((kind) => TEAMS.map((make) => ({ kind, make })));
const PLANES = PLANE_KINDS.flatMap((kind) => TEAMS.map((make) => ({ kind, make })));

describe("what is inside", () => {
  it.each(TANKS)("a vehicle $kind of $make can be drawn", (type) => {
    expect(partsOf(openedTank(type))).toBeGreaterThan(5);
  });

  it.each(PLANES)("an aircraft $kind of $make can be drawn", (type) => {
    expect(partsOf(openedPlane(type))).toBeGreaterThan(5);
  });

  it.each([...GUN_PLANS.keys(), ...LAUNCHER_INSIDES.keys()])("a weapon %s can be drawn", (weapon) => {
    const build = openedWeapon(weapon);
    expect(build === null ? 0 : partsOf(build())).toBeGreaterThan(2);
  });

  it.each(TANKS.filter(({ kind }) => kind !== TankKind.car))("a tank $kind of $make is hit where it shows", (type) => {
    const { insides } = openedTank(type);
    for (const { organ, box, isInTurret } of organsOf(type)) {
      const where = new Box3(new Vector3(...box.from), new Vector3(...box.to));
      const drawn = insides
        .filter((one) => one.organ === organ && (one.isInTurret ?? false) === isInTurret)
        .map((one) => boundsOf(one).intersect(where).getSize(new Vector3()));
      const room = where.getSize(new Vector3());
      // It fills at least a third of every side of the box that a shell hits.
      const isThere = drawn.some(({ x, y, z }) => x > room.x / 3 && y > room.y / 3 && z > room.z / 3);
      expect(isThere, `organ ${organ}`).toBe(true);
    }
  });
});

function partsOf(opened: Opened): number {
  const view = new OpenedView(opened, xrayLight(new Color("white")), null);
  view.dispose();
  return view.parts.length;
}

/** In metres. */
function boundsOf({ pieces }: InsideModel): Box3 {
  const geometry = pieceGeometry(pieces).scale(TANK_VOXEL_METRES, TANK_VOXEL_METRES, TANK_VOXEL_METRES);
  geometry.computeBoundingBox();
  return geometry.boundingBox ?? new Box3();
}
