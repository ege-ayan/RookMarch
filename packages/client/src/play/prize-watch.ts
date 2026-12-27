import type { GameMap } from "@rookmarch/shared/maps/game-map";
import type { TankPose } from "@rookmarch/shared/protocol/poses";

/** Notices when a tank arrives that was not there from the start of a match. */
export class PrizeWatch {
  /** Those that are still to come, or were destroyed. */
  readonly #missing = new Set<number>();

  /** The tanks that have come since the last look. Whoever joins later is not told of those already there. */
  arrivals(tanks: readonly TankPose[], map: GameMap): TankPose[] {
    // Before the first word of the server there are none at all.
    if (tanks.length === 0) {
      this.#missing.clear();
      return [];
    }
    const arrived: TankPose[] = [];
    for (const [id, { comesAfter }] of map.tanks.entries()) {
      const tank = tanks.find((pose) => pose.id === id);
      if (tank === undefined && comesAfter !== undefined) {
        this.#missing.add(id);
      } else if (tank !== undefined && this.#missing.delete(id)) {
        arrived.push(tank);
      }
    }
    return arrived;
  }
}
