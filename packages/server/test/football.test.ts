import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Blast } from "@rookmarch/shared/combat/firearm";
import { PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { idle } from "@rookmarch/shared/combat/soldier";
import { BALL_RADIUS, MOST_STRAIN } from "@rookmarch/shared/football/ball";
import type { GoalNews } from "@rookmarch/shared/football/football-state";
import { PITCH } from "@rookmarch/shared/football/pitch";
import { DUD_PARK } from "@rookmarch/shared/maps/dud-park/dud-park";
import { buildStage } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { HULL, type Hull, hullAfter, TANK_DECKS } from "@rookmarch/shared/movement/hulls";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { BurstNews, KillNews } from "@rookmarch/shared/protocol/server-message";
import { Difficulty, SIDES, Side, usualLengthOf } from "@rookmarch/shared/room-plan";
import { FOOTBALL_TEAM_SIZE, Mode, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { Team } from "@rookmarch/shared/team";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { beforeEach, describe, expect, it } from "vitest";

import { FootballSquad } from "#/bots/football-squad.ts";
import { Role } from "#/bots/footballer.ts";
import { Battle } from "#/match/battle.ts";
import type { Fighter } from "#/match/fighter.ts";
import { Football, type FootballEvent, FootballEventKind, PAUSE_TICKS } from "#/match/football.ts";

import { DEAF, seeded } from "./bots/quiet.ts";

const stage = buildStage(DUD_PARK);
const EAST = -Math.PI / 2;
const WEST = Math.PI / 2;
const [MIDDLE_X, MIDDLE_Z] = PITCH.middle;

/** A tank so many metres from the spot, which drives on and on. */
function tank(tankId: number, [east, south]: readonly [number, number], yaw: number, speed = 5): Hull {
  const place: Position = [MIDDLE_X + east, PITCH.floor, MIDDLE_Z + south];
  return { tankId, place, yaw, pitch: 0, roll: 0, speed, turn: 0, size: HULL, decks: TANK_DECKS };
}

describe("the rules of football", () => {
  /** Those of tanks with an even number play for the west. */
  function play(
    hulls: (tick: number) => readonly Hull[],
    seconds: number,
    football: Football,
    progress = 0,
  ): FootballEvent[] {
    const events: FootballEvent[] = [];
    for (let tick = 1; tick <= seconds * TICKS_PER_SECOND; tick += 1) {
      const event = football.step({
        tick,
        hulls: hulls(tick),
        driverOf: (id) => ({ id, team: id % 2 === 0 ? Team.allies : Team.axis }),
        progress,
        isOver: false,
      });
      events.push(...(event === null ? [] : [event]));
    }
    return events;
  }
  const burstOfShell = (): Blast => {
    const { blast } = ARSENAL[Weapon.shermanGun];
    if (blast === null) {
      throw new Error("The shells of a tank burst.");
    }
    return blast;
  };
  const newFootball = (): Football => new Football([Team.allies, Team.axis]);

  /** One that waits for the bomb to fall, and then drives through it. */
  const through =
    (...[id, from, yaw]: Parameters<typeof tank>) =>
    (tick: number): Hull[] => [hullAfter(tank(id, from, yaw), Math.max(0, tick - 4 * TICKS_PER_SECOND))];

  it("give a goal to whoever pushes the bomb over the line, and then drop another one", () => {
    const football = newFootball();
    const [goal, next] = play(through(2, [-8, 0], EAST), 24, football);
    expect(goal).toMatchObject({
      kind: FootballEventKind.goal,
      by: { id: 2 },
      news: { team: Team.allies, scorerId: 2, isOwnGoal: false },
    });
    expect(next).toEqual({ kind: FootballEventKind.kickOff });
    expect(football.state.strain).toBeLessThan(MOST_STRAIN);
  });

  it("know an own goal", () => {
    const [goal] = play(through(2, [8, 0], WEST), 20, newFootball());
    expect(goal).toMatchObject({ news: { team: Team.axis, scorerId: 2, isOwnGoal: true } });
  });

  it("let the bomb take more and more, the longer the match lasts", () => {
    const strainAt = (progress: number): number => {
      const football = newFootball();
      play(() => [], 6, football, progress);
      const [x, y, z] = football.state.ball?.place ?? [0, 0, 0];
      football.feel([x - BALL_RADIUS, y, z], burstOfShell(), null, 0);
      return football.state.strain;
    };
    expect(strainAt(0)).toBeGreaterThan(0);
    expect(strainAt(0.5)).toBeLessThan(strainAt(0));
    expect(strainAt(1)).toBeLessThan(strainAt(0) / 2);
  });

  it("let a battered bomb go off without a goal, and calm one down that is left alone", () => {
    const football = newFootball();
    play(() => [], 6, football);
    const hit = (tick: number): void => {
      const at = football.state.ball?.place ?? [0, 0, 0];
      football.feel([at[0] - BALL_RADIUS, at[1], at[2]], burstOfShell(), { id: 3, team: Team.axis }, tick);
    };
    hit(0);
    const { strain } = football.state;
    expect(strain).toBeGreaterThan(0);
    play(() => [], 4, football);
    expect(football.state.strain).toBeLessThan(strain);
    for (let shot = 0; shot < 20; shot += 1) {
      hit(0);
    }
    const [burst] = play(() => [], 1, football);
    expect(burst).toMatchObject({ kind: FootballEventKind.burst, by: { id: 3 } });
    expect(football.state).toMatchObject({ ball: null, strain: 0, nextAt: 1 + PAUSE_TICKS });
  });
});

describe("a bomb right before the line", () => {
  const striker = { id: 2, team: Team.allies };

  /** Drives the bomb towards the goal of the east for one tick. */
  function push(football: Football, tick: number, driver: typeof striker | null = striker): FootballEvent | null {
    const hulls = [hullAfter(tank(striker.id, [-8, 0], EAST), Math.max(0, tick - 4 * TICKS_PER_SECOND))];
    return football.step({ tick, hulls, driverOf: () => driver, progress: 0, isOver: false });
  }

  /** A match that is one tick away from a goal. */
  function beforeGoal(): { football: Football; tick: number } {
    const trial = new Football([Team.allies, Team.axis]);
    let tick = 1;
    while (push(trial, tick) === null) {
      tick += 1;
    }
    const football = new Football([Team.allies, Team.axis]);
    for (let before = 1; before < tick; before += 1) {
      push(football, before);
    }
    return { football, tick };
  }

  it("is a goal of whoever pushes it", () => {
    const { football, tick } = beforeGoal();
    expect(push(football, tick)).toMatchObject({ kind: FootballEventKind.goal, news: { scorerId: striker.id } });
  });

  it("goes off without a goal if it has taken all that it can", () => {
    const { football, tick } = beforeGoal();
    const { blast } = ARSENAL[Weapon.shermanGun];
    while (blast !== null && football.state.strain < MOST_STRAIN) {
      const [x, y, z] = football.state.ball?.place ?? [0, 0, 0];
      football.feel([x - BALL_RADIUS, y, z], blast, null, tick);
    }
    expect(push(football, tick)).toMatchObject({ kind: FootballEventKind.burst });
  });

  it("is a goal of nobody if whoever pushed it has left", () => {
    const { football, tick } = beforeGoal();
    football.forget(striker.id);
    expect(push(football, tick, null)).toMatchObject({ news: { team: Team.allies, scorerId: null, isOwnGoal: false } });
  });
});

describe("a match of football", () => {
  let battle: Battle;
  let goals: GoalNews[];
  let kills: KillNews[];
  let bursts: BurstNews[];
  let restarts: number;

  beforeEach(() => {
    stage.world.repair();
    [goals, kills, bursts, restarts] = [[], [], [], 0];
    battle = new Battle(stage, {
      ...DEAF,
      scored: (news) => goals.push(news),
      killed: (news) => kills.push(news),
      burst: (news) => bursts.push(news),
      restarted: () => {
        restarts += 1;
      },
    });
    battle.limit(usualLengthOf(Mode.football));
    battle.playFootball();
  });

  function join(id: number, team: Team): Fighter {
    return battle.enlist(id, { team, loadouts: PRESETS[Trade.rifleman] }).fighter;
  }

  type Part = readonly [Fighter, (tick: number) => Partial<PlayerInput>];

  function play(ticks: number, ...parts: readonly Part[]): void {
    for (let tick = 0; tick < ticks; tick += 1) {
      for (const [{ commands, look }, inputAt] of parts) {
        const input = { ...idle(look, { isCrouched: false }), ...inputAt(battle.tick) };
        commands.add({ seenTick: battle.tick, commands: [{ sequence: commands.lastCommand + 1, input }] });
      }
      battle.step();
    }
  }

  /** Until something has happened, which has to be in a minute. */
  function playUntil(isDone: () => boolean, ...parts: readonly Part[]): void {
    for (let tick = 0; tick < 60 * TICKS_PER_SECOND && !isDone(); tick += 1) {
      play(1, ...parts);
    }
    expect(isDone()).toBe(true);
  }

  /** Lets the bomb come to rest first, and drives through it then. */
  const straightOn = (): Partial<PlayerInput> => ({ forward: battle.tick < 6 * TICKS_PER_SECOND ? 0 : 1 });

  it("puts everybody into a tank of their own, which nobody can leave", () => {
    const fighters = [Team.allies, Team.axis, Team.allies].map((team, id) => join(id, team));
    const seats = (): unknown => fighters.map(({ berth }) => berth);
    expect(seats()).toMatchObject(fighters.map(() => ({ seat: Seat.driver })));
    const before = seats();
    for (const fighter of fighters) {
      play(5, [fighter, () => ({ use: true })]);
      play(5, [fighter, () => ({})]);
    }
    expect(seats()).toEqual(before);
  });

  it("counts a goal, blows up whoever is in the goal, and lines everybody up again", () => {
    const striker = join(0, Team.allies);
    const placeOf = (): Position | undefined => battle.vehicles.tanks.find(({ driverId }) => driverId === 0)?.place;
    const start = placeOf();
    playUntil(() => goals.length > 0, [striker, straightOn]);
    expect(goals).toEqual([{ team: Team.allies, scorerId: 0, isOwnGoal: false }]);
    expect(battle.standings.points).toMatchObject({ [Team.allies]: 1, [Team.axis]: 0 });
    expect(bursts.at(-1)?.weapon).toBe(Weapon.dud);
    expect(kills.map(({ victimId }) => victimId)).toContain(0);
    // For the goal alone, and not for the tank that they have lost in it.
    expect(battle.standings.scores).toMatchObject([{ playerId: 0, points: 3, kills: 0, deaths: 1 }]);
    expect(battle.football?.ball).toBeNull();
    play(PAUSE_TICKS + 1);
    expect(battle.football?.ball).not.toBeNull();
    expect(striker).toMatchObject({ isAlive: true, berth: { seat: Seat.driver } });
    expect(start).toBeDefined();
    expect(placeOf()).toEqual(start);
  });

  it("does not let shells harm a tank", () => {
    const shooter = join(0, Team.allies);
    join(1, Team.axis);
    const health = (): number[] => battle.vehicles.tanks.map(({ health: left }) => left);
    const before = health();
    playUntil(() => bursts.length > 2, [shooter, (tick) => ({ fire: tick % 2 === 0, yaw: EAST, pitch: 0 })]);
    expect(health()).toEqual(before);
    expect(kills).toEqual([]);
  });

  it("ends with enough goals, and begins anew", () => {
    battle.limit({ matchMinutes: 10, pointsToWin: 1 });
    const striker = join(0, Team.allies);
    playUntil(() => battle.standings.isOver, [striker, straightOn]);
    playUntil(() => restarts > 0);
    expect(battle.standings).toMatchObject({ isOver: false, points: { [Team.allies]: 0 } });
    expect(battle.football).toMatchObject({ strain: 0 });
    expect(battle.football?.ball).not.toBeNull();
  });

  it("sends a bot for the bomb even if two people are nearest to it", () => {
    const people = [join(0, Team.allies), join(1, Team.allies)];
    const squad = new FootballSquad(battle, seeded(24));
    const plans = Array.from({ length: 3 }, () => ({ side: Side.west, trade: null, difficulty: Difficulty.regular }));
    let nextId = people.length;
    squad.staff(Team.allies, plans, plans.length, () => nextId++);
    play(4 * TICKS_PER_SECOND, ...people.map((person): Part => [person, () => ({ forward: 1 })]));
    const ways = battle.vehicles.tanks.map(({ driverId, place: [x, , z] }) => {
      return { driverId, metres: Math.hypot(x - MIDDLE_X, z - MIDDLE_Z) };
    });
    const nearest = ways.toSorted((one, other) => one.metres - other.metres).slice(0, 2);
    expect(new Set(nearest.map(({ driverId }) => driverId))).toEqual(new Set([0, 1]));
    squad.think();
    expect(new Set(squad.bots.map(({ role }) => role))).toEqual(new Set([Role.striker, Role.keeper, Role.wing]));
  });

  it("is played by bots, who score", { timeout: 60_000 }, () => {
    const squad = new FootballSquad(battle, seeded(24));
    let nextId = 0;
    for (const side of SIDES) {
      const plans = Array.from({ length: FOOTBALL_TEAM_SIZE }, () => {
        return { side, trade: null, difficulty: Difficulty.regular };
      });
      squad.staff(side === Side.west ? Team.allies : Team.axis, plans, FOOTBALL_TEAM_SIZE, () => nextId++);
    }
    while (goals.length === 0 && !battle.standings.isOver) {
      squad.think();
      battle.step();
    }
    expect(goals).not.toEqual([]);
  });
});
