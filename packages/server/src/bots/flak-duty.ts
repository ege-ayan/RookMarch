import { Weapon } from "@rookmarch/shared/combat/arsenal";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerInput } from "@rookmarch/shared/movement/player";
import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import { teamOfPlane } from "@rookmarch/shared/vehicles/plane";

import { type Aim, lookToHit } from "./aim.ts";
import { isInSight, metresBetween, type Scene } from "./scene.ts";

/** Metres. */
const RANGE = 260;
/** Radians. */
const GOOD_ENOUGH = 0.035;
/** A gunner without anything to shoot at stays this long. */
const PATIENCE_TICKS = TICKS_PER_SECOND * 6;

/** The enemy's aircraft in the air. */
export function raiders({ vehicles }: Scene, team: Team): PlanePose[] {
  return vehicles.planes.filter(({ id, health, isParked }) => teamOfPlane(id) !== team && health > 0 && !isParked);
}

/** A bot at a gun against aircraft. */
export class FlakDuty {
  #last: { plane: PlanePose; tick: number } | null = null;
  #idleSince: number | null = null;

  /** What the gunner does in this tick. They leave once there is nothing to do. */
  serve(scene: Scene, team: Team, eyes: Position, aim: Aim): Pick<PlayerInput, "fire" | "use"> {
    const [plane] = raiders(scene, team).toSorted(
      (one, other) => metresBetween(eyes, one.place) - metresBetween(eyes, other.place),
    );
    if (plane === undefined) {
      this.#last = null;
      this.#idleSince ??= scene.tick;
      return { fire: false, use: scene.tick - this.#idleSince > PATIENCE_TICKS && scene.tick % 10 === 0 };
    }
    this.#idleSince = null;
    const wanted = lookToHit(Weapon.flak, eyes, plane.place, this.#velocityOf(plane, scene.tick));
    aim.turnTo(wanted, 0);
    const isClear = metresBetween(eyes, plane.place) < RANGE && isInSight(scene.world, eyes, plane.place);
    return { fire: isClear && aim.isWithin(wanted, GOOD_ENOUGH), use: false };
  }

  #velocityOf(plane: PlanePose, tick: number): Position {
    const last = this.#last;
    this.#last = { plane, tick };
    if (last === null || last.plane.id !== plane.id || last.tick === tick) {
      return [0, 0, 0];
    }
    const perSecond = TICKS_PER_SECOND / (tick - last.tick);
    return [
      (plane.place[0] - last.plane.place[0]) * perSecond,
      (plane.place[1] - last.plane.place[1]) * perSecond,
      (plane.place[2] - last.plane.place[2]) * perSecond,
    ];
  }
}
