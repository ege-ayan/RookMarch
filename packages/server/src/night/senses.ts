import type { HandWeapon } from "@rookmarch/shared/combat/arsenal";
import { heldFirearm, heldWeapon } from "@rookmarch/shared/combat/soldier";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";

import type { Fighter } from "../match/fighter.ts";
import type { Prey } from "./horde.ts";

/** How loud each thing is, and how fast somebody must be for it, in metres per second. */
const NOISE = { shot: 1, sprint: 0.6, step: 0.25, sprintSpeed: 5.2, stepSpeed: 2.6 } as const;
/** So long a shot is still in everybody's ears. */
const ECHO_TICKS = TICKS_PER_SECOND;

type Known = { weapon: HandWeapon; rounds: number; reloadTicks: number; loudUntil: number };

/** What there is to notice about people: how loud they are, and when they load an empty weapon. */
export class Senses {
  readonly #known = new Map<number, Known>();

  /** What the dead know of somebody in this tick. */
  preyOf({ id, soldier, look }: Fighter, tick: number): Prey {
    const { feet, velocity } = soldier.body;
    const isLoud = (this.#known.get(id)?.loudUntil ?? 0) > tick;
    const speed = Math.hypot(velocity[0], velocity[2]);
    const slowSteps = speed > NOISE.stepSpeed ? NOISE.step : 0;
    const steps = speed > NOISE.sprintSpeed ? NOISE.sprint : slowSteps;
    return { id, feet, yaw: look.yaw, noise: isLoud ? NOISE.shot : steps };
  }

  /** Lets a tick pass for somebody. True when they begin to load a weapon that is empty. */
  listen({ id, soldier: { arms } }: Fighter, tick: number): boolean {
    const { rounds, reloadTicks } = heldFirearm(arms);
    const weapon = heldWeapon(arms);
    const before = this.#known.get(id);
    const isSame = before?.weapon === weapon;
    const hasFired = isSame && rounds < before.rounds;
    const loudUntil = hasFired ? tick + ECHO_TICKS : (before?.loudUntil ?? 0);
    this.#known.set(id, { weapon, rounds, reloadTicks, loudUntil });
    return isSame && before.reloadTicks === 0 && reloadTicks > 0 && rounds === 0;
  }
}
