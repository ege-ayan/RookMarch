import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { bulletAlong } from "@rookmarch/shared/combat/bullet";
import type { EngineSite } from "@rookmarch/shared/maps/game-map";
import { groundedAt } from "@rookmarch/shared/maps/stage";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { standingAt } from "@rookmarch/shared/movement/player";
import type { WeaponEffect } from "@rookmarch/shared/night/afflictions";
import { ENGINE_TRAITS, EngineKind, type EngineState, EngineStatus } from "@rookmarch/shared/night/engines";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { firstBlock } from "@rookmarch/shared/world/raycast";

import type { Random } from "../bots/aim.ts";
import type { Battle } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Shooter } from "../match/projectiles.ts";
import type { Horde } from "./horde.ts";
import { sizeOf, type Zombie } from "./zombie.ts";

/** How often a trap bites, and what it does then: to the dead as a share of the health that is common in the wave. */
const BITES_EVERY = TICKS_PER_SECOND / 4;
type Bite = { dead: number; people: number; effect: WeaponEffect };
const BITES: Readonly<Partial<Record<EngineKind, Bite>>> = {
  [EngineKind.fence]: { dead: 0.22, people: 5, effect: { shockSeconds: 0.35 } },
  [EngineKind.saw]: { dead: 0.6, people: 12, effect: {} },
  [EngineKind.burner]: { dead: 0.2, people: 5, effect: { burn: { seconds: 4, share: 0.35 } } },
};

const WELL_HEALTH = 150;
/** The Clockwork Gunner stands on a post. In metres, and in ticks between two shots. */
const GUNNER = { height: 1.7, metres: 42, every: 6, strays: 0.02 } as const;
const CANNON = { height: 1, ahead: 1.4, balls: 26, wide: 0.14, high: 0.05 } as const;

/** What a machine has done to one of the dead. */
export type Bitten = { zombie: Zombie; damage: number; culpritId: number; effect: WeaponEffect };

/** Somebody who was careless with one. */
type Torn = { fighter: Fighter; damage: number };

type Running = { state: EngineState; owner: Shooter | null };

/** Everything on the map that works for whoever pays for it. */
export class Machines {
  readonly #sites: readonly EngineSite[];
  readonly #battle: Battle;
  readonly #horde: Horde;
  readonly #random: Random;
  readonly #running: Running[];
  /** Null after every change, until somebody asks. */
  #told: readonly EngineState[] | null = null;

  constructor(sites: readonly EngineSite[], battle: Battle, horde: Horde, random: Random) {
    this.#sites = sites;
    this.#battle = battle;
    this.#horde = horde;
    this.#random = random;
    this.#running = sites.map(({ kind }) => {
      const status = ENGINE_TRAITS[kind].needsPower ? EngineStatus.dead : EngineStatus.ready;
      return { state: { status, until: 0 }, owner: null };
    });
  }

  /** The very same list until one of them changes. */
  get states(): readonly EngineState[] {
    this.#told ??= this.#running.map(({ state }) => state);
    return this.#told;
  }

  /** What it costs to start one, null while that cannot be done. */
  priceOf(engine: number): number | null {
    const [site, running] = [this.#sites[engine], this.#running[engine]];
    return site === undefined || running?.state.status !== EngineStatus.ready ? null : ENGINE_TRAITS[site.kind].price;
  }

  /** Somebody has paid for one that is ready. */
  start(engine: number, buyer: Fighter): void {
    const [site, running] = [this.#sites[engine], this.#running[engine]];
    if (site === undefined || running === undefined) {
      return;
    }
    const { worksTicks, restsTicks } = ENGINE_TRAITS[site.kind];
    const { tick } = this.#battle;
    running.owner = { id: buyer.id, team: buyer.team, tankId: null };
    if (worksTicks > 0) {
      running.state = { status: EngineStatus.works, until: tick + worksTicks };
    } else if (restsTicks > 0) {
      running.state = { status: EngineStatus.rests, until: tick + restsTicks };
    } else {
      running.state = { status: EngineStatus.works, until: 0 };
    }
    this.#told = null;
    this.#begin(site, buyer, running.owner);
  }

  #begin(site: EngineSite, buyer: Fighter, owner: Shooter): void {
    const { worksTicks } = ENGINE_TRAITS[site.kind];
    switch (site.kind) {
      case EngineKind.generator:
        this.#connect();
        break;
      case EngineKind.bell:
        this.#horde.lure(this.#placeOf(site), worksTicks);
        break;
      case EngineKind.organ:
        this.#horde.enchant(ZombieAction.dance, worksTicks);
        break;
      case EngineKind.well:
        buyer.heal(WELL_HEALTH);
        break;
      case EngineKind.cannon:
        this.#fireCannon(site, owner);
        break;
      case EngineKind.cart:
        if (site.exit !== undefined) {
          buyer.place(standingAt(site.exit));
        }
        break;
      case EngineKind.fence:
      case EngineKind.saw:
      case EngineKind.burner:
      case EngineKind.gunner:
        break;
    }
  }

  /** There is power now for whatever waits for it. */
  #connect(): void {
    for (const running of this.#running) {
      if (running.state.status === EngineStatus.dead) {
        running.state = { status: EngineStatus.ready, until: 0 };
      }
    }
  }

  /** Lets a tick pass. `health` is what is common in the wave. */
  step(health: number, fighters: readonly Fighter[]): { bitten: Bitten[]; torn: Torn[] } {
    const { tick } = this.#battle;
    const bitten: Bitten[] = [];
    const torn: Torn[] = [];
    for (const [engine, site] of this.#sites.entries()) {
      const running = this.#running[engine];
      if (running === undefined || running.state.until === 0) {
        continue;
      }
      if (running.state.until <= tick) {
        this.#goOn(site, running);
      } else if (running.state.status === EngineStatus.works) {
        const { owner } = running;
        bitten.push(...this.#bite(site, owner?.id ?? -1, health));
        torn.push(...this.#tear(site, fighters));
        if (site.kind === EngineKind.gunner && tick % GUNNER.every === 0 && owner !== null) {
          this.#fireGunner(site, owner);
        }
      }
    }
    return { bitten, torn };
  }

  /** What a machine does to the dead in it now. */
  #bite(site: EngineSite, culpritId: number, health: number): Bitten[] {
    const bite = this.#biteOf(site);
    if (bite === null) {
      return [];
    }
    const { dead, effect } = bite;
    return Array.from(this.#horde.zombies)
      .filter((zombie) => isIn(site, zombie.feet, sizeOf(zombie)))
      .map((zombie) => ({ zombie, damage: dead * health, culpritId, effect }));
  }

  #tear(site: EngineSite, fighters: readonly Fighter[]): Torn[] {
    const damage = this.#biteOf(site)?.people ?? 0;
    return damage === 0
      ? []
      : fighters.filter(({ soldier }) => isIn(site, soldier.body.feet, 0.5)).map((fighter) => ({ fighter, damage }));
  }

  /** Null between two bites, and for what does not bite. */
  #biteOf({ kind }: EngineSite): Bite | null {
    return this.#battle.tick % BITES_EVERY === 0 ? (BITES[kind] ?? null) : null;
  }

  #goOn({ kind }: EngineSite, running: Running): void {
    const { restsTicks } = ENGINE_TRAITS[kind];
    const wasWorking = running.state.status === EngineStatus.works;
    running.state = wasWorking
      ? { status: EngineStatus.rests, until: this.#battle.tick + restsTicks }
      : { status: EngineStatus.ready, until: 0 };
    this.#told = null;
  }

  #placeOf({ at, level }: EngineSite): Position {
    return level === undefined ? groundedAt(this.#battle.stage.world, at) : [at[0], level, at[1]];
  }

  #fireGunner(site: EngineSite, owner: Shooter): void {
    const [x, y, z] = this.#placeOf(site);
    const muzzle: Position = [x, y + GUNNER.height, z];
    const seen = Array.from(this.#horde.zombies)
      .map((zombie) => {
        const { feet, hasLegs } = zombie;
        const chest: Position = [feet[0], feet[1] + (hasLegs ? 1.1 : 0.35) * sizeOf(zombie), feet[2]];
        return { chest, metres: Math.hypot(chest[0] - x, chest[2] - z) };
      })
      .filter(
        ({ metres, chest }) => metres < GUNNER.metres && firstBlock(this.#battle.stage.world, muzzle, chest) === null,
      )
      .toSorted((one, other) => one.metres - other.metres);
    const [target] = seen;
    if (target !== undefined) {
      const way = target.chest.map(
        (to, axis) => to - (muzzle[axis] ?? 0) + this.#strays(target.metres * GUNNER.strays),
      );
      const length = Math.max(0.1, Math.hypot(...way));
      const [byX = 0, byY = 0, byZ = 0] = way.map((by) => by / length);
      this.#battle.fireFor(owner, bulletAlong(Weapon.clockGun, muzzle, [byX, byY, byZ]));
    }
  }

  #fireCannon(site: EngineSite, owner: Shooter): void {
    const [x, y, z] = this.#placeOf(site);
    for (let ball = 0; ball < CANNON.balls; ball += 1) {
      const [byX, byY, byZ] = directionOf(site.yaw + this.#strays(CANNON.wide), this.#strays(CANNON.high));
      const from: Position = [x + byX * CANNON.ahead, y + CANNON.height, z + byZ * CANNON.ahead];
      this.#battle.fireFor(owner, bulletAlong(Weapon.grapeshot, from, [byX, byY, byZ]));
    }
  }

  /** Somewhere between so much to the one side and to the other. */
  #strays(most: number): number {
    return (this.#random() * 2 - 1) * most;
  }
}

/** Whether somebody stands where a machine does what it does, or touches it. */
function isIn({ reach }: EngineSite, [x, y, z]: Position, margin: number): boolean {
  if (reach === undefined) {
    return false;
  }
  const { from, to } = reach;
  return (
    x > from[0] - margin * 0.4 &&
    x < to[0] + margin * 0.4 &&
    z > from[2] - margin * 0.4 &&
    z < to[2] + margin * 0.4 &&
    y > from[1] - 1 &&
    y < to[1]
  );
}
