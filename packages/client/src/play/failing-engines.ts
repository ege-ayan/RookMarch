import type { PlanePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import { OIL_TICKS, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";
import { planeTraits } from "@rookmarch/shared/vehicles/plane-traits";
import { MathUtils } from "three";

/** An engine that loses its oil runs for so long, and that of a lost aircraft dies within so many seconds. */
const DYING_SECONDS = { oil: OIL_TICKS / TICKS_PER_SECOND, lost: 2.5 } as const;
/** How quickly an engine misfires, in radians per second. The two do not go together, so that nobody can count it. */
const MISFIRES = [7, 11.3] as const;
/** What is left of the sound of an engine as it misfires. */
const COUGH = { loudness: 0.3, pitch: 0.8 } as const;
/** How much deeper an engine sounds just before it stops. */
const LOWEST = 0.62;

/** What is left of the sound of an engine, as shares of how loud and how high it is. */
export type EngineLeft = { loudness: number; pitch: number };
const ALL_LEFT: EngineLeft = { loudness: 1, pitch: 1 };

type Failure = { age: number; seconds: number };

/** Tells how the engines sound that were hit. Nobody is told how much oil others have left, but it runs out alike. */
export class FailingEngines {
  readonly #failures = new Map<number, Failure>();

  advance(planes: readonly PlanePose[], seconds: number): void {
    const failing = planes.filter(({ faults, health }) => faults[PlanePart.engine] || health === 0);
    for (const id of this.#failures.keys()) {
      if (!failing.some((plane) => plane.id === id)) {
        this.#failures.delete(id);
      }
    }
    for (const { id, health } of failing) {
      const { age, seconds: last } = this.#failures.get(id) ?? { age: 0, seconds: DYING_SECONDS.oil };
      const isNewlyLost = health === 0 && last !== DYING_SECONDS.lost;
      // It goes on from what was left of it.
      const from = isNewlyLost ? (age / last) * DYING_SECONDS.lost : age;
      this.#failures.set(id, { age: from + seconds, seconds: health === 0 ? DYING_SECONDS.lost : last });
    }
  }

  leftOf(plane: PlanePose): EngineLeft {
    const failure = this.#failures.get(plane.id);
    if (failure === undefined) {
      return ALL_LEFT;
    }
    const { age, seconds } = failure;
    const gone = Math.min(1, age / seconds);
    // The other engine goes on, unless the whole aircraft is lost.
    const sound = plane.health > 0 ? (planeTraits(plane).engines - 1) / planeTraits(plane).engines : 0;
    const beat = MISFIRES.reduce((sum, rate) => sum + Math.sin(age * rate), 0) / MISFIRES.length;
    const isMisfiring = gone < 1 && beat > MathUtils.lerp(0.7, -0.2, gone);
    const own = {
      loudness: (1 - gone ** 2) * (isMisfiring ? COUGH.loudness : 1),
      pitch: MathUtils.lerp(1, LOWEST, gone) * (isMisfiring ? COUGH.pitch : 1),
    };
    return {
      loudness: MathUtils.lerp(own.loudness, 1, sound),
      pitch: MathUtils.lerp(own.pitch, 1, sound),
    };
  }
}
