import { DeviceKind } from "@rookmarch/shared/last-stand/devices";
import { positionOn } from "@rookmarch/shared/last-stand/positions";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { bringToGoal, choose, goalOf, goTo, PREPARATION, PUSH, pass, standWith, unharmed } from "./scene.ts";

const [X, Z] = positionOn(MapId.mortain, 0).at;

describe("the march to the next position", () => {
  it("lets those prepare for longer who are quick to get to the next position", () => {
    const scene = standWith(2);
    const { battle, stand } = scene;
    goTo(scene, 1);
    pass(battle, PUSH, unharmed(scene));
    choose(scene);
    const { endsAt, position } = stand.state;
    expect(stand.state.phase).toBe(StandPhase.march);
    pass(battle, 10, unharmed(scene));
    bringToGoal(scene);
    pass(battle, 0.1, unharmed(scene));
    expect(stand.state).toMatchObject({ phase: StandPhase.preparation, position, push: 2, rushes: 0 });
    expect(stand.state.endsAt).toBe(endsAt + PREPARATION * TICKS_PER_SECOND);
  });

  it("goes on without those who are late, and is lost if nobody gets there", () => {
    const scene = standWith(1);
    const { battle, stand } = scene;
    goTo(scene, 1);
    pass(battle, PUSH, unharmed(scene));
    pass(battle, choose(scene), unharmed(scene));
    expect(stand.state).toMatchObject({ phase: StandPhase.preparation, push: 2 });
    pass(battle, PREPARATION + 21, unharmed(scene));
    expect(stand.state.phase).toBe(StandPhase.lost);
  });

  it("gives chase on the march, from behind more than from ahead", () => {
    const scene = standWith(4);
    const { battle, stand } = scene;
    goTo(scene, 1);
    pass(battle, PUSH, unharmed(scene));
    choose(scene);
    const before = new Set(stand.poses.map(({ id }) => id));
    const [goalX, goalZ] = goalOf(scene).at;
    const sides: boolean[] = [];
    pass(battle, 30, () => {
      unharmed(scene)();
      for (const { id, feet } of stand.poses) {
        if (!before.has(id)) {
          before.add(id);
          sides.push((feet[0] - X) * (goalX - X) + (feet[2] - Z) * (goalZ - Z) < 0);
        }
      }
    });
    expect(sides.length).toBeGreaterThan(5);
    expect(sides).toContain(false);
    expect(sides).toContain(true);
  });

  it("leaves behind what stands at the last position", () => {
    const scene = standWith(1);
    const { battle, stand, people } = scene;
    const [fighter] = people;
    const [x, y, z] = fighter?.soldier.body.feet ?? [0, 0, 0];
    if (fighter !== undefined) {
      stand.build(fighter, { kind: DeviceKind.machineGun, place: [x, y, z - 2], yaw: 0 });
    }
    expect(battle.vehicles.guns).toHaveLength(1);
    goTo(scene, 2);
    expect(stand.state.devices).toEqual([]);
    expect(battle.vehicles.guns).toHaveLength(0);
  });
});
