import { Trade } from "@rookmarch/shared/combat/loadouts";
import type { Ball } from "@rookmarch/shared/football/ball";
import { goalOf } from "@rookmarch/shared/football/pitch";
import { teamsOf } from "@rookmarch/shared/maps/stage";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import { Side } from "@rookmarch/shared/room-plan";
import type { Team } from "@rookmarch/shared/team";
import { Seat } from "@rookmarch/shared/vehicles/seats";

import type { Battle } from "../match/battle.ts";
import type { Random } from "./aim.ts";
import { Bench, type Bots } from "./bench.ts";
import { Footballer, type Game, Role } from "./footballer.ts";

/** Who goes for the bomb is decided anew so often. */
const ROLE_TICKS = 20;
/** Whoever is on it already stays on it, unless somebody is nearer by so many metres. */
const LOYALTY_METRES = 5;
/** With fewer than these in a team nobody stays at home. */
const FEWEST_WITH_KEEPER = 3;

/** The bots of a match of football. They have eyes for nothing but the bomb. */
export class FootballSquad implements Bots {
  readonly #battle: Battle;
  readonly #bench: Bench<Footballer>;

  constructor(battle: Battle, random: Random) {
    this.#battle = battle;
    this.#bench = new Bench(battle, {
      tradeFor: () => Trade.rifleman,
      member: (name, fighter, plan) => new Footballer(name, fighter, { plan, random }),
    });
  }

  get bots(): readonly Footballer[] {
    return this.#bench.members;
  }

  staff(...[team, plans, places, freeId]: Parameters<Bots["staff"]>): void {
    this.#bench.staff(team, plans, places, freeId);
  }

  restart(): void {
    this.#bench.rename();
  }

  think(): void {
    const { tick, football, vehicles } = this.#battle;
    if (football === null) {
      return;
    }
    const tanks = vehicles.tanks.filter(({ health }) => health > 0);
    if (tick % ROLE_TICKS === 0 && football.ball !== null) {
      for (const team of teamsOf(this.#battle.stage.map)) {
        this.#assign(team, tanks, football.ball);
      }
    }
    for (const bot of this.bots) {
      const { commands, team } = bot.fighter;
      const { ride } = this.#battle.actorOf(bot.fighter);
      const own = ride?.seat === Seat.driver ? { id: ride.tankId, ...ride.tank } : null;
      const game: Game = { tick, ...football, tanks, side: this.#sideOf(team) };
      const command = { sequence: commands.lastCommand + 1, input: asSent(bot.think(game, own)) };
      commands.add({ seenTick: tick, commands: [command] });
    }
  }

  heard(): void {
    // Whoever makes a noise is no enemy.
  }
  hurt(): void {
    // No shell harms a tank.
  }
  heed(): void {
    // Nobody has to be sent to the bomb.
  }
  changed(): void {
    // No wall or crater is in the way.
  }

  #sideOf(team: Team): Side {
    return teamsOf(this.#battle.stage.map)[Side.west] === team ? Side.west : Side.east;
  }

  /** One goes for the bomb, one comes behind in case that fails, one keeps the goal, and the others stand ready. */
  #assign(team: Team, tanks: readonly TankPose[], { place }: Ball): void {
    const goal = goalOf(this.#sideOf(team));
    const players = tanks.flatMap((tank) => {
      const { driverId, team: own } = tank;
      if (own !== team || driverId === null) {
        return [];
      }
      const bot = this.#bench.member(driverId);
      const loyalty = bot?.role === Role.striker ? LOYALTY_METRES : 0;
      // Whoever is on the wrong side of the bomb has to drive around it first.
      const isAhead = Math.abs(tank.place[0] - goal[0]) > Math.abs(place[0] - goal[0]);
      const way = Math.hypot(tank.place[0] - place[0], tank.place[2] - place[2]) + (isAhead ? 12 : 0) - loyalty;
      const home = Math.hypot(tank.place[0] - goal[0], tank.place[2] - goal[2]);
      return [{ bot, way, home: bot?.role === Role.keeper ? home - LOYALTY_METRES * 3 : home }];
    });
    const byWay = players.toSorted((one, other) => one.way - other.way);
    const striker = byWay[0];
    const keeper =
      players.length < FEWEST_WITH_KEEPER
        ? undefined
        : players
            .filter(({ bot }) => bot !== undefined && bot !== striker?.bot)
            .toSorted((one, other) => one.home - other.home)[0];
    const rest = byWay.filter((player) => player.bot !== undefined && player !== striker && player !== keeper);
    // A person who is nearest may have other plans, so a bot goes as well, unless the only one keeps the goal.
    const isPerson = striker !== undefined && striker.bot === undefined;
    const next = isPerson ? Role.striker : Role.second;
    striker?.bot?.play(Role.striker, 0);
    keeper?.bot?.play(Role.keeper, 0);
    for (const [index, { bot }] of rest.entries()) {
      bot?.play(index === 0 ? next : Role.wing, index);
    }
  }
}
