import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { GRAVITY } from "@rookmarch/shared/combat/bullet";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { Pool } from "@rookmarch/shared/night/night-state";
import { KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { type Battle, FIRST_FOE_ID } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Shooter } from "../match/projectiles.ts";
import type { Horde } from "./horde.ts";
import { Pools } from "./pools.ts";
import { type Deed, DeedKind } from "./tricks/trick.ts";
import { sizeOf, type Zombie } from "./zombie.ts";

/** How far a siren drives the dead on, and for how long. */
const FRENZY = { metres: 28, ticks: TICKS_PER_SECOND * 10 } as const;

/** What one does that bursts, to people and to its own kind, which it was lured into. Metres. */
const SPLASH = { metres: 3.6, people: 38, dead: 190 } as const;
/** Whoever wades through what is left of it is hurt so often. */
const WADING = { everyTicks: TICKS_PER_SECOND / 2, damage: 5 } as const;

const SHELL_SPEED = 48;
/** The muzzle, as on something as large as a soldier. */
const MUZZLE = { up: 1.15, aside: 0.45, ahead: 0.8 } as const;

/** What the special and the large ones do to everybody else. */
export class Mischief {
  readonly #battle: Battle;
  readonly #horde: Horde;
  readonly #pools = new Pools();

  constructor(battle: Battle, horde: Horde) {
    this.#battle = battle;
    this.#horde = horde;
  }

  get pools(): readonly Pool[] {
    return this.#pools.all;
  }

  /** Lets a tick pass for those who are held or wade through something. True when a pool has dried up. */
  step(fighters: readonly Fighter[]): boolean {
    const { tick } = this.#battle;
    const { pinned } = this.#horde;
    for (const fighter of fighters) {
      fighter.pin(pinned.has(fighter.id));
      const isWading = fighter.isAlive && !fighter.isDown && this.#pools.isIn(fighter.soldier.body.feet);
      if (isWading && tick % WADING.everyTicks === 0) {
        this.#maul(null, fighter, WADING.damage);
        fighter.slow();
      }
    }
    return this.#pools.dry(tick);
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
        this.#fire(zombie, deed.target);
        break;
      case DeedKind.maul: {
        const victim = this.#battle.fighters.find(({ id }) => id === deed.preyId);
        if (victim !== undefined) {
          this.#maul(zombie, victim, deed.damage);
          if (deed.push !== null) {
            victim.shove(deed.push);
          }
        }
        break;
      }
    }
  }

  excite({ feet }: Zombie): void {
    this.#horde.excite(feet, FRENZY.metres, FRENZY.ticks);
  }

  /** A drowned one bursts. What that does to others of the dead is to the credit of whoever shot it. */
  spill({ feet }: Zombie, culprit: Shooter): void {
    this.#pools.spill(feet, this.#battle.tick);
    this.#battle.explodeFor(culprit, Weapon.bile, [feet[0], feet[1] + 0.9, feet[2]]);
    for (const fighter of this.#battle.fighters) {
      const share = splashAt(feet, fighter.soldier.body.feet);
      if (share > 0 && fighter.isAlive) {
        this.#maul(null, fighter, SPLASH.people * share);
        fighter.slow();
      }
    }
    for (const { id, feet: near } of Array.from(this.#horde.zombies)) {
      const damage = SPLASH.dead * splashAt(feet, near);
      if (damage > 0) {
        const injury = { shooter: culprit, from: feet, victimId: FIRST_FOE_ID + id, damage, part: null };
        this.#battle.injure({ ...injury, means: KillMeans.blast, weapon: Weapon.bile });
      }
    }
  }

  #maul(zombie: Zombie | null, victim: Fighter, damage: number): void {
    const from = zombie?.feet ?? victim.soldier.body.feet;
    const shooter = zombie === null ? { id: FIRST_FOE_ID, team: null, tankId: null } : shooterOf(zombie);
    const cause = { means: KillMeans.mauled, weapon: null, part: null };
    this.#battle.injure({ shooter, from, victimId: victim.id, damage, ...cause });
  }

  /** Throws a shell so high that it comes down where somebody stood. */
  #fire(zombie: Zombie, target: Position): void {
    const { feet, yaw } = zombie;
    const size = sizeOf(zombie);
    const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
    const from: Position = [
      feet[0] + (cos * MUZZLE.aside - sin * MUZZLE.ahead) * size,
      feet[1] + MUZZLE.up * size,
      feet[2] + (-sin * MUZZLE.aside - cos * MUZZLE.ahead) * size,
    ];
    const [x, y, z] = [target[0] - from[0], target[1] + 0.5 - from[1], target[2] - from[2]];
    const seconds = Math.max(0.1, Math.hypot(x, z) / SHELL_SPEED);
    const velocity: Position = [x / seconds, y / seconds + (GRAVITY * seconds) / 2, z / seconds];
    this.#battle.fireFor(shooterOf(zombie), { weapon: Weapon.ironGun, position: from, velocity });
  }
}

function shooterOf({ id }: Zombie): Shooter {
  return { id: FIRST_FOE_ID + id, team: null, tankId: null };
}

/** How much of a splash reaches someone, from 1 to 0. */
function splashAt([x, y, z]: Position, feet: Position): number {
  return Math.max(0, 1 - Math.hypot(feet[0] - x, feet[1] - y, feet[2] - z) / SPLASH.metres);
}
