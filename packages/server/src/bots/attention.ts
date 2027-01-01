import { chestOf } from "@rookmarch/shared/combat/hit-boxes";
import { lookAlong, shortestTurn } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { TankPose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";

import type { Look } from "./aim.ts";
import { clarityOf, hasLampsLit, isInSight, metresBetween, type Person, type Scene } from "./scene.ts";

/** Metres. */
const TANK_SIGHT = 70;
/** Nobody comes this near unnoticed. */
const PRESENCE = 5;
/** Radians to either side of where a bot looks. */
const FIELD_OF_VIEW = 1.05;
/** From how far whoever lies on the ground is noticed, as a share of the usual distance. */
const LYING_SHARE = 0.65;
const ALERT_TICKS = TICKS_PER_SECOND * 1.5;
/** How long a bot remembers where it lost sight of someone. */
const MEMORY_TICKS = TICKS_PER_SECOND * 2.5;

/** The middle of a tank that a rocket is aimed at, over its tracks. */
const TANK_MIDDLE = 1.1;

/** An enemy that a bot has seen. */
export type Target = {
  id: number;
  /** Where they were seen last, by their feet. */
  person: Person;
  isVisible: boolean;
  /** The tick since when, and until when, they were in sight. */
  since: number;
  seenAt: number;
};

/** What there is to notice, and what hides it. */
export type Surroundings = Pick<Scene, "tick" | "world" | "people" | "vehicles" | "clarity" | "lit" | "isSmokeBetween">;

/** From where and which way somebody looks, and for whom. */
type Viewer = { team: Team; eyes: Position; look: Look };

/** A bot's eyes and ears. */
export class Attention {
  /** How far it notices people, in metres. */
  readonly #sight: number;
  #target: Target | null = null;
  #tank: TankPose | null = null;
  #alert: { place: Position; until: number } | null = null;

  constructor(sight: number) {
    this.#sight = sight;
  }

  get target(): Target | null {
    return this.#target;
  }

  /** A manned tank of the enemy in sight. */
  get tank(): TankPose | null {
    return this.#tank;
  }

  /** Something over there needs a look. */
  alert(place: Position, tick: number): void {
    this.#alert = { place, until: tick + ALERT_TICKS };
  }

  /** Where a noise came from, null once it is old. */
  noiseAt(tick: number): Position | null {
    return this.#alert !== null && this.#alert.until > tick ? this.#alert.place : null;
  }

  forget(): void {
    this.#target = null;
    this.#tank = null;
    this.#alert = null;
  }

  /** Looks for enemies. Not needed in every tick. */
  look(scene: Surroundings, viewer: Viewer): void {
    this.#tank = this.#nearestTank(scene, viewer);
    const seen = this.#nearestEnemy(scene, viewer);
    if (seen !== null) {
      const isKnown = this.#target?.id === seen.id;
      const since = isKnown && this.#target !== null ? this.#target.since : scene.tick;
      this.#target = { id: seen.id, person: seen, isVisible: true, since, seenAt: scene.tick };
      return;
    }
    if (this.#target !== null) {
      const isOver =
        scene.tick - this.#target.seenAt > MEMORY_TICKS || !scene.people.some(({ id }) => id === this.#target?.id);
      this.#target = isOver ? null : { ...this.#target, isVisible: false };
    }
  }

  /** Follows whoever is in sight between two looks. */
  follow({ people }: Surroundings): void {
    if (this.#target?.isVisible === true) {
      const person = people.find(({ id }) => id === this.#target?.id);
      this.#target = person === undefined ? null : { ...this.#target, person };
    }
  }

  #nearestEnemy(scene: Surroundings, { team, eyes, look }: Viewer): Person | null {
    const known = this.#target?.id;
    const isNoticed = (person: Person, metres: number): boolean => {
      const { yaw } = lookAlong([person.feet[0] - eyes[0], 0, person.feet[2] - eyes[2]]);
      return metres < PRESENCE || person.id === known || Math.abs(shortestTurn(look.yaw, yaw)) < FIELD_OF_VIEW;
    };
    return (
      scene.people
        .filter((person) => person.team !== team)
        .map((person) => ({ person, metres: metresBetween(eyes, person.feet) }))
        .filter(
          ({ person, metres }) =>
            metres < this.#sight * clarityOf(scene, person.isLit) * (this.#isLow(person) ? LYING_SHARE : 1) &&
            isNoticed(person, metres),
        )
        .toSorted((one, other) => one.metres - other.metres)
        // The walls are looked at last, as that costs the most.
        .find(({ person }) => isInSight(scene, eyes, chestOf(person)))?.person ?? null
    );
  }

  /** Nobody loses sight of somebody because they lie down. */
  #isLow({ id, isProne }: Person): boolean {
    return isProne && this.#target?.id !== id;
  }

  #nearestTank(scene: Surroundings, { team, eyes }: Viewer): TankPose | null {
    return (
      scene.vehicles.tanks
        .filter((tank) => tank.team !== team && tank.health > 0)
        .filter(({ driverId, gunnerId }) => driverId !== null || gunnerId !== null)
        .filter(({ place, driverId }) => {
          return metresBetween(eyes, place) < TANK_SIGHT * clarityOf(scene, hasLampsLit(scene, driverId));
        })
        .find((tank) => isInSight(scene, eyes, middleOf(tank))) ?? null
    );
  }
}

export function middleOf({ place: [x, y, z] }: TankPose): Position {
  return [x, y + TANK_MIDDLE, z];
}
