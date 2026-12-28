import type { Position } from "@rookmarch/shared/movement/collision";
import { isHeavy, ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import { NightSound } from "../audio/night-voices.ts";
import type { Sounds } from "../audio/sounds.ts";
import type { Stance } from "../scene/zombies/zombie-rig.ts";
import type { ShownZombie } from "../scene/zombies/zombies-view.ts";
import { CALLS, Cry } from "./dead-voices.ts";

/** So many of the nearest are heard one by one. More would only be noise. */
const SOLOISTS = 6;
const HEARD_METRES = 45;
/** How long each keeps quiet between two calls, in seconds. */
const SILENCE = { least: 2.2, most: 6.5 } as const;

/** Lets the dead be heard. */
export class DeadChoir {
  /** Seconds until each calls again, by id. */
  readonly #silent = new Map<number, number>();

  /** `begun` are those that have just begun to do something else. */
  sing(
    zombies: ReadonlyMap<number, ShownZombie>,
    begun: ReadonlySet<number>,
    seconds: number,
    { sounds, ears }: { sounds: Sounds | null; ears: Position },
  ): void {
    const near = Array.from(zombies, ([id, { stance }]) => ({ id, stance, metres: distance(stance.feet, ears) }))
      .filter(({ metres }) => metres < HEARD_METRES)
      .toSorted((one, other) => one.metres - other.metres)
      .slice(0, SOLOISTS);
    for (const id of begun) {
      this.#warn(zombies.get(id)?.stance, sounds);
    }
    for (const { id, stance } of near) {
      const left = (this.#silent.get(id) ?? Math.random() * SILENCE.most) - seconds;
      const isStriking = stance.action === ZombieAction.swipe && begun.has(id);
      this.#silent.set(id, left);
      if (isStriking || left <= 0) {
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

  /** Each of these is heard by everybody, and by nobody mistaken for anything else. */
  #warn(stance: Stance | undefined, sounds: Sounds | null): void {
    if (stance === undefined || sounds === null) {
      return;
    }
    const { action, kind, feet } = stance;
    switch (action) {
      case ZombieAction.howl:
        this.#call(kind, feet, sounds);
        break;
      case ZombieAction.swell:
        sounds.cry(Cry.gurgle, feet);
        break;
      case ZombieAction.leap:
      case ZombieAction.pin:
        sounds.cry(Cry.hiss, feet);
        break;
      case ZombieAction.stamp:
      case ZombieAction.aim:
      case ZombieAction.stunned:
        sounds.cry(CALLS[kind], feet);
        break;
      case ZombieAction.charge:
        sounds.stampede(feet);
        break;
      case ZombieAction.rise:
        if (isHeavy(kind)) {
          sounds.cry(CALLS[kind], feet);
        }
        break;
      case ZombieAction.slam:
      case ZombieAction.hurl:
        sounds.cry(kind === ZombieKind.spitter ? Cry.gurgle : CALLS[kind], feet);
        break;
      case ZombieAction.breathe:
        sounds.night(NightSound.breath, feet);
        break;
      case ZombieAction.sink:
        sounds.night(NightSound.burrow, feet);
        break;
      case ZombieAction.cast:
        sounds.night(NightSound.mend, feet);
        break;
      case ZombieAction.weep:
        sounds.cry(Cry.sob, feet);
        break;
      case ZombieAction.walk:
      case ZombieAction.swipe:
      case ZombieAction.climb:
      case ZombieAction.stagger:
      case ZombieAction.dance:
        break;
    }
  }

  /** Each has its own way to bring others along. */
  #call(kind: ZombieKind, feet: Position, sounds: Sounds): void {
    if (kind === ZombieKind.howler) {
      sounds.handSiren(feet);
    } else if (kind === ZombieKind.drummer) {
      sounds.night(NightSound.drumRoll, feet);
    } else {
      sounds.cry(CALLS[kind], feet);
    }
  }
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
