import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { isIssued, PRESETS, Trade } from "@rookmarch/shared/combat/loadouts";
import { idle } from "@rookmarch/shared/combat/soldier";
import { Hour } from "@rookmarch/shared/maps/hour";
import { isOverGround } from "@rookmarch/shared/maps/landscape";
import { buildStage, spawnSites, teamsOf } from "@rookmarch/shared/maps/stage";
import type { Position } from "@rookmarch/shared/movement/collision";
import { encodeHello, encodeRespawn } from "@rookmarch/shared/protocol/client-message";
import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import {
  decodeServerMessage,
  type RosterEntry,
  type ServerMessage,
  ServerMessageType,
} from "@rookmarch/shared/protocol/server-message";
import { type BotPlan, Difficulty, SIDES, Side, USUAL_LENGTH } from "@rookmarch/shared/room-plan";
import { MAX_PLAYERS, Mode, TEAM_SIZE, TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Standings } from "@rookmarch/shared/standings";
import { Team } from "@rookmarch/shared/team";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { GunKind } from "@rookmarch/shared/vehicles/fixed-gun";
import { PlaneKind } from "@rookmarch/shared/vehicles/plane-kinds";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";
import { holderOf } from "@rookmarch/shared/zones";
import { beforeEach, describe, expect, it } from "vitest";

import { isNameOf } from "#/bots/names.ts";
import { Squad } from "#/bots/squad.ts";
import { Arena } from "#/match/arena.ts";
import { Battle } from "#/match/battle.ts";
import type { Connection } from "#/match/match.ts";
import { Room } from "#/match/room.ts";

import { DEAF, seeded } from "./quiet.ts";

const arena = new Arena(buildStage(VILLAGE));
const TEAMS = teamsOf(VILLAGE);

/** Keeps only the last message of each type, as a match with bots sends very many. */
class Watcher implements Connection {
  readonly last = new Map<ServerMessageType, ServerMessage>();
  roster: readonly RosterEntry[] = [];
  standings: Standings | null = null;
  places: ReadonlyMap<number, Position> = new Map();

  send(packet: Uint8Array): void {
    const message = decodeServerMessage(packet);
    this.last.set(message.type, message);
    if (message.type === ServerMessageType.roster) {
      this.roster = message.players;
    } else if (message.type === ServerMessageType.standings) {
      this.standings = message;
    } else if (message.type === ServerMessageType.snapshot) {
      this.places = new Map(message.others.map(({ id, feet }) => [id, feet]));
    }
  }

  close(): void {
    throw new Error("Nobody is sent away here.");
  }

  countOf(team: Team, isBot: boolean): number {
    return this.roster.filter((entry) => entry.team === team && entry.isBot === isBot).length;
  }
}

const plan = (side: Side): BotPlan => ({ side, trade: null, difficulty: Difficulty.regular });
const FULL_TEAMS = SIDES.flatMap((side) => Array.from({ length: TEAM_SIZE }, () => plan(side)));

let room: Room;

function join(name: string): Watcher {
  const watcher = new Watcher();
  room.receive(watcher, encodeHello(name, PRESETS[Trade.rifleman]));
  return watcher;
}

beforeEach(() => {
  room = new Room({
    hasHost: false,
    settings: {
      mode: Mode.battle,
      map: VILLAGE.id,
      hour: Hour.day,
      hasFriendlyFire: false,
      isOpen: false,
      ...USUAL_LENGTH,
    },
    bots: FULL_TEAMS,
    arenaOf: () => arena,
    random: seeded(44),
    visited: () => undefined,
  });
});

describe("bots", () => {
  it("take the places that people leave free, and only while somebody is there", () => {
    const first = join("Ege");
    const half = MAX_PLAYERS / 2;
    expect(TEAMS.map((team) => first.countOf(team, true))).toEqual([half - 1, half]);
    const second = join("Ada");
    expect(TEAMS.map((team) => first.countOf(team, true))).toEqual([half - 1, half - 1]);
    expect(TEAMS.map((team) => first.countOf(team, false))).toEqual([1, 1]);
    expect(new Set(first.roster.map(({ id }) => id)).size).toBe(MAX_PLAYERS);
    expect(new Set(first.roster.map(({ name }) => name)).size).toBe(MAX_PLAYERS);
    room.leave(first);
    expect(second.countOf(Team.allies, true)).toBe(half);
    expect(room.playerCount).toBe(1);
    room.leave(second);
    expect(room.playerCount).toBe(0);
    expect(join("Can").countOf(Team.allies, false)).toBe(1);
  });

  it("fight for another country where the next map wants that, on the same side and under a new name", () => {
    const [west, east] = VILLAGE.sides;
    const front = {
      ...VILLAGE,
      sides: [
        { ...west, team: Team.axis },
        { ...east, team: Team.comintern },
      ],
    } as const;
    const stage = { ...arena.open(), map: front };
    const battle = new Battle(arena.open(), DEAF, () => stage);
    const squad = new Squad(battle, arena, seeded(44));
    for (const [id, team] of [Team.allies, Team.axis, Team.allies, Team.axis].entries()) {
      squad.recruit(id, team, plan(Side.west));
    }
    battle.restart();
    squad.restart(arena);
    const after = [Team.axis, Team.comintern, Team.axis, Team.comintern];
    expect(squad.bots.map(({ fighter }) => fighter.team)).toEqual(after);
    expect(squad.bots.every(({ fighter }) => isIssued(fighter.team, fighter.loadout))).toBe(true);
    for (const { fighter } of squad.bots) {
      expect(spawnSites(stage, fighter.team).map(({ feet }) => feet)).toContainEqual(fighter.soldier.body.feet);
    }
    expect(new Set(squad.bots.map(({ name }) => name)).size).toBe(after.length);
    expect(squad.bots.every(({ name, fighter }) => isNameOf(fighter.team, name))).toBe(true);
  });

  it("come in the tanks of their team, but leave the heaviest to people", () => {
    const [west] = TEAMS;
    const kindsWith = (hasPerson: boolean): Set<TankKind> => {
      const battle = new Battle(arena.open(), DEAF);
      const squad = new Squad(battle, arena, seeded(44));
      for (let id = 0; id < TEAM_SIZE; id += 1) {
        squad.recruit(id, west, plan(Side.west));
      }
      if (hasPerson) {
        battle.enlist(TEAM_SIZE, { team: west, loadouts: PRESETS[Trade.rifleman] });
      }
      for (let tick = 0; tick < TICKS_PER_SECOND * 4; tick += 1) {
        squad.think();
        battle.step();
      }
      return new Set(battle.vehicles.tanks.map(({ kind }) => kind).filter((kind) => kind !== TankKind.car));
    };
    expect(kindsWith(false)).toContain(TankKind.heavy);
    const kinds = kindsWith(true);
    expect(kinds).not.toContain(TankKind.heavy);
    expect(kinds.size).toBeGreaterThan(0);
  });

  it("fly, man the guns that stand about, and ride along in tanks", () => {
    const fired = new Set<Weapon>();
    const battle = new Battle(arena.open(), { ...DEAF, fired: ({ weapon }) => fired.add(weapon) });
    const squad = new Squad(battle, arena, seeded(4));
    for (const [id, { side }] of FULL_TEAMS.entries()) {
      squad.recruit(id, teamsOf(VILLAGE)[side], plan(side));
    }
    const manned = new Set<GunKind>();
    const flights = new Map<number, number>();
    let shared = 0;
    for (let tick = 0; tick < TICKS_PER_SECOND * 45; tick += 1) {
      squad.think();
      battle.step();
      const { guns, planes, tanks } = battle.vehicles;
      for (const { kind } of guns.filter(({ gunnerId }) => gunnerId !== null)) {
        manned.add(kind);
      }
      for (const { id } of planes.filter(({ pilotId }) => pilotId !== null)) {
        flights.set(id, (flights.get(id) ?? 0) + 1);
      }
      shared = Math.max(
        shared,
        tanks.filter(({ driverId, gunnerId }) => driverId !== null && gunnerId !== null).length,
      );
    }
    expect(manned).toEqual(new Set([GunKind.flak, GunKind.machineGun]));
    expect(shared).toBeGreaterThan(1);
    // Both teams have somebody in the air, who does not fly into the ground at once.
    expect(flights.size).toBeGreaterThan(1);
    expect(Math.max(...flights.values())).toBeGreaterThan(TICKS_PER_SECOND * 20);
    expect(fired).toContain(Weapon.flak);
  });

  it("jump out of an aircraft that has been shot down", () => {
    const battle = new Battle(arena.open(), DEAF);
    const squad = new Squad(battle, arena, seeded(44));
    for (const [id, { side }] of FULL_TEAMS.entries()) {
      squad.recruit(id, teamsOf(VILLAGE)[side], plan(side));
    }
    const isUp = ({ pilotId, place }: PlanePose): boolean => pilotId !== null && place[1] > 60 && isOverGround(place);
    const play = (ticks: number, isDone: () => boolean): void => {
      for (let tick = 0; tick < ticks && !isDone(); tick += 1) {
        squad.think();
        battle.step();
      }
    };
    play(TICKS_PER_SECOND * 60, () => battle.vehicles.planes.some(isUp));
    const flown = battle.vehicles.planes.find(isUp);
    const pilot = battle.fighters.find(({ id }) => id === flown?.pilotId);
    const shooter = {
      id: FULL_TEAMS.length,
      team: pilot?.team === Team.allies ? Team.axis : Team.allies,
      tankId: null,
    };
    for (let hits = 0; hits < 20; hits += 1) {
      battle.explodeFor(shooter, Weapon.grenade, flown?.place ?? [0, 0, 0]);
    }
    expect(battle.vehicles.planes.find(({ id }) => id === flown?.id)?.health).toBe(0);
    expect(pilot?.berth?.seat).toBe(Seat.pilot);
    play(TICKS_PER_SECOND * 3, () => pilot?.berth === null);
    expect(pilot).toMatchObject({ isAlive: true, berth: null, soldier: { body: { hasParachute: true } } });
  });

  it("take the light vehicles that stand about, and the strongholds", () => {
    const battle = new Battle(arena.open(), DEAF);
    const squad = new Squad(battle, arena, seeded(44));
    for (const [id, { side }] of FULL_TEAMS.entries()) {
      squad.recruit(id, TEAMS[side], plan(side));
    }
    let [mostAboard, hasHeld] = [0, false];
    for (let tick = 0; tick < TICKS_PER_SECOND * 60; tick += 1) {
      squad.think();
      battle.step();
      const cars = battle.vehicles.tanks.filter(({ kind }) => kind === TankKind.car);
      const aboard = cars.map(({ driverId, gunnerId }) => Number(driverId !== null) + Number(gunnerId !== null));
      mostAboard = Math.max(mostAboard, ...aboard);
      hasHeld ||= battle.strongholds.some((stronghold) => holderOf(stronghold) !== null);
    }
    expect(mostAboard).toBe(2);
    expect(hasHeld).toBe(true);
  });

  it("mend a gun that has been shot to pieces, if one of them with a repair kit is free", () => {
    const battle = new Battle(arena.open(), DEAF);
    const squad = new Squad(battle, arena, seeded(44));
    const nest = battle.vehicles.guns.find(({ kind, make }) => kind === GunKind.machineGun && make === Team.axis);
    if (nest === undefined) {
      throw new Error("There is no nest.");
    }
    const { fighter: enemy } = battle.enlist(1, { team: Team.allies, loadouts: PRESETS[Trade.tankHunter] });
    const [x, y, z] = nest.place;
    enemy.place({ ...enemy.soldier.body, feet: [x - 20, y, z] });
    // One rocket leaves something of it, and the next takes a while to load.
    for (let sequence = 1; sequence <= 540; sequence += 1) {
      const look = idle({ yaw: -Math.PI / 2, pitch: -0.06 }, { isCrouched: false });
      const input = { ...look, aim: true, fire: sequence % 420 === 30 };
      enemy.commands.add({ seenTick: battle.tick, commands: [{ sequence, input }] });
      battle.step();
    }
    battle.discharge(enemy);
    // Two of them take the light vehicle.
    for (const id of [2, 3, 4]) {
      squad.recruit(id, nest.make, { ...plan(Side.east), trade: Trade.tankHunter });
    }
    const health = (): number => battle.vehicles.guns.find(({ id }) => id === nest.id)?.health ?? 0;
    expect(health()).toBe(0);
    for (let tick = 0; tick < TICKS_PER_SECOND * 60 && health() === 0; tick += 1) {
      squad.think();
      battle.step();
    }
    expect(health()).toBeGreaterThan(0);
  });

  it("leave the fighter to the people in their team", () => {
    const [west] = TEAMS;
    const kindsWith = (hasPerson: boolean): Set<PlaneKind> => {
      const battle = new Battle(arena.open(), DEAF);
      const squad = new Squad(battle, arena, seeded(48));
      for (let id = 0; id < TEAM_SIZE; id += 1) {
        squad.recruit(id, west, plan(Side.west));
      }
      if (hasPerson) {
        battle.enlist(TEAM_SIZE, { team: west, loadouts: PRESETS[Trade.rifleman] });
      }
      const kinds = new Set<PlaneKind>();
      for (let tick = 0; tick < TICKS_PER_SECOND * 20; tick += 1) {
        squad.think();
        battle.step();
        for (const { kind } of battle.vehicles.planes) {
          kinds.add(kind);
        }
      }
      return kinds;
    };
    expect(kindsWith(false)).toContain(PlaneKind.fighter);
    const kinds = kindsWith(true);
    expect(kinds).not.toContain(PlaneKind.fighter);
    expect(kinds.size).toBeGreaterThan(0);
  });

  it("take the zones and hold them, where that is what counts", () => {
    const battle = new Battle(arena.open(), DEAF);
    battle.contestZones();
    const squad = new Squad(battle, arena, seeded(44));
    for (const [id, { side }] of FULL_TEAMS.entries()) {
      squad.recruit(id, TEAMS[side], plan(side));
    }
    const holders = new Set<Team | null>();
    for (let tick = 0; tick < TICKS_PER_SECOND * 20; tick += 1) {
      squad.think();
      battle.step();
      for (const zone of battle.zones) {
        holders.add(holderOf(zone));
      }
    }
    expect(holders).toEqual(new Set([null, ...TEAMS]));
    expect(TEAMS.every((team) => battle.standings.points[team] > 0)).toBe(true);
  });

  it("keep half of a team on foot, however much there is to drive", () => {
    const battle = new Battle(arena.open(), DEAF);
    const squad = new Squad(battle, arena, seeded(44));
    for (const [id, { side }] of FULL_TEAMS.entries()) {
      squad.recruit(id, teamsOf(VILLAGE)[side], plan(side));
    }
    let most = 0;
    for (let tick = 0; tick < TICKS_PER_SECOND * 15; tick += 1) {
      squad.think();
      battle.step();
      for (const team of TEAMS) {
        most = Math.max(most, battle.fighters.filter((one) => one.team === team && one.berth !== null).length);
      }
    }
    expect(most).toBeGreaterThan(2);
    // Two more may be in a light vehicle.
    expect(most).toBeLessThanOrEqual(TEAM_SIZE / 2 + 2);
  });

  it("find each other and fight, so that both teams score", () => {
    const watcher = join("Ege");
    // They do not keep the bots waiting for what they want to come in.
    room.receive(watcher, encodeRespawn());
    const visited = new Map<number, Set<string>>();
    for (let tick = 0; tick < TICKS_PER_SECOND * 60; tick += 1) {
      room.step();
      for (const [id, [x, , z]] of tick % TICKS_PER_SECOND === 0 ? watcher.places : []) {
        const seen = visited.get(id) ?? new Set();
        visited.set(id, seen.add(`${Math.floor(x / 8)},${Math.floor(z / 8)}`));
      }
    }
    const { points } = watcher.standings ?? {};
    expect(points?.[Team.allies]).toBeGreaterThan(5);
    expect(points?.[Team.axis]).toBeGreaterThan(5);
    // Nobody stands around: each has been elsewhere.
    expect(visited.size).toBe(MAX_PLAYERS - 1);
    expect(Math.min(...Array.from(visited.values(), ({ size }) => size))).toBeGreaterThan(1);
  });
});
