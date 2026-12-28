import { Weapon } from "@rookmarch/shared/combat/arsenal";
import { bulletAlong } from "@rookmarch/shared/combat/bullet";
import type { Position } from "@rookmarch/shared/movement/collision";
import { Call } from "@rookmarch/shared/night/stores";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Random } from "../bots/aim.ts";
import type { Battle } from "../match/battle.ts";
import type { Shooter } from "../match/projectiles.ts";
import type { Horde } from "./horde.ts";

type Gun = {
  weapon: Weapon;
  shells: number;
  /** Until the first one is on its way, and between two of them. */
  afterTicks: number;
  everyTicks: number;
  /** How near to people it may come down, and how far it strays, in metres. */
  sparesMetres: number;
  strays: number;
};
const GUNS: Readonly<Record<typeof Call.barrage | typeof Call.blockbuster, Gun>> = {
  [Call.barrage]: {
    ...{ weapon: Weapon.barrage, shells: 12, afterTicks: TICKS_PER_SECOND * 2, everyTicks: TICKS_PER_SECOND / 2 },
    ...{ sparesMetres: 8, strays: 2.5 },
  },
  [Call.blockbuster]: {
    ...{ weapon: Weapon.blockbuster, shells: 1, afterTicks: TICKS_PER_SECOND * 3.5, everyTicks: 0 },
    ...{ sparesMetres: 17, strays: 0 },
  },
};

/** From how high they come, in metres, and how fast. */
const DROP = { metres: 70, speed: 95 } as const;
/** So near to each other the dead count as a crowd, in metres. */
const CROWD_METRES = 7;

/** What people have asked for by telephone, and what is still on its way. */
export class Calls {
  readonly #battle: Battle;
  readonly #horde: Horde;
  readonly #random: Random;
  #due: { at: number; gun: Gun; caller: Shooter }[] = [];

  constructor(battle: Battle, horde: Horde, random: Random) {
    this.#battle = battle;
    this.#horde = horde;
    this.#random = random;
  }

  order(call: keyof typeof GUNS, caller: Shooter): void {
    const gun = GUNS[call];
    for (let shell = 0; shell < gun.shells; shell += 1) {
      this.#due.push({ at: this.#battle.tick + gun.afterTicks + shell * gun.everyTicks, gun, caller });
    }
  }

  step(people: readonly Position[]): void {
    const { tick } = this.#battle;
    const falling = this.#due.filter(({ at }) => at <= tick);
    this.#due = this.#due.filter(({ at }) => at > tick);
    for (const { gun, caller } of falling) {
      const target = this.#worstPlace(gun, people);
      if (target === null) {
        // Nobody is there to be shelled yet. It would be a pity about the shell.
        this.#due.push({ at: tick + TICKS_PER_SECOND, gun, caller });
      } else {
        const from: Position = [target[0], target[1] + DROP.metres, target[2]];
        this.#battle.fireFor(caller, bulletAlong(gun.weapon, from, [0, -1, 0], DROP.speed));
      }
    }
  }

  /** Where most of the dead stand together, and no people. */
  #worstPlace({ sparesMetres, strays }: Gun, people: readonly Position[]): Position | null {
    const all = Array.from(this.#horde.zombies, (zombie) => zombie.feet);
    const candidates = all
      .filter((spot) => people.every((place) => away(place, spot) > sparesMetres))
      .map((spot) => ({ spot, count: all.filter((other) => away(other, spot) < CROWD_METRES).length }));
    const most = Math.max(0, ...candidates.map(({ count }) => count));
    const worst = candidates.filter(({ count }) => count >= most * 0.7);
    const feet = worst[Math.floor(this.#random() * worst.length)]?.spot;
    if (feet === undefined) {
      return null;
    }
    const turn = this.#random() * Math.PI * 2;
    return [feet[0] + Math.cos(turn) * strays, feet[1], feet[2] + Math.sin(turn) * strays];
  }
}

function away(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[2] - other[2]);
}
