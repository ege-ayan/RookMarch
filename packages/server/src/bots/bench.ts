import { PRESETS, type Trade } from "@rookmarch/shared/combat/loadouts";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { ShotNews } from "@rookmarch/shared/protocol/server-message";
import type { BotPlan } from "@rookmarch/shared/room-plan";
import type { Team } from "@rookmarch/shared/team";
import type { BlockPlace } from "@rookmarch/shared/world/voxel-world";

import type { Arena } from "../match/arena.ts";
import type { Battle } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import { freeName, isNameOf } from "./names.ts";

/** A bot as far as its team needs to know it. */
export type Member = { name: string; readonly fighter: Fighter; readonly plan: BotPlan };

/** All bots of a match, whatever is played in it. */
export type Bots = {
  readonly bots: readonly Member[];
  /** Lets the first of these play for a team, as many as there are places. */
  staff: (team: Team, plans: readonly BotPlan[], places: number, freeId: () => number) => void;
  /** Lets every bot give its command for the next tick. */
  think: () => void;
  /** The next match begins, in a world that is whole and maybe for another team. */
  restart: (arena: Arena) => void;
  /** Someone fires. */
  heard: (shot: ShotNews) => void;
  hurt: (victimId: number, from: Position) => void;
  /** People have pointed something out to a team. */
  heed: (team: Team, place: Position) => void;
  /** The ground at these blocks has changed. */
  changed: (places: readonly BlockPlace[]) => void;
};

type Hiring<One extends Member> = {
  /** What somebody takes who has no trade of their own. */
  tradeFor: (team: Team) => Trade;
  member: (name: string, fighter: Fighter, plan: BotPlan) => One;
};

/** Brings bots into a battle and out of it again, as people leave them places. */
export class Bench<One extends Member> {
  readonly #battle: Battle;
  readonly #hiring: Hiring<One>;
  readonly #members = new Map<number, One>();

  constructor(battle: Battle, hiring: Hiring<One>) {
    this.#battle = battle;
    this.#hiring = hiring;
  }

  get members(): One[] {
    return Array.from(this.#members.values());
  }

  member(id: number): One | undefined {
    return this.#members.get(id);
  }

  sizeOf(team: Team): number {
    return this.#of(team).length;
  }

  staff(team: Team, plans: readonly BotPlan[], places: number, freeId: () => number): void {
    for (const bot of this.#of(team).filter(({ plan }) => !plans.includes(plan))) {
      this.#discharge(bot);
    }
    const wanted = Math.min(places, plans.length);
    while (this.sizeOf(team) > wanted) {
      this.#dismiss(team);
    }
    const employed = new Set(this.members.map(({ plan }) => plan));
    const missing = plans.filter((plan) => !employed.has(plan));
    for (const plan of missing.slice(0, wanted - this.sizeOf(team))) {
      this.recruit(freeId(), team, plan);
    }
  }

  recruit(id: number, team: Team, plan: BotPlan): void {
    const trade = plan.trade ?? this.#hiring.tradeFor(team);
    const { fighter } = this.#battle.enlist(id, { team, loadouts: PRESETS[trade] });
    fighter.respawnsByItself = true;
    const taken = this.members.map(({ name }) => name);
    this.#members.set(id, this.#hiring.member(freeName(team, taken), fighter, plan));
  }

  /** Gives names of their country to those who play for another one now. */
  rename(): void {
    const names: string[] = [];
    for (const bot of this.members) {
      bot.name = isNameOf(bot.fighter.team, bot.name) ? bot.name : freeName(bot.fighter.team, names);
      names.push(bot.name);
    }
  }

  #of(team: Team): One[] {
    return this.members.filter(({ fighter }) => fighter.team === team);
  }

  /** Takes one bot out of a team, someone who waits to come back if there is one. */
  #dismiss(team: Team): void {
    const members = this.#of(team);
    const leaver = members.find(({ fighter }) => !fighter.isAlive) ?? members.at(-1);
    if (leaver !== undefined) {
      this.#discharge(leaver);
    }
  }

  #discharge({ fighter }: One): void {
    this.#members.delete(fighter.id);
    this.#battle.discharge(fighter);
  }
}
