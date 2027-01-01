import { CLARITY, Hour } from "@rookmarch/shared/maps/hour";
import { NO_VEHICLES } from "@rookmarch/shared/protocol/poses";
import { Team } from "@rookmarch/shared/team";
import { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { describe, expect, it } from "vitest";

import { Attention, type Surroundings } from "#/bots/attention.ts";
import type { Person } from "#/bots/scene.ts";

const SIGHT = 60;
const STILL: Pick<Person, "velocity" | "isCrouched" | "isProne" | "isSwimming"> = {
  velocity: [0, 0, 0],
  isCrouched: false,
  isProne: false,
  isSwimming: false,
};

/** Whether a bot notices an enemy so far in front of it. */
function notices(metres: number, hour: Hour, isLit: boolean, isProne = false): boolean {
  const enemy: Person = { id: 2, team: Team.axis, feet: [100, 5, 200 - metres], ...STILL, isLit, isProne };
  const scene: Surroundings = {
    ...{ tick: 0, world: new VoxelWorld(), people: [enemy], vehicles: NO_VEHICLES, clarity: CLARITY[hour] },
    ...{ lit: new Set(), isSmokeBetween: () => false },
  };
  const attention = new Attention(SIGHT);
  attention.look(scene, { team: Team.allies, eyes: [100, 6.6, 200], look: { yaw: 0, pitch: 0 } });
  return attention.target?.id === enemy.id;
}

describe("the eyes of a bot", () => {
  it("see as far as they can by day, whoever carries a light", () => {
    expect(notices(50, Hour.day, false)).toBe(true);
    expect(notices(70, Hour.day, true)).toBe(false);
  });

  it("find nobody far away in the dark, but a light from further off than by day", () => {
    expect(notices(15, Hour.night, false)).toBe(true);
    expect(notices(50, Hour.night, false)).toBe(false);
    expect(notices(70, Hour.night, true)).toBe(true);
  });

  it("pass over whoever lies on the ground, unless they are near", () => {
    expect(notices(50, Hour.day, false, true)).toBe(false);
    expect(notices(30, Hour.day, false, true)).toBe(true);
  });
});
