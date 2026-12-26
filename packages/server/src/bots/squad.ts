import { Kit } from "@rookmarch/shared/combat/kits";
import { villageFlaks, villageHotspots } from "@rookmarch/shared/maps/village";
import type { Position } from "@rookmarch/shared/movement/collision";
import { hullsAsSent } from "@rookmarch/shared/protocol/poses";
import { asSent } from "@rookmarch/shared/protocol/quantities";
import type { ShotNews } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { TEAMS, type Team } from "@rookmarch/shared/team";
import { teamOfFlak } from "@rookmarch/shared/vehicles/flak";
import { Seat } from "@rookmarch/shared/vehicles/seats";
import type { Block, VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Battle } from "../match/battle.ts";
import type { Random } from "./aim.ts";
import { Bot } from "./bot.ts";
import { raiders } from "./flak-duty.ts";
import { freeName } from "./names.ts";
import { Routes } from "./routes.ts";
import { metresBetween, type Person, type Scene } from "./scene.ts";
import type { WalkGrid } from "./walk-grid.ts";

/** Metres. */
const EARSHOT = 40;
const FLAK_CALL = 90;
const FLAK_CALL_TICKS = 30;
/** Bots notice this often that a vehicle stands in their way. */
const PARKING_TICKS = TICKS_PER_SECOND;

/** Bots leave the scopes to people: nobody likes to be shot from afar by a machine. */
const BOT_KITS = [Kit.rifleman, Kit.shockTrooper, Kit.support, Kit.antiTank, Kit.shotgunner] as const;

/** The soldiers of both teams that nobody plays. */
export class Squad {
  readonly #battle: Battle;
  readonly #world: VoxelWorld;
  readonly #intact: WalkGrid;
  readonly #random: Random;
  readonly #hotspots = villageHotspots();
  readonly #bots = new Map<number, Bot>();
  #grid: WalkGrid;
  #routes: Routes;

  /** `grid` is that of the world as it was built. */
  constructor(battle: Battle, world: VoxelWorld, grid: WalkGrid, random: Random) {
    this.#battle = battle;
    this.#world = world;
    this.#intact = grid;
    this.#random = random;
    this.#grid = grid.over(world);
    this.#routes = this.#routesOver(this.#grid);
  }

  get bots(): Bot[] {
    return Array.from(this.#bots.values());
  }

  sizeOf(team: Team): number {
    return this.bots.filter(({ fighter }) => fighter.team === team).length;
  }

  recruit(id: number, team: Team): void {
    const { fighter } = this.#battle.enlist(id, { team, kit: this.#missingKit(team) });
    const taken = this.bots.map(({ name }) => name);
    this.#bots.set(id, new Bot(freeName(team, taken), fighter, this.#random));
  }

  /** The kit that the fewest bots of a team have. */
  #missingKit(team: Team): Kit {
    const kits = this.bots.filter(({ fighter }) => fighter.team === team).map(({ fighter }) => fighter.kit);
    const countOf = (kit: Kit): number => kits.filter((other) => other === kit).length;
    return BOT_KITS.reduce<Kit>((least, kit) => (countOf(kit) < countOf(least) ? kit : least), BOT_KITS[0]);
  }

  /** Takes one bot out of a team, someone who waits to come back if there is one. */
  dismiss(team: Team): void {
    const members = this.bots.filter(({ fighter }) => fighter.team === team);
    const leaver = members.find(({ fighter }) => !fighter.isAlive) ?? members.at(-1);
    if (leaver !== undefined) {
      this.#bots.delete(leaver.fighter.id);
      this.#battle.discharge(leaver.fighter);
    }
  }

  /** Someone fires. */
  heard({ shooterId, from }: ShotNews): void {
    const shooter = this.#battle.fighters.find(({ id }) => id === shooterId);
    for (const bot of this.#bots.values()) {
      const { team, soldier } = bot.fighter;
      if (shooter !== undefined && team !== shooter.team && metresBetween(soldier.body.feet, from) < EARSHOT) {
        bot.alert(from, this.#battle.tick);
      }
    }
  }

  hurt(victimId: number, from: Position): void {
    this.#bots.get(victimId)?.alert(from, this.#battle.tick);
  }

  /** The ground has changed. */
  changed(blocks: readonly Block[]): void {
    this.#grid.resurvey(blocks.map(({ place }) => place));
    this.#routes.spoil();
  }

  /** The world is whole again. */
  restart(): void {
    this.#grid = this.#intact.over(this.#world);
    this.#routes = this.#routesOver(this.#grid);
  }

  /** Lets every bot give its command for the next tick. */
  think(): void {
    const { tick } = this.#battle;
    if (this.#bots.size === 0) {
      return;
    }
    if (tick % PARKING_TICKS === 0 && this.#grid.parkOn(hullsAsSent(this.#battle.vehicles))) {
      this.#routes.spoil();
    }
    this.#routes.step(tick);
    const scene = this.#scene();
    if (tick % FLAK_CALL_TICKS === 0) {
      this.#manFlaks(scene);
    }
    for (const bot of this.#bots.values()) {
      const { commands } = bot.fighter;
      const command = { sequence: commands.lastCommand + 1, input: asSent(bot.think(scene)) };
      commands.add({ seenTick: tick, commands: [command] });
    }
  }

  #scene(): Scene {
    const { tick, fighters, poses, vehicles } = this.#battle;
    const places = new Map(poses.map(({ id, feet }) => [id, feet]));
    const people = fighters.flatMap(({ id, team, isAlive, berth, soldier }): Person[] => {
      const isHidden = berth?.seat === Seat.driver || berth?.seat === Seat.pilot;
      const { feet, velocity, isCrouched } = soldier.body;
      const isWalking = berth === null;
      return isAlive && !isHidden
        ? [
            {
              id,
              team,
              feet: places.get(id) ?? feet,
              velocity: isWalking ? velocity : [0, 0, 0],
              isCrouched: isWalking && isCrouched,
            },
          ]
        : [];
    });
    return {
      tick,
      world: this.#world,
      grid: this.#grid,
      routes: this.#routes,
      hotspots: this.#hotspots,
      people,
      vehicles,
      isSmokeBetween: (from, to) => this.#battle.isSmokeBetween(from, to),
      hasFriendlyFire: this.#battle.hasFriendlyFire,
    };
  }

  /** Sends the nearest bot to each free gun of a team with enemy aircraft above it. */
  #manFlaks(scene: Scene): void {
    for (const { id, place, gunnerId } of scene.vehicles.flaks) {
      const team = teamOfFlak(id);
      const post = this.#postOf(id);
      const isNeeded = gunnerId === null && raiders(scene, team).length > 0;
      const sent = this.bots.find((bot) => bot.post === post);
      if (!isNeeded) {
        if (sent !== undefined) {
          sent.post = null;
        }
      } else if (sent === undefined) {
        const [nearest] = this.bots
          .filter((bot) => bot.fighter.team === team && bot.isFree)
          .map((bot) => ({ bot, metres: metresBetween(bot.fighter.soldier.body.feet, place) }))
          .filter(({ metres }) => metres < FLAK_CALL)
          .toSorted((one, other) => one.metres - other.metres);
        if (nearest !== undefined) {
          nearest.bot.post = post;
        }
      }
    }
  }

  /** The ways to the flak guns come after those to the hotspots. */
  #postOf(flakId: number): number {
    return this.#hotspots.length + flakId;
  }

  #routesOver(grid: WalkGrid): Routes {
    const flaks = TEAMS.flatMap((team) => villageFlaks(this.#world, team).places);
    return new Routes(grid, [...this.#hotspots, ...flaks.map(([x, , z]) => [x, z] as const)]);
  }
}
