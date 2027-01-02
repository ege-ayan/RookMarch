import { type Bearing, wayTowards } from "@rookmarch/shared/last-stand/bearing";
import { Condition } from "@rookmarch/shared/last-stand/conditions";
import { BELL_TICKS, DeviceKind, type StandDevice } from "@rookmarch/shared/last-stand/devices";
import type { StandPosition } from "@rookmarch/shared/last-stand/positions";
import type { StandDrop, StandState } from "@rookmarch/shared/last-stand/stand-state";
import type { FlatPlace } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import type { FallNews, ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import { CrateKind, type CratePose } from "@rookmarch/shared/protocol/poses";
import { TICKS_PER_SECOND } from "@rookmarch/shared/rules";
import type { Team } from "@rookmarch/shared/team";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import { NightSound } from "../audio/night-voices.ts";
import type { Shelling } from "../night/battle-night.ts";
import { DeadBodies } from "../night/dead-bodies.ts";
import { DeadChoir } from "../night/dead-choir.ts";
import { Cry } from "../night/dead-voices.ts";
import { hearHappenings } from "../night/death-sounds.ts";
import type { Stir } from "../night/night-scene.ts";
import type { Tagged } from "../play/cast.ts";
import { TagLook } from "../play/name-tags.ts";
import type { Hearing } from "../play/spectacle.ts";
import { type Site, siteAt } from "../play/zone-scene.ts";
import { DeviceShape } from "../scene/devices/device-models.ts";
import type { ShownDevice } from "../scene/devices/devices-view.ts";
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

/** How a box of supplies comes down, in metres, and its lamp. */
const DROP = { perSecond: 7, sign: 1.4, lamp: { metres: 7, color: new Color("#9fd8ff").multiplyScalar(0.9) } } as const;
/** Signs have numbers below 0, as no player has. No other uses this one. */
const DROP_ID = -700;
/** A bell swings so many times a second, and is heard as often. */
const BELL_SWINGS = 0.9;
/** How high what is left of some wire is that is nearly worn out. */
const WORN_HEIGHT = 0.4;
/** From where a rush is heard, in metres from the position, and how many voices there are on each side. */
const ROAR = { metres: 32, voices: [-0.3, 0, 0.3], cries: [Cry.shriek, Cry.bellow, Cry.snarl] } as const;

export function shellingOver({ at: [x, z] }: StandPosition, condition: Condition): Shelling {
  if (condition === Condition.blackout) {
    return { targets: [], every: FLARES.every };
  }
  const targets = CORNERS.map(([east, south]): FlatPlace => [x + east * FLARES.metres, z + south * FLARES.metres]);
  return { targets, every: FLARES.every };
}

/** Everything that only a last stand has to be seen and heard. */
export class StandScene {
  #position: StandPosition;
  readonly #world: VoxelWorld;
  readonly #bodies: DeadBodies;
  readonly #choir = new DeadChoir();
  #site: Site;
  #surveyIn = SURVEY_SECONDS;
  #swing = 0;

  constructor(world: VoxelWorld, position: StandPosition) {
    this.#position = position;
    this.#world = world;
    this.#bodies = new DeadBodies(world, []);
    this.#site = siteAt(world, position.at, position.metres);
  }

  get position(): StandPosition {
    return this.#position;
  }

  /** Another position is the one to hold now. */
  moveTo(position: StandPosition): void {
    this.#position = position;
    this.#surveyIn = 0;
  }

  /** Lets the bells be heard that are rung. */
  ring(
    devices: readonly StandDevice[],
    { seconds, timeUntil }: { seconds: number; timeUntil: (tick: number) => number },
    { sounds }: Pick<Hearing, "sounds">,
  ): void {
    const before = Math.floor(this.#swing);
    this.#swing += seconds * BELL_SWINGS;
    if (Math.floor(this.#swing) === before) {
      return;
    }
    for (const { kind, place, readyAt } of devices) {
      if (kind === DeviceKind.bell && timeUntil(readyAt) > BELL_TICKS.rests / TICKS_PER_SECOND) {
        sounds?.night(NightSound.bell, place);
      }
    }
  }

  /** Goes on by a frame. */
  advance(zombies: readonly ZombiePose[], falls: readonly FallNews[], seconds: number, hearing: Hearing): Stir {
    const happenings = this.#bodies.advance(zombies, falls, seconds);
    hearHappenings(happenings, hearing);
    this.#choir.sing(this.#bodies.up, happenings.begun, seconds, hearing);
    this.#surveyIn -= seconds;
    if (this.#surveyIn <= 0) {
      this.#surveyIn = SURVEY_SECONDS;
      this.#site = siteAt(this.#world, this.#position.at, this.#position.metres);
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

  /** The dead shout as they come, so that one can hear from where. */
  roar(bearings: readonly Bearing[], { sounds }: Pick<Hearing, "sounds">): void {
    const [x, y, z] = this.#site.place;
    for (const bearing of bearings) {
      for (const [index, aside] of ROAR.voices.entries()) {
        const [towardsX, towardsZ] = wayTowards(bearing, aside);
        const place: Position = [x + towardsX * ROAR.metres, y + 1.5, z + towardsZ * ROAR.metres];
        sounds?.cry(ROAR.cries[index] ?? Cry.bellow, place);
      }
    }
  }

  /** The position with the flag of those who hold it, which comes down while nobody does. */
  flagOf({ overrun }: StandState, team: Team): ShownZone {
    return {
      ...this.#site,
      name: this.#position.name,
      kind: null,
      holder: Holder.friends,
      flag: team,
      raised: 1 - overrun,
      isContested: false,
    };
  }
}

/** What each thing looks like that people set up. Null for a gun, which is drawn like all others. */
const SHAPES: Readonly<Record<DeviceKind, DeviceShape | null>> = {
  [DeviceKind.wire]: DeviceShape.wire,
  [DeviceKind.machineGun]: null,
  [DeviceKind.barrel]: DeviceShape.barrel,
  [DeviceKind.bell]: DeviceShape.bell,
};

/** What has been set up, and the boxes of parts. */
export function shownDevices({ devices, caches }: StandState): ShownDevice[] {
  const standing = devices.flatMap(({ kind, place, yaw, condition }) => {
    const shape = SHAPES[kind];
    const height = kind === DeviceKind.wire ? WORN_HEIGHT + (1 - WORN_HEIGHT) * condition : 1;
    return shape === null ? [] : [{ shape, place, yaw, height }];
  });
  // Each lies another way round.
  const boxes = caches.map((place) => ({ shape: DeviceShape.parts, place, yaw: place[0] + place[2], height: 1 }));
  return [...standing, ...boxes];
}

/** A box of supplies as it hangs in the air or lies there, with its lamp and the sign that shows the way. */
export function shownDrop(
  { place: [x, y, z] }: StandDrop,
  { team, eyes, secondsToGo }: { team: Team; eyes: Position; secondsToGo: number },
): { crate: CratePose; light: Light; sign: Tagged } {
  const place: Position = [x, y + secondsToGo * DROP.perSecond, z];
  const above: Position = [x, place[1] + DROP.sign, z];
  const metres = Math.round(Math.hypot(x - eyes[0], z - eyes[2]));
  return {
    crate: { id: 0, kind: CrateKind.ammunition, team, place },
    light: { place: above, ...DROP.lamp },
    sign: { id: DROP_ID, name: `Supplies ${metres} m`, place: above, look: TagLook.beacon },
  };
}
