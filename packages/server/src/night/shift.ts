import type { NightPlan } from "@rookmarch/shared/maps/game-map";
import { BOON_TICKS, type Boon } from "@rookmarch/shared/night/boons";
import { actOf, type WavePlan, waveAt } from "@rookmarch/shared/night/waves";
import type { FallMeans, FallNews } from "@rookmarch/shared/protocol/night-messages";

import type { Random } from "../bots/aim.ts";
import type { Battle } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import { Bounties } from "./bounties.ts";
import { Calls } from "./calls.ts";
import { Director } from "./director.ts";
import { Doors } from "./doors.ts";
import { Gifts } from "./gifts.ts";
import { Horde } from "./horde.ts";
import { HordeGrid } from "./horde-grid.ts";
import { Machines } from "./machines.ts";
import { Mischief } from "./mischief.ts";
import { Omens } from "./omens.ts";
import { Person } from "./person.ts";
import { Senses } from "./senses.ts";
import { Toys } from "./toys.ts";
import type { Zombie } from "./zombie.ts";

export type NightEvents = { fell: (news: FallNews) => void };

export type ShiftSetup = { battle: Battle; plan: NightPlan; random: Random; events: NightEvents };

/** Everything that belongs to one night, and is new in the next one. */
export class Shift {
  readonly battle: Battle;
  readonly plan: NightPlan;
  readonly random: Random;
  readonly grid: HordeGrid;
  readonly horde: Horde;
  readonly director: Director;
  readonly mischief: Mischief;
  readonly doors: Doors;
  readonly machines: Machines;
  readonly gifts: Gifts;
  readonly calls: Calls;
  readonly toys: Toys;
  readonly bounties = new Bounties();
  readonly omens = new Omens();
  readonly senses = new Senses();
  /** What helps everybody now, and until which tick. */
  readonly boons = new Map<Boon, number>();
  /** The one that goes on, or that comes next. */
  wave: number;
  /** Whether something has changed that everybody has to be told. */
  isStale = true;
  readonly #events: NightEvents;
  readonly #people = new Map<number, Person>();

  constructor({ battle, plan, random, events }: ShiftSetup, wave: number) {
    const { world } = battle.stage;
    this.battle = battle;
    this.plan = plan;
    this.random = random;
    this.wave = wave;
    this.#events = events;
    this.grid = new HordeGrid(world, plan.area);
    this.horde = new Horde(world, this.grid, random);
    this.director = new Director(plan.breaches, this.grid, this.horde, random);
    this.mischief = new Mischief(battle, this.horde, random);
    this.doors = new Doors(plan.doors);
    this.machines = new Machines(plan.engines, battle, this.horde, random);
    this.gifts = new Gifts(random);
    this.calls = new Calls(battle, this.horde, random);
    this.toys = new Toys(battle, this.horde);
  }

  /** What makes this wave what it is. */
  get current(): WavePlan {
    return waveAt(this.wave);
  }

  get act(): number {
    return actOf(this.wave);
  }

  /** Those who can do something. */
  get standing(): Fighter[] {
    return this.battle.fighters.filter(({ isAlive, isDown }) => isAlive && !isDown);
  }

  personOf(id: number): Person {
    const known = this.#people.get(id) ?? new Person(this.wave);
    this.#people.set(id, known);
    return known;
  }

  /** Something helps everybody for a while. */
  bless(boon: Boon): void {
    this.boons.set(boon, this.battle.tick + BOON_TICKS[boon]);
    this.isStale = true;
  }

  /** Everybody is told that one of the dead lies still, who has gone from the horde already. */
  tellFall({ id }: Zombie, means: FallMeans, yaw: number): void {
    this.#events.fell({ tick: this.battle.tick, zombieId: id, means, yaw });
    this.isStale = true;
  }

  /** One of them comes to its end without anybody's help. */
  lose(zombie: Zombie, means: FallMeans): void {
    this.horde.remove(zombie.id);
    this.bounties.forget(zombie.id);
    this.tellFall(zombie, means, zombie.yaw);
  }
}
