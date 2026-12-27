import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import { Kit } from "@rookmarch/shared/combat/kits";
import { FULL_HEALTH, idle } from "@rookmarch/shared/combat/soldier";
import { CROSSROADS } from "@rookmarch/shared/maps/crossroads";
import { atNight, buildStage } from "@rookmarch/shared/maps/stage";
import { BLEEDING_SECONDS, Fate, NightPhase } from "@rookmarch/shared/night/night-state";
import type { FallNews } from "@rookmarch/shared/protocol/night-messages";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { describe, expect, it } from "vitest";

import { Battle, type BattleEvents, FIRST_FOE_ID } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";
import { Night } from "#/night/night.ts";

const nothing = (): void => undefined;
const DEAF: BattleEvents = {
  ...{ fired: nothing, hit: nothing, hurt: nothing, killed: nothing, wrecked: nothing, burst: nothing },
  ...{ built: nothing, respawned: nothing, restarted: nothing },
};

/** The same numbers in every run. */
function seeded(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 48_271) % 2_147_483_647;
    return state / 2_147_483_647;
  };
}

type Scene = { battle: Battle; night: Night; people: Fighter[]; falls: FallNews[] };

/** A night on Crossroads with so many people, who stand where they start. */
function nightWith(count: number): Scene {
  const stage = atNight(buildStage(CROSSROADS));
  const { night: plan } = CROSSROADS;
  if (plan === null) {
    throw new Error("There is no night on Crossroads.");
  }
  const battle = new Battle(stage, DEAF);
  const falls: FallNews[] = [];
  const night = new Night(battle, plan.area, seeded(7), { fell: (news) => falls.push(news) });
  const people = Array.from({ length: count }, (_, id) => {
    return battle.enlist(id, { team: Team.allies, kit: Kit.rifleman }).fighter;
  });
  return { battle, night, people, falls };
}

function pass(battle: Battle, seconds: number): void {
  for (let tick = 0; tick < seconds * TICKS_PER_SECOND; tick += 1) {
    battle.step();
  }
}

function strike(battle: Battle, victimId: number, damage: number): void {
  const shooter = { id: FIRST_FOE_ID, team: null, tankId: null };
  battle.injure({ shooter, from: [0, 0, 0], victimId, damage, means: KillMeans.mauled, part: null });
}

/** Shoots everyone in the head who is up, until the wave is over. */
function mowDown({ battle, night }: Scene): void {
  const shooter = { id: 0, team: Team.allies, tankId: null };
  for (let tick = 0; tick < 90 * TICKS_PER_SECOND && night.state.phase === NightPhase.wave; tick += 1) {
    for (const { id } of night.targets) {
      const injury = { shooter, from: [0, 0, 0], victimId: id, damage: 9999, part: BodyPart.head } as const;
      battle.injure({ ...injury, means: KillMeans.headshot });
    }
    battle.step();
  }
}

describe("a night", () => {
  it("begins with a rest, and then the first wave comes", () => {
    const { battle, night } = nightWith(1);
    pass(battle, 5);
    expect(night.state).toMatchObject({ phase: NightPhase.rest, wave: 1, left: 0 });
    pass(battle, 12);
    expect(night.state).toMatchObject({ phase: NightPhase.wave, wave: 1 });
    expect(night.state.left).toBeGreaterThan(5);
    expect(night.targets.length).toBeGreaterThan(0);
  });

  it("goes on to the next wave once all of them lie still", () => {
    const scene = nightWith(1);
    pass(scene.battle, 13);
    const { left } = scene.night.state;
    mowDown(scene);
    expect(scene.falls).toHaveLength(left);
    expect(scene.night.state).toMatchObject({ phase: NightPhase.rest, wave: 2 });
  });

  it("lets somebody go down with a pistol who would have died", () => {
    const { battle, night, people } = nightWith(2);
    strike(battle, 1, FULL_HEALTH * 2);
    expect(people[1]).toMatchObject({ isAlive: true, isDown: true });
    expect(people[1]?.soldier.arms.weapons).toEqual({ first: Weapon.colt, second: null });
    expect(night.state.survivors[1]).toMatchObject({ fate: Fate.down });
    expect(night.state.survivors[0]).toMatchObject({ fate: Fate.up });
  });

  it("gives them their own weapons back once a friend has helped them", () => {
    const { battle, night, people } = nightWith(2);
    const [helper, victim] = people;
    const before = victim?.soldier.arms.weapons;
    strike(battle, 1, FULL_HEALTH);
    const [x, y, z] = victim?.soldier.body.feet ?? [0, 0, 0];
    helper?.place({ ...helper.soldier.body, feet: [x + 1, y, z] });
    helper?.hasPressedUse({ use: true });
    pass(battle, 2);
    expect(night.state.survivors[1]?.revival).toBeCloseTo(0.5, 1);
    pass(battle, 2.1);
    expect(victim?.isDown).toBe(false);
    expect(victim?.soldier.arms.weapons).toEqual(before);
    expect(night.state.survivors[1]).toMatchObject({ fate: Fate.up, revival: 0 });
  });

  it("lets those bleed to death whom nobody helps, until the wave is over", () => {
    const scene = nightWith(2);
    const { battle, night, people } = scene;
    pass(battle, 13);
    strike(battle, 1, FULL_HEALTH);
    // Whoever shoots all of them would end the wave too soon, so the helper only stays out of reach.
    const [seconds] = BLEEDING_SECONDS;
    for (let second = 0; second <= seconds && people[1]?.isAlive === true; second += 1) {
      people[0]?.getUp(FULL_HEALTH);
      pass(battle, 1);
    }
    expect(night.state.survivors[1]).toMatchObject({ fate: Fate.dead });
    mowDown(scene);
    pass(battle, 0.1);
    expect(night.state.wave).toBe(2);
    expect(people[1]?.isAlive).toBe(true);
  });

  it("is lost when nobody is left standing, and then another one begins", () => {
    const { battle, night } = nightWith(1);
    strike(battle, 0, FULL_HEALTH);
    pass(battle, 0.1);
    expect(night.state.phase).toBe(NightPhase.lost);
    expect(battle.standings.isOver).toBe(true);
  });

  it("does not pass while nobody is there", () => {
    const { battle, night } = nightWith(0);
    pass(battle, 60);
    expect(night.state).toMatchObject({ phase: NightPhase.rest, wave: 1 });
  });

  it("lets those who are down do no more than look and fire", () => {
    const { battle, people } = nightWith(2);
    strike(battle, 0, FULL_HEALTH);
    const before = people[0]?.soldier.body.feet ?? [0, 0, 0];
    const input = { ...idle({ yaw: 0, pitch: 0 }, { isCrouched: false }), forward: 1, sprint: true } as const;
    for (let sequence = 1; sequence <= 60; sequence += 1) {
      people[0]?.commands.add({ seenTick: battle.tick, commands: [{ sequence, input }] });
      battle.step();
    }
    const after = people[0]?.soldier.body.feet ?? [0, 0, 0];
    expect(Math.hypot(after[0] - before[0], after[2] - before[2])).toBeLessThan(1);
  });
});
