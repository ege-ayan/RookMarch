import { HAND_WEAPONS, THROWN_WEAPONS, Weapon } from "@rookmarch/shared/combat/arsenal";
import { BodyPart } from "@rookmarch/shared/combat/hit-boxes";
import type { Position } from "@rookmarch/shared/movement/collision";
import { effectOf, joined, type WeaponEffect } from "@rookmarch/shared/night/afflictions";
import { Boon } from "@rookmarch/shared/night/boons";
import { Drink, type Drinks, hasDrink } from "@rookmarch/shared/night/drinks";
import { heatForce } from "@rookmarch/shared/night/heat";
import { polishedForce, temperEffect } from "@rookmarch/shared/night/polish";
import { waveAt } from "@rookmarch/shared/night/waves";
import { COMMONS, isBoss, isHeavy, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { FallMeans } from "@rookmarch/shared/protocol/night-messages";
import { type HitNews, HitPart, KillMeans } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import { FIRST_FOE_ID } from "../match/battle.ts";
import type { Fighter } from "../match/fighter.ts";
import type { Injury, Shooter } from "../match/projectiles.ts";
import type { StrikeResult } from "./horde.ts";
import { splashOf } from "./mischief.ts";
import { Hope } from "./person.ts";
import type { Shift } from "./shift.ts";
import { keepsTime } from "./tricks/foreman.ts";
import { tenderness, type Zombie } from "./zombie.ts";

/** More than anything can take. */
const DEADLY = 1_000_000;
/** How much more than usual a hit does because of a drink, and of a sure shot to those that it does not kill. */
const FORCES = { whiteLady: 1.5, blackVelvet: 1.35, lastWord: 3, sureShot: 2 } as const;
/** What a Bloody Mary gives for a kill, and for one with a blade. */
const SIPS = { shot: 8, blade: 20 } as const;
/** Whoever has had a Last Word takes along what is near. As a share of the common health, and in metres. */
const LAST_WORD = { share: 3, metres: 6 } as const;
/** What a Blue Blazer does to those around somebody who loads. */
const BLAZER: { share: number; metres: number; effect: WeaponEffect } = {
  share: 0.4,
  metres: 4,
  effect: { burn: { seconds: 3, share: 0.35 } },
};
/** So near to a clock that runs, death is only a break, and this is how long one takes. */
const BREAK = { metres: 14, ticks: Math.round(TICKS_PER_SECOND * 1.4) } as const;
/** What somebody has who got up by a kill. */
const SECOND_WIND_HEALTH = 60;

/** What nobody can have polished. It keeps up with the dead by itself. */
const ORDNANCE: readonly Weapon[] = [
  ...THROWN_WEAPONS,
  Weapon.clockwork,
  Weapon.blizzard,
  Weapon.barrage,
  Weapon.blockbuster,
  Weapon.chandelier,
  Weapon.clockGun,
];

type Hit = Pick<Injury, "shooter" | "from" | "damage" | "means" | "part">;

/** What is done to the dead, how much of it, and what comes of it. */
export class Wounds {
  readonly #shift: Shift;

  constructor(shift: Shift) {
    this.#shift = shift;
  }

  /** Somebody has hit one of them. */
  injured(injury: Injury): HitNews | null {
    const { shooter, victimId, damage, means, part, weapon } = injury;
    const zombie = this.#shift.horde.find(victimId - FIRST_FOE_ID);
    if (zombie === undefined) {
      return null;
    }
    const fighter = this.#shift.battle.fighters.find(({ id }) => id === shooter.id);
    const force = damage * this.#forceOf(fighter, zombie, injury);
    const effect = joined(effectOf(weapon), this.#temperOf(shooter.id, weapon));
    const { health } = zombie;
    const { isKill, isBlocked } = this.hurt(zombie, { ...injury, damage: force });
    if (isKill && fighter !== undefined && hasDrink(fighter.soldier.drinks, Drink.bloodyMary) && !fighter.isDown) {
      fighter.heal(means === KillMeans.blade ? SIPS.blade : SIPS.shot);
    } else if (!isKill) {
      this.#afflict(zombie, effect, injury);
    }
    this.#jump(zombie, effect, { ...injury, damage: force });
    return {
      part: isBlocked && zombie.hasHelmet ? HitPart.armour : hitPartOf(part),
      isKill,
      damage: force >= DEADLY ? health : force * tenderness(zombie),
    };
  }

  /** How much more than usual somebody's hit does there. */
  #forceOf(fighter: Fighter | undefined, { kind }: Zombie, { part, weapon }: Injury): number {
    if (part === BodyPart.sore && splashOf(kind) !== null) {
      return DEADLY;
    }
    if (fighter === undefined) {
      return 1;
    }
    const isSure = this.#shift.boons.has(Boon.sureShot);
    if (isSure && !isHeavy(kind)) {
      return DEADLY;
    }
    const { isDown, look, soldier } = fighter;
    const { heat } = this.#shift.personOf(fighter.id);
    // The pistol of somebody who is down is nobody's choice either.
    const grown = isDown || ORDNANCE.some((one) => one === weapon) ? this.#growth : this.#polishOf(fighter.id, weapon);
    const isTender = part === BodyPart.head || part === BodyPart.sore;
    return (
      grown *
      heatForce(heat) *
      drunkForce(soldier.drinks, { isTender, isDark: !look.light, isDown }) *
      (isSure ? FORCES.sureShot : 1)
    );
  }

  /** How much more than in the first wave the dead can take. */
  get #growth(): number {
    return this.#shift.current.health / waveAt(1).health;
  }

  #polishOf(id: number, weapon: Weapon | null): number {
    const own = HAND_WEAPONS.find((one) => one === weapon) ?? null;
    return polishedForce(this.#shift.personOf(id).polishOf(own));
  }

  #temperOf(id: number, weapon: Weapon | null): WeaponEffect {
    const own = HAND_WEAPONS.find((one) => one === weapon);
    return own === undefined || id >= FIRST_FOE_ID ? {} : temperEffect(own, this.#shift.personOf(id).polishOf(own));
  }

  /** Lets something take its share of one of them that is no weapon in anybody's hands. */
  wear(zombie: Zombie, culpritId: number, damage: number, effect: WeaponEffect = {}): void {
    const shooter = { id: culpritId, team: null, tankId: null };
    const hit = { shooter, from: zombie.feet, damage, means: KillMeans.shot, part: null };
    if (!this.hurt(zombie, hit).isKill) {
      this.#afflict(zombie, effect, hit);
    }
  }

  /** Somebody has gone down who does not go alone. */
  speakLastWord({ id, team, soldier }: Fighter): void {
    const { battle, current } = this.#shift;
    const [x, y, z] = soldier.body.feet;
    battle.explodeFor({ id: FIRST_FOE_ID, team, tankId: null }, Weapon.bile, [x, y + 0.8, z]);
    this.#around(soldier.body.feet, LAST_WORD.metres, (zombie) => {
      this.wear(zombie, id, current.health * LAST_WORD.share);
    });
  }

  /** Somebody loads an empty weapon, and everything around them catches fire. */
  blaze({ id, soldier }: Fighter): void {
    const { current } = this.#shift;
    this.#around(soldier.body.feet, BLAZER.metres, (zombie) => {
      this.wear(zombie, id, current.health * BLAZER.share, BLAZER.effect);
    });
  }

  #around(place: Position, metres: number, visit: (zombie: Zombie) => void): void {
    for (const zombie of Array.from(this.#shift.horde.zombies)) {
      if (metresBetween(zombie.feet, place) < metres) {
        visit(zombie);
      }
    }
  }

  #afflict(zombie: Zombie, effect: WeaponEffect, { shooter, from }: Pick<Injury, "shooter" | "from">): void {
    const [x, z] = [zombie.feet[0] - from[0], zombie.feet[2] - from[2]];
    const metres = Math.max(0.1, Math.hypot(x, z));
    const towards = [x / metres, z / metres] as const;
    const commonHealth = this.#shift.current.health;
    this.#shift.horde.afflict(zombie, effect, { culpritId: shooter.id, commonHealth, towards });
  }

  /** Lets what jumps from one to the next go on to those that are near. */
  #jump(first: Zombie, effect: WeaponEffect, hit: Hit): void {
    if (effect.chain === undefined) {
      return;
    }
    const { targets, metres, share } = effect.chain;
    const near = Array.from(this.#shift.horde.zombies)
      .filter((other) => other !== first && metresBetween(other.feet, first.feet) < metres)
      .toSorted((one, other) => metresBetween(one.feet, first.feet) - metresBetween(other.feet, first.feet))
      .slice(0, targets);
    for (const [index, zombie] of near.entries()) {
      const damage = hit.damage * share ** (index + 1);
      if (!this.hurt(zombie, { ...hit, damage, part: null }).isKill) {
        this.#afflict(zombie, effect, hit);
      }
    }
  }

  /** Takes so much from one of them, whatever the reason, with all that comes of it. */
  hurt(zombie: Zombie, hit: Hit): StrikeResult {
    const { horde, bounties } = this.#shift;
    const { shooter, damage, part } = hit;
    const { health } = zombie;
    if (horde.find(zombie.id) !== zombie) {
      // Something else in the same moment was quicker.
      return { isKill: false, isBlocked: false };
    }
    const result = horde.strike(zombie, { part, damage });
    if (shooter.id < FIRST_FOE_ID) {
      bounties.hurt(zombie.id, shooter.id, result.isBlocked ? 0 : Math.min(health, damage));
    }
    if (result.isKill) {
      this.#fell(zombie, hit);
    }
    this.#shift.isStale ||= isHeavy(zombie.kind);
    return result;
  }

  /** One of them lies still, at least for now. */
  #fell(zombie: Zombie, { shooter, from, means }: Hit): void {
    const { battle, director, gifts, mischief } = this.#shift;
    const yaw = Math.atan2(from[0] - zombie.feet[0], from[2] - zombie.feet[2]);
    this.#shift.tellFall(zombie, fallMeansOf(means), yaw);
    this.#reward(zombie, shooter, means === KillMeans.headshot);
    if (this.#isOnlyABreak(zombie)) {
      director.giveBreak(zombie, battle.tick + BREAK.ticks);
      return;
    }
    gifts.leave(zombie.kind, zombie.feet, battle.tick);
    mischief.spill(zombie, shooter);
    if (zombie.kind === ZombieKind.porter) {
      director.unpack(LUGGAGE, ZombieKind.creeper, zombie.feet);
    }
    if (isBoss(zombie.kind)) {
      this.#layAllToRest();
    }
  }

  #isOnlyABreak({ kind, feet, isOnSecondShift }: Zombie): boolean {
    const isCommon = COMMONS.some((one) => one === kind);
    return (
      isCommon &&
      !isOnSecondShift &&
      Array.from(this.#shift.horde.zombies).some((other) => {
        return other.kind === ZombieKind.foreman && keepsTime(other) && metresBetween(other.feet, feet) < BREAK.metres;
      })
    );
  }

  /** Without one of the great ones, nobody knows what the shift is for. */
  #layAllToRest(): void {
    const { director, horde, omens } = this.#shift;
    director.dismissAll();
    omens.clear();
    for (const zombie of Array.from(horde.zombies)) {
      this.#shift.lose(zombie, FallMeans.shot);
    }
  }

  #reward(zombie: Zombie, { id: killerId }: Shooter, isHeadshot: boolean): void {
    const { battle, bounties, boons, act } = this.#shift;
    const { fighters, tick } = battle;
    const living = fighters.filter(({ isAlive }) => isAlive).map(({ id }) => id);
    const kill = { kind: zombie.kind, act, killerId, isHeadshot };
    const factor = boons.has(Boon.doublePay) ? 2 : 1;
    for (const [id, points] of bounties.payFor(zombie.id, kill, living, fighters.length)) {
      this.#shift.personOf(id).points += points * factor;
    }
    const killer = fighters.find(({ id }) => id === killerId);
    if (killer !== undefined) {
      const person = this.#shift.personOf(killerId);
      person.warmUp(tick);
      if (killer.isDown && person.hope === Hope.kill) {
        killer.getUp(SECOND_WIND_HEALTH);
      }
    }
  }
}

/** How many come out of a trunk. */
const LUGGAGE = 3;

function drunkForce(
  drinks: Drinks,
  { isTender, isDark, isDown }: { isTender: boolean; isDark: boolean; isDown: boolean },
): number {
  return (
    (isTender && hasDrink(drinks, Drink.whiteLady) ? FORCES.whiteLady : 1) *
    (isDark && hasDrink(drinks, Drink.blackVelvet) ? FORCES.blackVelvet : 1) *
    (isDown && hasDrink(drinks, Drink.lastWord) ? FORCES.lastWord : 1)
  );
}

function metresBetween([x, y, z]: Position, to: Position): number {
  return Math.hypot(to[0] - x, to[1] - y, to[2] - z);
}

function hitPartOf(part: BodyPart | null): HitPart {
  return part === BodyPart.head || part === BodyPart.sore ? HitPart.head : HitPart.body;
}

function fallMeansOf(means: KillMeans): FallMeans {
  switch (means) {
    case KillMeans.headshot:
      return FallMeans.headshot;
    case KillMeans.blade:
      return FallMeans.blade;
    case KillMeans.blast:
    case KillMeans.crush:
    case KillMeans.crash:
    case KillMeans.downed:
      return FallMeans.blast;
    case KillMeans.shot:
    case KillMeans.fall:
    case KillMeans.mauled:
      return FallMeans.shot;
  }
}
