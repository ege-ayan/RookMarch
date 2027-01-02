import { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";
import { Team } from "@rookmarch/shared/team";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { expect, it } from "vitest";

import { Battery } from "#/match/battery.ts";

it("a gun never gets the id of one that was taken down just now, and ids fit into a byte", () => {
  const battery = new Battery(buildStage(mapOf(MapId.mortain)));
  const fromMap = battery.poses.map(({ id }) => id);
  const ids: number[] = [];
  for (let turn = 0; turn < 600; turn += 1) {
    const id = battery.setUp(GunKind.machineGun, Team.allies, { place: [0, 30, 0], yaw: 0 });
    expect(ids.slice(-100)).not.toContain(id);
    expect(fromMap).not.toContain(id);
    expect(id).toBeLessThan(256);
    battery.takeDown(id);
    expect(battery.has(id)).toBe(false);
    ids.push(id);
  }
});
