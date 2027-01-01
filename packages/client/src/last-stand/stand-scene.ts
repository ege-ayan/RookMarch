import type { StandPosition } from "@rookmarch/shared/last-stand/positions";
import type { StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { FallNews, ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import type { Team } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import type { Shelling } from "../night/battle-night.ts";
import { DeadBodies } from "../night/dead-bodies.ts";
import { DeadChoir } from "../night/dead-choir.ts";
import { hearHappenings } from "../night/death-sounds.ts";
import type { Stir } from "../night/night-scene.ts";
import type { Hearing } from "../play/spectacle.ts";
import { type Site, siteAt } from "../play/zone-scene.ts";
import type { Light } from "../scene/night/night-light.ts";
import type { ShownFallen } from "../scene/world-view.ts";
import { Holder } from "../scene/zones/holder.ts";
import type { ShownZone } from "../scene/zones/zones-view.ts";

/** Star shells burn so far from the position, where the dead come from, and much more often than over a battle. */
const FLARES = { metres: 28, every: 36 } as const;
const CORNERS: readonly FlatPlace[] = [
  [-1, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
];
/** The ground may have changed after so many seconds. */
const SURVEY_SECONDS = 2;
/** The lamp of a radio, while somebody calls with it and while nobody does. */
const LAMP = { metres: 5, calling: 1.1, calm: 0.35, color: new Color("#ff9a3a") } as const;

export function shellingOver({ at: [x, z] }: StandPosition): Shelling {
  const targets = CORNERS.map(([east, south]): FlatPlace => [x + east * FLARES.metres, z + south * FLARES.metres]);
  return { targets, every: FLARES.every };
}

/** Everything that only a last stand has to be seen and heard. */
export class StandScene {
  readonly position: StandPosition;
  readonly #world: VoxelWorld;
  readonly #bodies: DeadBodies;
  readonly #choir = new DeadChoir();
  #site: Site;
  #surveyIn = SURVEY_SECONDS;

  constructor(world: VoxelWorld, position: StandPosition) {
    this.position = position;
    this.#world = world;
    this.#bodies = new DeadBodies(world, []);
    this.#site = siteAt(world, position.at, position.metres);
  }

  /** Goes on by a frame. */
  advance(zombies: readonly ZombiePose[], falls: readonly FallNews[], seconds: number, hearing: Hearing): Stir {
    const happenings = this.#bodies.advance(zombies, falls, seconds);
    hearHappenings(happenings, hearing);
    this.#choir.sing(this.#bodies.up, happenings.begun, seconds, hearing);
    this.#surveyIn -= seconds;
    if (this.#surveyIn <= 0) {
      this.#surveyIn = SURVEY_SECONDS;
      this.#site = siteAt(this.#world, this.position.at, this.position.metres);
    }
    return { bursts: this.#bodies.takeBursts(), landed: happenings.landed };
  }

  get shown(): ShownFallen {
    return { zombies: this.#bodies.shown, pieces: this.#bodies.pieces };
  }

  get lights(): Light[] {
    return Array.from(this.#bodies.up.values(), ({ stance }) => stance)
      .filter(({ kind }) => kind === ZombieKind.howler)
      .map(({ feet: [x, y, z], action }) => {
        const strength = action === ZombieAction.howl ? LAMP.calling : LAMP.calm;
        return { place: [x, y + 1.7, z], metres: LAMP.metres, color: LAMP.color.clone().multiplyScalar(strength) };
      });
  }

  /** The position with the flag of those who hold it, which comes down while nobody does. */
  flagOf({ overrun }: StandState, team: Team): ShownZone {
    return {
      ...this.#site,
      name: this.position.name,
      kind: null,
      holder: Holder.friends,
      flag: team,
      raised: 1 - overrun,
      isContested: false,
    };
  }
}
