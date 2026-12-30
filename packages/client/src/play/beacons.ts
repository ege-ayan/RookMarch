import { BEACON_TICKS, type Beacon } from "@rookmarch/shared/beacons";
import { firstObstacle } from "@rookmarch/shared/maps/landscape";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import type { RosterEntry } from "@rookmarch/shared/protocol/server-message";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { ZONE_METRES } from "@rookmarch/shared/zones";

import type { Viewpoint } from "../scene/world-view.ts";
import type { ShownZone } from "../scene/zones/zones-view.ts";
import type { Tagged } from "./cast.ts";
import { along } from "./follow-view.ts";
import { TagLook } from "./name-tags.ts";

const LIFE_MS = (BEACON_TICKS / TICKS_PER_SECOND) * 1000;
/** Nobody can point out what is further away than this, in metres. */
const REACH = 500;
/** Signs have numbers below 0, as no player has. Those of zones, crates and weapons come before these. */
const FIRST_ID = -1000;
const SIGN_ABOVE = 1.6;

/** `age` is from 0 for a new one to 1 for one that is about to go out. */
export type ShownBeacon = Beacon & { age: number };

/** What the people of a team have pointed out to each other, the last word of each. */
export class Beacons {
  readonly #lit = new Map<number, Beacon & { since: number }>();

  hear(beacon: Beacon, now: number): void {
    this.#lit.set(beacon.playerId, { ...beacon, since: now });
  }

  shown(now: number): ShownBeacon[] {
    return Array.from(this.#lit.values())
      .map(({ playerId, place, since }) => ({ playerId, place, age: Math.max(0, (now - since) / LIFE_MS) }))
      .filter(({ age }) => age < 1);
  }

  forget(): void {
    this.#lit.clear();
  }
}

/** What somebody looks at, null for the sky. */
export function pointedAt(world: VoxelWorld, { eyes, yaw, pitch }: Viewpoint): Position | null {
  const far = along(eyes, directionOf(yaw, pitch), REACH);
  const hit = firstObstacle(world, eyes, far);
  // A little before the block, so that it is not inside of it.
  return hit === null ? null : along(eyes, directionOf(yaw, pitch), Math.max(0, hit.share * REACH - 0.1));
}

/** Who has pointed something out, what is there, and how far that is. */
export function beaconSigns(
  beacons: readonly ShownBeacon[],
  { roster, zones, eyes }: { roster: ReadonlyMap<number, RosterEntry>; zones: readonly ShownZone[]; eyes: Position },
): Tagged[] {
  return beacons.map(({ playerId, place }) => {
    const [x, y, z] = place;
    const zone = zones.find((one) => Math.hypot(one.place[0] - x, one.place[2] - z) < ZONE_METRES.across);
    const metres = `${Math.round(Math.hypot(x - eyes[0], z - eyes[2]))} m`;
    return {
      id: FIRST_ID - playerId,
      name: `${roster.get(playerId)?.name ?? "Someone"}: ${zone === undefined ? "" : `${zone.name} `}${metres}`,
      place: [x, y + SIGN_ABOVE, z],
      look: TagLook.beacon,
    };
  });
}
