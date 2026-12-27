import type { GameMap } from "@rookmarch/shared/maps/game-map";
import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { StoreKind } from "@rookmarch/shared/night/stores";
import type { FallNews, ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import type { Hearing } from "../play/spectacle.ts";
import type { Burst } from "../scene/effects/effects-view.ts";
import type { Light } from "../scene/night/night-light.ts";
import type { ShownStore } from "../scene/stores/stores-view.ts";
import type { ShownNight } from "../scene/world-view.ts";
import { DeadBodies } from "./dead-bodies.ts";
import { DeadChoir } from "./dead-choir.ts";
import { Cry } from "./dead-voices.ts";
import { Lamps } from "./lamps.ts";

/** What the torch of somebody else lights up: a patch some way ahead of them. */
const TORCH = { ahead: 3, metres: 7, color: new Color("#fff0c8").multiplyScalar(0.8) } as const;
/** So that each kind of store can be told from afar. */
const STORE_LIGHTS: Readonly<Record<StoreKind, Color>> = {
  [StoreKind.ammunition]: new Color("#e8e2c0"),
  [StoreKind.guns]: new Color("#ff9a4a"),
  [StoreKind.rations]: new Color("#8fe08a"),
  [StoreKind.armourer]: new Color("#7fb8ff"),
};
const STORE_LIGHT_METRES = 6;

/** So many flashes at once are enough to be dazzled. */
const MOST_FLASHES = 4;

/** Everything that only a night has to be seen and heard. */
export class NightScene {
  readonly #bodies: DeadBodies;
  readonly #choir = new DeadChoir();
  readonly #lamps: Lamps | null;
  readonly stores: readonly ShownStore[];
  readonly #storeLights: readonly Light[];

  constructor(world: VoxelWorld, { night, ground }: GameMap) {
    this.stores = (night?.stores ?? []).map(({ kind, at: [x, z], yaw }) => {
      const level = ground(Math.floor(x / BLOCK_METRES), Math.floor(z / BLOCK_METRES));
      return { kind, place: [x, level * BLOCK_METRES, z], yaw };
    });
    this.#storeLights = this.stores.map(({ kind, place: [x, y, z], yaw }) => {
      const [aheadX, , aheadZ] = directionOf(yaw, 0);
      return { place: [x + aheadX, y + 1.9, z + aheadZ], metres: STORE_LIGHT_METRES, color: STORE_LIGHTS[kind] };
    });
    this.#bodies = new DeadBodies(world);
    this.#lamps = night === null ? null : new Lamps(world, night);
  }

  /** Goes on by a frame. Returns what flies about because of it. */
  advance(
    { zombies, falls }: { zombies: readonly ZombiePose[]; falls: readonly FallNews[] },
    seconds: number,
    hearing: Hearing,
  ): Burst[] {
    const { begun, fallen, clanged } = this.#bodies.advance(zombies, falls, seconds);
    for (const place of fallen) {
      hearing.sounds?.cry(Cry.gasp, place);
    }
    for (const place of clanged) {
      hearing.sounds?.clang(place);
    }
    this.#choir.sing(this.#bodies.up, begun, seconds, hearing);
    return this.#bodies.takeBursts();
  }

  /** The next night begins, and nothing is left of the last one. */
  forget(): void {
    this.#bodies.forget();
  }

  /** `torch` is how bright the one in the player's own hand is. */
  shown(
    eyes: Position,
    { others, flashes, torch }: { others: readonly PlayerPose[]; flashes: readonly Light[]; torch: number },
  ): ShownNight {
    const torches = others.filter(({ isAlive, isDown }) => isAlive && !isDown).map(torchOf);
    return {
      zombies: this.#bodies.shown,
      pieces: this.#bodies.pieces,
      lights: [...flashes.slice(-MOST_FLASHES), ...torches, ...(this.#lamps?.lights(eyes, this.#storeLights) ?? [])],
      stores: this.stores,
      torch,
    };
  }
}

function torchOf({ feet: [x, y, z], yaw, pitch }: PlayerPose): Light {
  const [aheadX, aheadY, aheadZ] = directionOf(yaw, pitch);
  const { ahead, metres, color } = TORCH;
  return { place: [x + aheadX * ahead, y + 1.5 + aheadY * ahead, z + aheadZ * ahead], metres, color };
}
