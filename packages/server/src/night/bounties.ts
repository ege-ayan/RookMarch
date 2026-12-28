import { isBoss, isHeavy, isSpecial, type ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

/** What one of the dead is worth, for someone alone and in a group. */
const POT = { common: { alone: 40, together: 45 }, special: { alone: 100, together: 120 } } as const;
/** What everybody gets for a heavy one, whoever has done the most, and how much more with each hour of the night. */
const HEAVY_POINTS = {
  miniboss: { first: 400, perHour: 100 },
  boss: { first: 1500, perHour: 400 },
} as const;
/** On top for whoever has hit the head. */
const HEADSHOT_POINTS = 20;

type Kill = { kind: ZombieKind; hour: number; killerId: number; isHeadshot: boolean };

/** Remembers who has hurt which of the dead, and shares out what is paid for them. */
export class Bounties {
  /** The damage done to each by everyone. */
  readonly #damage = new Map<number, Map<number, number>>();

  hurt(zombieId: number, shooterId: number, damage: number): void {
    const shares = this.#damage.get(zombieId) ?? new Map<number, number>();
    shares.set(shooterId, (shares.get(shooterId) ?? 0) + damage);
    this.#damage.set(zombieId, shares);
  }

  /**
   * One half goes by the damage and the other one to all who are not dead, so that nobody has to
   * fight for a kill. Returns the points of each.
   */
  payFor(
    zombieId: number,
    { kind, hour, killerId, isHeadshot }: Kill,
    living: readonly number[],
    people: number,
  ): Map<number, number> {
    const shares = this.#damage.get(zombieId) ?? new Map<number, number>();
    this.#damage.delete(zombieId);
    if (isHeavy(kind)) {
      const { first, perHour } = isBoss(kind) ? HEAVY_POINTS.boss : HEAVY_POINTS.miniboss;
      return new Map(living.map((id) => [id, first + perHour * (hour - 1)]));
    }
    const pot = isSpecial(kind) ? POT.special : POT.common;
    const half = (people > 1 ? pot.together : pot.alone) / 2;
    const total = Array.from(shares.values()).reduce((sum, damage) => sum + damage, 0);
    const points = new Map(living.map((id) => [id, half / living.length]));
    const add = (id: number, more: number): void => {
      points.set(id, (points.get(id) ?? 0) + more);
    };
    for (const [id, damage] of shares) {
      add(id, total === 0 ? 0 : (half * damage) / total);
    }
    if (isHeadshot) {
      add(killerId, HEADSHOT_POINTS);
    }
    return points;
  }

  /** Nobody is paid for one that has gone by itself. */
  forget(zombieId: number): void {
    this.#damage.delete(zombieId);
  }
}
