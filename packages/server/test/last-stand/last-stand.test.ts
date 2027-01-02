import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { positionOn } from "@rookmarch/shared/last-stand/positions";
import { crowdOf } from "@rookmarch/shared/last-stand/pushes";
import { StandPhase } from "@rookmarch/shared/last-stand/stand-state";
import { MapId } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Fate } from "@rookmarch/shared/night/night-state";
import { Team } from "@rookmarch/shared/team";
import { Material } from "@rookmarch/shared/world/material";
import { describe, expect, it } from "vitest";

import { CROSSROADS, goTo, PREPARATION, PUSH, pass, type Scene, shoot, standWith, strike, unharmed } from "./scene.ts";

const [X, Z] = positionOn(MapId.mortain, 0).at;

const FIRST_RUSH = { crowd: 0.55 };

function metresToNearest({ people }: Scene, place: Position): number {
  return Math.min(
    ...people.map(({ soldier }) => {
      const { feet } = soldier.body;
      return Math.hypot(place[0] - feet[0], place[2] - feet[2]);
    }),
  );
}

describe("a last stand", () => {
  it("leaves time to prepare behind sandbags, and then the dead come from where it was said", () => {
    const { battle, stand } = standWith(1);
    pass(battle, 1);
    expect(stand.state).toMatchObject({ phase: StandPhase.preparation, push: 1, overrun: 0 });
    expect(stand.state.bearings).toHaveLength(1);
    expect(battle.stage.world.changedChunks.length).toBeGreaterThan(0);
    const { world } = battle.stage;
    expect(world.materialAt((X + 3) * 2, 47, (Z - 9) * 2)).toBe(Material.sandbag);
    pass(battle, PREPARATION + 2);
    expect(stand.state).toMatchObject({ phase: StandPhase.push, push: 1 });
    expect(stand.targets.length).toBeGreaterThan(0);
  });

  it("lets nobody get up right beside people, and brings at least as many as there are people for", () => {
    const scene = standWith(4);
    const seen = new Set<number>();
    const firstSeen: number[] = [];
    pass(scene.battle, PREPARATION + 20, () => {
      unharmed(scene)();
      for (const { id, feet } of scene.stand.poses) {
        if (!seen.has(id)) {
          seen.add(id);
          firstSeen.push(metresToNearest(scene, feet));
        }
      }
    });
    expect(Math.min(...firstSeen)).toBeGreaterThan(15);
    expect(scene.stand.poses.length).toBeGreaterThanOrEqual(crowdOf(FIRST_RUSH, 4));
  });

  it("sends them all the way to people who stand still", () => {
    const { battle, stand, people } = standWith(1);
    pass(battle, PREPARATION + 60);
    expect(people[0]?.isDown === true || stand.state.phase === StandPhase.lost).toBe(true);
  });

  it("holds the position after the push, and brings back whoever has died", () => {
    const scene = standWith(2);
    const { battle, stand, people } = scene;
    pass(battle, 1);
    strike(battle, 1, FULL_HEALTH);
    expect(stand.state.defenders[1]).toMatchObject({ fate: Fate.down, hasHope: false });
    const alive = (): void => {
      people[0]?.getUp(FULL_HEALTH);
    };
    pass(battle, 46, alive);
    expect(stand.state.defenders[1]).toMatchObject({ fate: Fate.dead });
    pass(battle, PREPARATION + PUSH - 46, alive);
    expect(stand.state).toMatchObject({ phase: StandPhase.crossroads, push: 1 });
    expect(stand.state.defenders[1]).toMatchObject({ fate: Fate.up });
  });

  it("is lost once nobody is at the position for too long", () => {
    const scene = standWith(1);
    const { battle, stand, people } = scene;
    goTo(scene, 1);
    const away = (): void => {
      unharmed(scene)();
      const [fighter] = people;
      fighter?.place({ ...fighter.soldier.body, feet: [X + 30, 24, Z + 12] });
    };
    pass(battle, 10, away);
    expect(stand.state.overrun).toBeCloseTo(0.5, 1);
    pass(battle, 11, away);
    expect(stand.state.phase).toBe(StandPhase.lost);
    expect(battle.standings.isOver).toBe(true);
  });

  it("gives somebody alone one chance in each push to get up by a kill", () => {
    const { battle, stand, people } = standWith(1);
    pass(battle, PREPARATION + 3);
    strike(battle, 0, FULL_HEALTH);
    expect(stand.state.defenders[0]).toMatchObject({ fate: Fate.down, hasHope: true });
    const [target] = stand.targets;
    shoot(battle, 0, target?.id ?? -1);
    expect(people[0]?.isDown).toBe(false);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 0.1);
    expect(stand.state.phase).toBe(StandPhase.lost);
  });

  it("gives that chance to somebody who comes in with the id of whoever has used it", () => {
    const { battle, stand, people } = standWith(1);
    pass(battle, PREPARATION + 3);
    strike(battle, 0, FULL_HEALTH);
    shoot(battle, 0, stand.targets[0]?.id ?? -1);
    const [first] = people;
    if (first !== undefined) {
      battle.discharge(first);
    }
    battle.enlist(0, { team: Team.allies, loadouts: PRESETS[Trade.rifleman] });
    strike(battle, 0, FULL_HEALTH);
    expect(stand.state.defenders[0]).toMatchObject({ fate: Fate.down, hasHope: true });
  });

  it("counts a push that has held, even for people who fall right after it", () => {
    const scene = standWith(1);
    const { battle, stand } = scene;
    goTo(scene, 1);
    expect(stand.state.held).toBe(0);
    pass(battle, PUSH, unharmed(scene));
    expect(stand.state).toMatchObject({ phase: StandPhase.crossroads, held: 1 });
    strike(battle, 0, FULL_HEALTH * 9);
    pass(battle, CROSSROADS - 1);
    expect(stand.state).toMatchObject({ phase: StandPhase.lost, push: 1, held: 1 });
  });

  it("lets a friend help somebody up who holds the key beside them", () => {
    const { battle, stand, people } = standWith(2);
    const [helper, victim] = people;
    strike(battle, 1, FULL_HEALTH);
    const [x, y, z] = victim?.soldier.body.feet ?? [0, 0, 0];
    helper?.place({ ...helper.soldier.body, feet: [x + 1, y, z] });
    helper?.hasPressedUse({ use: true });
    pass(battle, 2);
    expect(stand.state.defenders[1]?.revival).toBeCloseTo(0.5, 1);
    pass(battle, 2.1);
    expect(victim?.isDown).toBe(false);
  });

  it("begins anew after it is over", () => {
    const { battle, stand } = standWith(1);
    pass(battle, 1);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 16);
    expect(stand.state.phase).toBe(StandPhase.lost);
    stand.restart();
    expect(stand.state).toMatchObject({ phase: StandPhase.preparation, push: 1, overrun: 0 });
  });
});
