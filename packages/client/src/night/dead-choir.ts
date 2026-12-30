import { BreachKind } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { isHeavy, ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

import { NightSound } from "../audio/night-voices.ts";
import type { Sounds } from "../audio/sounds.ts";
import type { Hearing } from "../play/spectacle.ts";
import type { Stance } from "../scene/zombies/zombie-rig.ts";
import type { ShownZombie } from "../scene/zombies/zombies-view.ts";
import { CALLS, Cry } from "./dead-voices.ts";

/** So many of the nearest are heard one by one. More would only be noise. */
const SOLOISTS = 6;
const HEARD_METRES = 45;
/** How long each keeps quiet between two calls, in seconds. */
const SILENCE = { least: 2.2, most: 6.5 } as const;

/** What is heard where one comes in. */
const ENTRANCES: Readonly<Record<BreachKind, NightSound>> = {
  [BreachKind.window]: NightSound.pane,
  [BreachKind.ground]: NightSound.burrow,
  [BreachKind.ceiling]: NightSound.plaster,
  [BreachKind.chimney]: NightSound.soot,
  [BreachKind.lift]: NightSound.liftBell,
  [BreachKind.drawer]: NightSound.drawer,
};
/** Those that come in at the same time would only drown each other out. */
const ENTRANCE = { every: 0.3, metres: 28 } as const;
/** These make no sound until it is too late. */
const SILENT: ReadonlySet<ZombieAction> = new Set([ZombieAction.freeze, ZombieAction.rise]);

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
      if (isStriking || (left <= 0 && !SILENT.has(stance.action))) {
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
  #warn({ action, kind, feet, breach }: Stance, sounds: Sounds, ears: Position): void {
    switch (action) {
      case ZombieAction.howl:
        if (kind === ZombieKind.howler) {
          sounds.handSiren(feet);
        } else {
          sounds.cry(CALLS[kind], feet);
        }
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
        this.#enter(ENTRANCES[breach], feet, sounds, ears);
        if (isHeavy(kind)) {
          sounds.cry(CALLS[kind], feet);
        }
        break;
      case ZombieAction.slam:
      case ZombieAction.hurl:
        sounds.cry(CALLS[kind], feet);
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
      case ZombieAction.ring:
        sounds.night(NightSound.deskBell, feet);
        break;
      case ZombieAction.sing:
        sounds.cry(Cry.highNote, feet);
        break;
      case ZombieAction.deal:
        sounds.night(NightSound.card, feet);
        break;
      case ZombieAction.plead:
        sounds.cry(Cry.plea, feet);
        break;
      case ZombieAction.freeze:
        if (kind === ZombieKind.patient) {
          sounds.night(NightSound.caught, feet);
        }
        break;
      case ZombieAction.walk:
      case ZombieAction.swipe:
      case ZombieAction.climb:
      case ZombieAction.stagger:
      case ZombieAction.dance:
        break;
    }
  }

  #enter(sound: NightSound, feet: Position, sounds: Sounds, ears: Position): void {
    if (this.#untilEntrance <= 0 && distance(feet, ears) < ENTRANCE.metres) {
      this.#untilEntrance = ENTRANCE.every;
      sounds.night(sound, feet);
    }
  }
}

function distance(one: Position, other: Position): number {
  return Math.hypot(one[0] - other[0], one[1] - other[1], one[2] - other[2]);
}
