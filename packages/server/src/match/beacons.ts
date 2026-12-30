import { BEACON_TICKS, type Beacon } from "@rookmarch/shared/beacons";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";

/** Nobody points anything out more often than this. */
const PAUSE_TICKS = TICKS_PER_SECOND * 0.75;

type Lit = Beacon & { team: Team; since: number };

/** What people have pointed out to their teams, the last word of each. */
export class Beacons {
  readonly #lit = new Map<number, Lit>();

  /** False for somebody who has only just pointed something out. */
  add(beacon: Beacon & { team: Team }, tick: number): boolean {
    const last = this.#lit.get(beacon.playerId);
    if (last !== undefined && tick - last.since < PAUSE_TICKS) {
      return false;
    }
    this.#lit.set(beacon.playerId, { ...beacon, since: tick });
    return true;
  }

  /** What a team still sees. */
  seenBy(team: Team, tick: number): Beacon[] {
    return Array.from(this.#lit.values()).filter((beacon) => {
      return beacon.team === team && tick - beacon.since < BEACON_TICKS;
    });
  }

  clear(): void {
    this.#lit.clear();
  }
}
