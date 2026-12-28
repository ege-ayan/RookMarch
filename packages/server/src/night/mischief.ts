import { ARSENAL, Weapon } from "@rookmarch/shared/combat/arsenal";
import { GRAVITY } from "@rookmarch/shared/combat/bullet";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Puddle } from "@rookmarch/shared/night/night-state";
import { PuddleKind } from "@rookmarch/shared/night/puddles";
import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";
import { type Battle, FIRST_FOE_ID } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Shooter } from "../match/projectiles.ts";
import type { Horde } from "./horde.ts";
import { Puddles } from "./puddles.ts";
import { type Deed, DeedKind } from "./tricks/trick.ts";
import { sizeOf, type Zombie } from "./zombie.ts";

/** How far a siren drives the dead on, and for how long. */
const FRENZY = { metres: 28, ticks: TICKS_PER_SECOND * 10 } as const;

/**
 * What one does that bursts: to people, and to its own kind, which it was lured into, as a share of the health
 * that is common in the wave. Metres. The satchel itself is what hurts people.
 */
type Splash = { metres: number; people: number; dead: number; weapon: Weapon; puddle: PuddleKind | null };
const SPLASHES: Readonly<Partial<Record<ZombieKind, Splash>>> = {
  [ZombieKind.drowned]: { metres: 3.6, people: 38, dead: 1.2, weapon: Weapon.bile, puddle: PuddleKind.bile },
  [ZombieKind.cinder]: { metres: 3.2, people: 16, dead: 0.7, weapon: Weapon.bile, puddle: PuddleKind.fire },
  [ZombieKind.frostbite]: { metres: 4, people: 14, dead: 0.3, weapon: Weapon.bile, puddle: PuddleKind.frost },
  [ZombieKind.courier]: { metres: 5, people: 0, dead: 2.4, weapon: Weapon.satchel, puddle: null },
};

/** Whoever stands in one of these is hurt so often. Those of the dead stay clear of their own. */
const STANDING_EVERY = TICKS_PER_SECOND / 2;
const PUDDLE_DAMAGE: Readonly<Record<PuddleKind, number>> = {
  [PuddleKind.bile]: 5,
  [PuddleKind.fire]: 9,
  [PuddleKind.frost]: 2,
  [PuddleKind.blaze]: 4,
};
/** What a fire of the people does to one of the dead that walks through it. */
const BLAZE = { burn: { seconds: 3, share: 0.3 } } as const;

/** The muzzle, as on something as large as a soldier. */
const MUZZLE = { up: 1.15, aside: 0.45, ahead: 0.8 } as const;
/** How high they aim: at the ground with what bursts, and else at the chest. */
const AIMS = { low: 0.5, high: 1.1 } as const;
/** Metres per second. */
const TOSSED_UP = 3.5;

/** What the special and the large ones do to everybody else. */
export class Mischief {
  readonly #battle: Battle;
  readonly #horde: Horde;
  readonly #random: Random;
  readonly #puddles = new Puddles();
  /** How hard all of this is, next to the first waves. */
  force = 1;
  commonHealth = 100;

  constructor(battle: Battle, horde: Horde, random: Random) {
    this.#battle = battle;
    this.#horde = horde;
    this.#random = random;
  }

  get puddles(): readonly Puddle[] {
    return this.#puddles.all;
  }

  /** Lets a tick pass for those who are held or stand in something. True when a puddle has come or gone. */
  step(fighters: readonly Fighter[]): boolean {
    const { tick } = this.#battle;
    const { pinned } = this.#horde;
    const isDue = tick % STANDING_EVERY === 0;
    for (const fighter of fighters) {
      fighter.pin(pinned.has(fighter.id));
      const puddle = isDue && fighter.isAlive && !fighter.isDown ? this.#puddles.at(fighter.soldier.body.feet) : null;
      if (puddle !== null) {
        this.#maul(null, fighter, PUDDLE_DAMAGE[puddle.kind]);
        fighter.slow();
      }
    }
    if (isDue) {
      this.#scorch();
    }
    return this.#puddles.step(tick);
  }

  /** Those of the dead catch fire that walk through what people have set alight. */
  #scorch(): void {
    for (const zombie of this.#horde.zombies) {
      const puddle = this.#puddles.at(zombie.feet);
      if (puddle?.kind === PuddleKind.blaze) {
        const culpritId = puddle.culpritId ?? FIRST_FOE_ID;
        this.#horde.afflict(zombie, BLAZE, { culpritId, commonHealth: this.commonHealth, towards: [0, 0] });
      }
    }
  }

  /** People set the ground on fire. */
  ignite(place: Position, culpritId: number): void {
    this.#puddles.lay(PuddleKind.blaze, place, this.#battle.tick, culpritId);
  }

  /** Carries out what one of them has done. */
  commit(deed: Exclude<Deed, { kind: typeof DeedKind.summon }>): void {
    const { zombie } = deed;
    switch (deed.kind) {
      case DeedKind.burst:
        this.spill(zombie, shooterOf(zombie));
        break;
      case DeedKind.breach:
        this.#battle.explodeFor(shooterOf(zombie), Weapon.horns, deed.place);
        break;
      case DeedKind.shell:
        for (let index = 0; index < deed.count; index += 1) {
          this.#fire(zombie, deed.weapon, this.#astray(deed.target, index === 0 ? deed.strays / 3 : deed.strays));
        }
        break;
      case DeedKind.maul:
        this.#strike(zombie, deed.preyId, deed.damage, deed.push);
        break;
      case DeedKind.quake:
        this.#shake(zombie, deed);
        break;
      case DeedKind.mend:
        for (const other of this.#near(zombie, deed.metres)) {
          other.health = Math.min(other.fullHealth, other.health + other.fullHealth * deed.share);
        }
        break;
      case DeedKind.spill:
        this.#puddles.layLater(deed.puddle, deed.place, this.#battle.tick + deed.inTicks);
        break;
      case DeedKind.drum:
        this.#horde.excite(zombie.feet, deed.metres, deed.ticks);
        break;
    }
  }

  #near(zombie: Zombie, metres: number): Zombie[] {
    return Array.from(this.#horde.zombies).filter(
      (other) => other !== zombie && away(zombie.feet, other.feet) < metres,
    );
  }

  #astray([x, y, z]: Position, metres: number): Position {
    const [turn, distance] = [this.#random() * Math.PI * 2, Math.sqrt(this.#random()) * metres];
    return [x + Math.cos(turn) * distance, y, z + Math.sin(turn) * distance];
  }

  #strike(zombie: Zombie, preyId: number, damage: number, push: Position | null): void {
    const victim = this.#battle.fighters.find(({ id }) => id === preyId);
    if (victim !== undefined) {
      this.#maul(zombie, victim, damage);
      if (push !== null && !this.#battle.standings.isOver) {
        victim.shove(push);
      }
    }
  }

  /** Whoever is in the air at that moment feels nothing of it. */
  #shake(zombie: Zombie, { metres, damage, push }: Extract<Deed, { kind: typeof DeedKind.quake }>): void {
    for (const fighter of this.#battle.fighters) {
      const { feet, isGrounded } = fighter.soldier.body;
      const share = 1 - away(zombie.feet, feet) / metres;
      if (share > 0 && isGrounded && fighter.isAlive && !fighter.isDown) {
        const [x, z] = [feet[0] - zombie.feet[0], feet[2] - zombie.feet[2]];
        const flat = Math.max(0.1, Math.hypot(x, z));
        const speed = push * (0.4 + share * 0.6);
        const thrown: Position = [(x / flat) * speed, TOSSED_UP, (z / flat) * speed];
        this.#strike(zombie, fighter.id, damage * (0.4 + share * 0.6), thrown);
      }
    }
  }

  excite({ feet }: Zombie): void {
    this.#horde.excite(feet, FRENZY.metres, FRENZY.ticks);
  }

  /** One of those that burst does so. What that does to others of the dead is to the credit of whoever shot it. */
  spill({ kind, feet }: Zombie, culprit: Shooter): void {
    const splash = splashOf(kind);
    if (splash === null) {
      return;
    }
    if (splash.puddle !== null) {
      this.#puddles.lay(splash.puddle, feet, this.#battle.tick);
    }
    this.#battle.explodeFor({ ...culprit, id: FIRST_FOE_ID }, splash.weapon, [feet[0], feet[1] + 0.9, feet[2]]);
    for (const fighter of this.#battle.fighters) {
      const share = splashAt(splash, feet, fighter.soldier.body.feet);
      if (share > 0 && splash.people > 0 && fighter.isAlive) {
        this.#maul(null, fighter, splash.people * share);
        fighter.slow();
      }
    }
    for (const { id, feet: near } of Array.from(this.#horde.zombies)) {
      const damage = splash.dead * this.commonHealth * splashAt(splash, feet, near);
      if (damage > 0) {
        const injury = { shooter: culprit, from: feet, victimId: FIRST_FOE_ID + id, damage, part: null };
        this.#battle.injure({ ...injury, means: KillMeans.blast, weapon: splash.weapon });
      }
    }
  }

  #maul(zombie: Zombie | null, victim: Fighter, damage: number): void {
    const from = zombie?.feet ?? victim.soldier.body.feet;
    const shooter = zombie === null ? { id: FIRST_FOE_ID, team: null, tankId: null } : shooterOf(zombie);
    const cause = { means: KillMeans.mauled, weapon: null, part: null };
    this.#battle.injure({ shooter, from, victimId: victim.id, damage: damage * this.force, ...cause });
  }

  /** Aims so high that it comes down where somebody stood. */
  #fire(zombie: Zombie, weapon: Weapon, target: Position): void {
    const { feet, yaw } = zombie;
    const { muzzleSpeed, blast } = ARSENAL[weapon];
    const size = sizeOf(zombie);
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const from: Position = [
      feet[0] + (cos * MUZZLE.aside - sin * MUZZLE.ahead) * size,
      feet[1] + MUZZLE.up * size,
      feet[2] + (-sin * MUZZLE.aside - cos * MUZZLE.ahead) * size,
    ];
    const height = blast === null ? AIMS.high : AIMS.low;
    const [x, y, z] = [target[0] - from[0], target[1] + height - from[1], target[2] - from[2]];
    const seconds = Math.max(0.1, Math.hypot(x, z) / muzzleSpeed);
    const velocity: Position = [x / seconds, y / seconds + (GRAVITY * seconds) / 2, z / seconds];
    this.#battle.fireFor(shooterOf(zombie), { weapon, position: from, velocity });
  }
}

export function splashOf(kind: ZombieKind): Splash | null {
  return SPLASHES[kind] ?? null;
}

function shooterOf({ id }: Zombie): Shooter {
  return { id: FIRST_FOE_ID + id, team: null, tankId: null };
}

/** How much of a splash reaches someone, from 1 to 0. */
function splashAt({ metres }: Splash, from: Position, to: Position): number {
  return Math.max(0, 1 - away(from, to) / metres);
}

function away([x, y, z]: Position, to: Position): number {
  return Math.hypot(to[0] - x, to[1] - y, to[2] - z);
}
