import type { Position } from "@rookmarch/shared/movement/collision";
import { CrateKind, type CratePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";

import type { Fighter } from "./fighter.ts";

const LIFETIME_TICKS = TICKS_PER_SECOND * 90;
/** How many times a box of ammunition serves someone, and how much health is in one of medicine. */
const PORTIONS: Readonly<Record<BoxKind, number>> = { [CrateKind.ammunition]: 10, [CrateKind.medicine]: 500 };
const REACH_METRES: Readonly<Record<BoxKind, number>> = { [CrateKind.ammunition]: 2.5, [CrateKind.medicine]: 4 };
/** Nobody stands at a box and throws grenades without end. */
const PAUSE_TICKS = TICKS_PER_SECOND * 12;
/** Medicine works every so many ticks, and gives back so much. */
const CURE = { ticks: 6, health: 2 } as const;

export type BoxKind = typeof CrateKind.ammunition | typeof CrateKind.medicine;

/** A box that somebody has set down for their team. */
type Crate = {
  id: number;
  kind: BoxKind;
  ownerId: number;
  team: Team;
  place: Position;
  until: number;
  portions: number;
};

/** The boxes that lie about: those of ammunition and medicine that people set down, and those that belong to the map. */
export class Crates {
  /** Boxes of ammunition for everybody, which never run out. */
  readonly #depots: readonly Position[];
  #crates: Crate[] = [];
  /** Until when each soldier has had enough. */
  readonly #servedUntil = new Map<number, number>();

  constructor(depots: readonly Position[]) {
    this.#depots = depots;
  }

  get poses(): CratePose[] {
    return this.#crates.map(({ id, kind, team, place }) => ({ id, kind, team, place }));
  }

  /** Sets a box down. It takes the place of the last one of its kind by the same owner. */
  add(id: number, kind: BoxKind, owner: { id: number; team: Team }, place: Position, tick: number): void {
    const others = this.#crates.filter((crate) => crate.ownerId !== owner.id || crate.kind !== kind);
    const standing = { place, until: tick + LIFETIME_TICKS, portions: PORTIONS[kind] };
    this.#crates = [...others, { id, kind, ownerId: owner.id, team: owner.team, ...standing }];
  }

  /** Lets the boxes sink to the ground, wherever that is after a blast. */
  settle(onGround: (place: Position) => Position): void {
    this.#crates = this.#crates.map((crate) => ({ ...crate, place: onGround(crate.place) }));
  }

  /** Serves everyone who needs something and stands near a box. */
  step(tick: number, fighters: Iterable<Fighter>): void {
    this.#crates = this.#crates.filter(({ until, portions }) => until > tick && portions > 0);
    for (const fighter of fighters) {
      if (fighter.isAlive && fighter.berth === null) {
        this.#supply(fighter, tick);
        this.#cure(fighter, tick);
      }
    }
  }

  #supply(fighter: Fighter, tick: number): void {
    if ((this.#servedUntil.get(fighter.id) ?? 0) > tick) {
      return;
    }
    const crate = this.#crateFor(fighter, CrateKind.ammunition);
    const isAtBox =
      crate !== undefined || this.#depots.some((place) => isInReach(place, fighter, CrateKind.ammunition));
    if (isAtBox && fighter.resupply()) {
      this.#servedUntil.set(fighter.id, tick + PAUSE_TICKS);
      if (crate !== undefined) {
        crate.portions -= 1;
      }
    }
  }

  #cure(fighter: Fighter, tick: number): void {
    const crate = tick % CURE.ticks === 0 && fighter.isHurt ? this.#crateFor(fighter, CrateKind.medicine) : undefined;
    if (crate !== undefined) {
      fighter.heal(CURE.health);
      crate.portions -= CURE.health;
    }
  }

  #crateFor(fighter: Fighter, kind: BoxKind): Crate | undefined {
    return this.#crates.find((crate) => {
      return crate.kind === kind && crate.team === fighter.team && isInReach(crate.place, fighter, kind);
    });
  }
}

function isInReach(place: Position, { soldier }: Fighter, kind: BoxKind): boolean {
  const { feet } = soldier.body;
  const metres = Math.hypot(feet[0] - place[0], feet[1] - place[1], feet[2] - place[2]);
  return metres < REACH_METRES[kind];
}
