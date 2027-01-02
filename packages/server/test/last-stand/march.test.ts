import { DeviceKind } from "@rookmarch/shared/last-stand/devices";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import type { Position } from "@rookmarch/shared/movement/collision";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { bringToGoal, choose, goalOf, goTo, PREPARATION, PUSH, pass, shoot, standWith, unharmed } from "./scene.ts";

/** How near to the supplies those get up who guard them. */
const GUARDED_METRES = 16;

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
    const { battle, stand, people } = scene;
    goTo(scene, 1);
    pass(battle, PUSH, unharmed(scene));
    const here = goalOf(scene).at;
    const march = choose(scene);
    const goal = goalOf(scene).at;
    const [x, , z] = people[0]?.soldier.body.feet ?? [0, 0, 0];
    const comesFromBehind = ([toX, , toZ]: Position): boolean => {
      return (toX - x) * (goal[0] - here[0]) + (toZ - z) * (goal[1] - here[1]) < 0;
    };
    // Nobody gives chase while enough of the last push are still up.
    for (const { id } of stand.targets) {
      shoot(battle, 0, id);
    }
    const sides: boolean[] = [];
    pass(battle, march - 1, () => {
      unharmed(scene)();
      const { drop } = stand.state;
      for (const { id, feet } of stand.targets) {
        // Those who guard the supplies lie in wait there, whoever comes.
        const isGuard = drop !== null && Math.hypot(feet[0] - drop.place[0], feet[2] - drop.place[2]) < GUARDED_METRES;
        if (!isGuard) {
          sides.push(comesFromBehind(feet));
        }
        shoot(battle, 0, id);
      }
    });
    const behind = sides.filter((isBehind) => isBehind).length;
    expect(sides.length).toBeGreaterThan(30);
    expect(behind).toBeGreaterThan(sides.length - behind);
    expect(sides).toContain(false);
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
