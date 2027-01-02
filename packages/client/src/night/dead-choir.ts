import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction } from "@rookmarch/shared/night/zombie-kinds";
import { ZOMBIE_TRAITS } from "@rookmarch/shared/night/zombie-traits";

import { NightSound } from "../audio/night-voices.ts";
import type { Sounds } from "../audio/sounds.ts";
import type { Hearing } from "../play/spectacle.ts";
import type { ShownZombie, Stance } from "../scene/zombies/shown-zombie.ts";
import { CALLS, Cry } from "./dead-voices.ts";

/** So many of the nearest are heard one by one. More would only be noise. */
const SOLOISTS = 6;
const HEARD_METRES = 45;
/** How long each keeps quiet between two calls, in seconds. */
const SILENCE = { least: 2.2, most: 6.5 } as const;

/** Those that come in at the same time would only drown each other out. */
const ENTRANCE = { every: 0.3, metres: 28 } as const;
/** Lets the dead be heard. */
export class DeadChoir {
  /** Seconds until each calls again, by id. */
  readonly #silent = new Map<number, number>();
  #untilEntrance = 0;

  /** `begun` are those that have just begun to do something else. */
  sing(
    zombies: ReadonlyMap<number, ShownZombie>,
    begun: ReadonlySet<number>,
    seconds: number,
    { sounds, ears }: Hearing,
  ): void {
    this.#untilEntrance -= seconds;
    this.#announce(zombies, begun, { sounds, ears });
    const near = Array.from(zombies, ([id, { stance }]) => ({ id, stance, metres: distance(stance.feet, ears) }))
      .filter(({ metres }) => metres < HEARD_METRES)
      .toSorted((one, other) => one.metres - other.metres)
      .slice(0, SOLOISTS);
    for (const { id, stance } of near) {
      const left = (this.#silent.get(id) ?? Math.random() * SILENCE.most) - seconds;
      const isStriking = stance.action === ZombieAction.swipe && begun.has(id);
      this.#silent.set(id, left);
      if (isStriking || (left <= 0 && stance.action !== ZombieAction.rise)) {
        const [x, y, z] = stance.feet;
        sounds?.cry(isStriking ? Cry.snarl : CALLS[stance.kind], [x, y + 1.6, z]);
        this.#silent.set(id, SILENCE.least + Math.random() * (SILENCE.most - SILENCE.least));
      }
    }
    for (const id of this.#silent.keys()) {
      if (!zombies.has(id)) {
        this.#silent.delete(id);
      }
    }
  }

  #announce(zombies: ReadonlyMap<number, ShownZombie>, begun: ReadonlySet<number>, { sounds, ears }: Hearing): void {
    for (const id of begun) {
      const stance = zombies.get(id)?.stance;
      if (stance !== undefined && sounds !== null) {
        this.#warn(stance, sounds, ears);
      }
    }
  }

  /** Each of these is heard by everybody, and by nobody mistaken for anything else. */
  #warn({ action, kind, feet }: Stance, sounds: Sounds, ears: Position): void {
    switch (action) {
      case ZombieAction.howl:
        sounds.handSiren(feet);
        break;
      case ZombieAction.stamp:
      case ZombieAction.stunned:
        sounds.cry(CALLS[kind], feet);
        break;
      case ZombieAction.charge:
        sounds.stampede(feet);
        break;
      case ZombieAction.rise:
        this.#dig(feet, sounds, ears);
        if (ZOMBIE_TRAITS[kind].isHeavy) {
          sounds.cry(CALLS[kind], feet);
        }
        break;
      case ZombieAction.walk:
      case ZombieAction.swipe:
      case ZombieAction.climb:
      case ZombieAction.stagger:
        break;
    }
  }

  #dig(feet: Position, sounds: Sounds, ears: Position): void {
    if (this.#untilEntrance <= 0 && distance(feet, ears) < ENTRANCE.metres) {
      this.#untilEntrance = ENTRANCE.every;
      sounds.night(NightSound.burrow, feet);
    }
  }
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
