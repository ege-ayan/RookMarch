import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { buildStage, teamsOf } from "@rookmarch/shared/maps/stage";
import { type BotPlan, Difficulty, SIDES, Side } from "@rookmarch/shared/room-plan";
import { TEAM_SIZE, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { VehicleKind } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { describe, expect, it } from "vitest";

import { Squad } from "#/bots/squad.ts";
import { Arena } from "#/match/arena.ts";
import { Battle } from "#/match/battle.ts";

import { DEAF, seeded } from "./quiet.ts";

const arena = new Arena(buildStage(VILLAGE));
const TEAMS = teamsOf(VILLAGE);

const plan = (side: Side): BotPlan => ({ side, trade: null, difficulty: Difficulty.regular });
const FULL_TEAMS = SIDES.flatMap((side) => Array.from({ length: TEAM_SIZE }, () => plan(side)));

describe("bots at the start of a match", () => {
  it("let people choose first what to come in", () => {
    const battle = new Battle(arena.open(), DEAF);
    const squad = new Squad(battle, arena, seeded(44));
    for (const [id, { side }] of FULL_TEAMS.slice(0, -1).entries()) {
      squad.recruit(id, TEAMS[side], plan(side));
    }
    const { fighter: person } = battle.enlist(FULL_TEAMS.length, { team: TEAMS[1], loadouts: PRESETS[Trade.rifleman] });
    battle.askFirst(person);
    const stocks = (): readonly number[] => battle.stocksOf(person.team).map(({ ready, total }) => total - ready);
    const crews = (): number => {
      const { tanks, planes } = battle.vehicles;
      return [...tanks.map(({ driverId }) => driverId), ...planes.map(({ pilotId }) => pilotId)].filter(
        (id) => id !== null && id !== person.id,
      ).length;
    };
    const play = (seconds: number): void => {
      for (let tick = 0; tick < TICKS_PER_SECOND * seconds; tick += 1) {
        squad.think();
        battle.step();
      }
    };
    play(20);
    expect(stocks().every((taken) => taken === 0)).toBe(true);
    expect(crews()).toBe(0);
    battle.book(person, { type: VehicleKind.tank, kind: TankKind.heavy });
    person.ask();
    play(1);
    expect(battle.vehicles.tanks.find(({ driverId }) => driverId === person.id)?.kind).toBe(TankKind.heavy);
    play(12);
    expect(crews()).toBeGreaterThan(3);
    // Nobody is left waiting for a vehicle that is not there.
    expect(squad.bots.every(({ fighter }) => fighter.respawnsByItself)).toBe(true);
  });

  it("do not wait for people who never choose", () => {
    const battle = new Battle(arena.open(), DEAF);
    const squad = new Squad(battle, arena, seeded(44));
    for (let id = 0; id < TEAM_SIZE; id += 1) {
      squad.recruit(id, TEAMS[0], plan(Side.west));
    }
    battle.askFirst(battle.enlist(TEAM_SIZE, { team: TEAMS[1], loadouts: PRESETS[Trade.rifleman] }).fighter);
    for (let tick = 0; tick < TICKS_PER_SECOND * 65; tick += 1) {
      squad.think();
      battle.step();
    }
    expect(battle.vehicles.tanks.some(({ driverId, kind }) => driverId !== null && kind !== TankKind.car)).toBe(true);
  });
});
