import { positionOn } from "@rookmarch/shared/last-stand/positions";
import { pushAt } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { MapId } from "@rookmarch/shared/maps/game-map";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { describe, expect, it } from "vitest";

import { bringTo, goTo, MARCH, PREPARATION, PUSH, pass, standWith, unharmed } from "./scene.ts";

const [X, Z] = positionOn(MapId.mortain, 0).at;

describe("the march to the next position", () => {
  it("lets those prepare for longer who are quick to get to the next position", () => {
    const scene = standWith(2);
    const { battle, stand } = scene;
    goTo(scene, 0);
    pass(battle, PUSH, unharmed(scene));
    const { endsAt } = stand.state;
    expect(stand.state.phase).toBe(StandPhase.march);
    pass(battle, 10, unharmed(scene));
    bringTo(scene, 1);
    pass(battle, 0.1, unharmed(scene));
    expect(stand.state).toMatchObject({ phase: StandPhase.preparation, leg: 1, rushes: 0 });
    expect(stand.state.endsAt).toBe(endsAt + PREPARATION * TICKS_PER_SECOND);
  });

  it("goes on without those who are late, and is lost if nobody gets there", () => {
    const scene = standWith(1);
    const { battle, stand } = scene;
    goTo(scene, 0);
    pass(battle, PUSH + MARCH, unharmed(scene));
    expect(stand.state).toMatchObject({ phase: StandPhase.preparation, leg: 1 });
    pass(battle, PREPARATION + 21, unharmed(scene));
    expect(stand.state.phase).toBe(StandPhase.lost);
  });

  it("gives chase on the march, from behind more than from ahead", () => {
    const scene = standWith(4);
    const { battle, stand } = scene;
    goTo(scene, 0);
    pass(battle, PUSH, unharmed(scene));
    const before = new Set(stand.poses.map(({ id }) => id));
    const [goalX, goalZ] = positionOn(MapId.mortain, 1).at;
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

  it("ends at dawn once the last position has held", () => {
    const scene = standWith(2);
    goTo(scene, 1);
    expect(scene.stand.state).toMatchObject({ phase: StandPhase.push, push: 2, leg: 1 });
    pass(scene.battle, pushAt(2).ticks / TICKS_PER_SECOND, unharmed(scene));
    expect(scene.stand.state.phase).toBe(StandPhase.dawn);
    expect(scene.stand.poses).toHaveLength(0);
  });
});
