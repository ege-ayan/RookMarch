import { directionOf } from "@rookmarch/shared/movement/angles";
import type { Position } from "@rookmarch/shared/movement/collision";
import { ZOMBIE_TRAITS, ZombieAction, ZombieKind } from "@rookmarch/shared/night/zombie-kinds";
import { FallMeans, type FallNews, type ZombiePose } from "@rookmarch/shared/protocol/night-messages";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import type { Burst } from "../scene/effects/effects-view.ts";
import { Prop } from "../scene/zombies/zombie-props.ts";
import type { ShownPiece, ShownZombie } from "../scene/zombies/zombies-view.ts";
import { bileBursts, doorBursts, furnaceBursts, goreBursts, graveBurst, scrapedBurst } from "./gore-looks.ts";
import { Remains } from "./remains.ts";

const STRIDE_RADIANS_PER_METRE = 3.4;
/** How quickly the swing of the legs follows a change of speed: this share is left after a second. */
const EASING_LEFT_PER_SECOND = 1e-4;
/** One blow follows another after so many seconds, though nobody tells where the first ends. */
const SWIPE_SECONDS = 0.87;
/** One that rises throws up earth about so many times a second. */
const GRAVE_BURSTS_PER_SECOND = 14;

const HEIGHT = { head: 1.6, chest: 1.1, leg: 0.4 } as const;
const WHOLE = { hasHead: true, hasLeftArm: true, hasRightArm: true } as const;

/** What has happened to the dead since the last frame, for the ears. */
export type Happenings = {
  /** Those that have begun to do something else. */
  begun: ReadonlySet<number>;
  /** Where one fell, or lost its helmet. */
  fallen: readonly Position[];
  clanged: readonly Position[];
};

/** How the dead move, fall and come apart, as this computer shows it. */
export class DeadBodies {
  readonly #remains: Remains;
  #up = new Map<number, ShownZombie>();
  #bursts: Burst[] = [];

  constructor(world: VoxelWorld) {
    this.#remains = new Remains(world);
  }

  get up(): ReadonlyMap<number, ShownZombie> {
    return this.#up;
  }

  /** Those that are up, and what is left of the others. */
  get shown(): ShownZombie[] {
    return [...this.#up.values(), ...this.#remains.corpses];
  }

  get pieces(): readonly ShownPiece[] {
    return this.#remains.pieces;
  }

  /** What is to fly about because of all this. Only once. */
  takeBursts(): Burst[] {
    const bursts = this.#bursts;
    this.#bursts = [];
    return bursts;
  }

  forget(): void {
    this.#up = new Map();
    this.#remains.forget();
  }

  /** Goes on to where the dead are now, `seconds` after the last frame. */
  advance(poses: readonly ZombiePose[], falls: readonly FallNews[], seconds: number): Happenings {
    const fallen = falls.flatMap((fall) => this.#fell(fall));
    const [begun, clanged] = [new Set<number>(), [] as Position[]];
    const up = new Map<number, ShownZombie>();
    for (const pose of poses) {
      const before = this.#up.get(pose.id);
      const shown = moved(before, pose, seconds);
      up.set(pose.id, shown);
      if (before?.stance.action !== pose.action) {
        begun.add(pose.id);
      }
      if (before?.hasHelmet === true && !pose.hasHelmet) {
        clanged.push(this.#disarm(before));
      }
      if (before?.body.hasLegs === true && !pose.hasLegs) {
        this.#loseLegs(shown);
      }
      this.#stir(pose, seconds);
    }
    this.#up = up;
    this.#remains.advance(seconds);
    return { begun, fallen, clanged };
  }

  /** Throws up earth where one rises or scrapes, and smoke where one burns. */
  #stir({ kind, action, feet, yaw }: ZombiePose, seconds: number): void {
    const isDue = (perSecond: number): boolean => Math.random() < seconds * perSecond;
    if (action === ZombieAction.rise && isDue(GRAVE_BURSTS_PER_SECOND)) {
      this.#bursts.push(graveBurst(feet));
    }
    const isScraping = action === ZombieAction.stamp || action === ZombieAction.charge;
    if (isScraping && isDue(GRAVE_BURSTS_PER_SECOND)) {
      this.#bursts.push(scrapedBurst(feet));
    }
    if (kind === ZombieKind.oldIron && isDue(GRAVE_BURSTS_PER_SECOND)) {
      this.#bursts.push(...furnaceBursts(feet, yaw, ZOMBIE_TRAITS[kind].size));
    }
  }

  /** What it held or wore comes off. Returns where. */
  #disarm({ stance: { kind, feet, yaw, luck } }: ShownZombie): Position {
    const { size } = ZOMBIE_TRAITS[kind];
    const [front, back] = [directionOf(yaw, 0), directionOf(yaw + Math.PI, 0)];
    if (kind === ZombieKind.doorman || kind === ZombieKind.oldIron) {
      const chest = above(feet, HEIGHT.chest * size);
      this.#remains.fling(kind === ZombieKind.doorman ? Prop.door : Prop.plates, chest, front, { luck, size });
      this.#bursts.push(...doorBursts(chest, front, kind === ZombieKind.doorman));
      return chest;
    }
    const head = above(feet, HEIGHT.head);
    this.#remains.fling("helmet", head, back, { luck, size });
    return head;
  }

  #fell({ zombieId, means, yaw }: FallNews): Position[] {
    const zombie = this.#up.get(zombieId);
    if (zombie === undefined) {
      return [];
    }
    const { feet, luck, kind } = zombie.stance;
    const { size } = ZOMBIE_TRAITS[kind];
    if (means === FallMeans.gone) {
      this.#bursts.push(graveBurst(feet), graveBurst(feet));
      return [];
    }
    const push = directionOf(yaw, 0);
    const [head, chest] = [above(feet, HEIGHT.head * size), above(feet, HEIGHT.chest * size)];
    if (kind === ZombieKind.drowned) {
      this.#bursts.push(...bileBursts(chest));
      this.#tornApart(zombie, push);
      return [feet];
    }
    let left = zombie;
    if (means === FallMeans.headshot) {
      this.#bursts.push(...goreBursts(head, push, 1));
      left = { ...zombie, hasHelmet: false, body: { ...zombie.body, hasHead: false } };
      if (zombie.hasHelmet) {
        this.#remains.fling("helmet", head, push, { luck, size });
      }
    }
    if (means === FallMeans.blast) {
      this.#bursts.push(...goreBursts(chest, push, 1.6));
      left = this.#tornApart(zombie, push);
    }
    this.#remains.add(left, means, push);
    return [feet];
  }

  #tornApart(zombie: ShownZombie, push: Position): ShownZombie {
    const { feet, luck, kind } = zombie.stance;
    const { size } = ZOMBIE_TRAITS[kind];
    const [chest, leg] = [above(feet, HEIGHT.chest * size), above(feet, HEIGHT.leg * size)];
    const looks = { luck, size };
    const keeps = (chance: number): boolean => Math.random() > chance;
    const body = {
      hasHead: keeps(0.3),
      hasLeftArm: keeps(0.6),
      hasRightArm: keeps(0.6),
      hasLegs: zombie.body.hasLegs && keeps(0.5),
    };
    for (const hasArm of [body.hasLeftArm, body.hasRightArm]) {
      if (!hasArm) {
        this.#remains.fling("arm", chest, push, looks);
      }
    }
    if (!body.hasHead) {
      this.#remains.fling("head", above(feet, HEIGHT.head * size), push, looks);
    }
    if (zombie.body.hasLegs && !body.hasLegs) {
      this.#remains.fling("shin", leg, push, looks);
      this.#remains.fling("thigh", leg, push, looks);
    }
    return { ...zombie, hasHelmet: zombie.hasHelmet && body.hasHead, body };
  }

  #loseLegs({ stance: { feet, yaw, luck, kind } }: ShownZombie): void {
    const { size } = ZOMBIE_TRAITS[kind];
    const [leg, back] = [above(feet, HEIGHT.leg), directionOf(yaw + Math.PI, 0)];
    this.#bursts.push(...goreBursts(leg, back, 0.8));
    this.#remains.fling("shin", leg, back, { luck, size });
    this.#remains.fling("shin", leg, back, { luck, size });
  }
}

function moved(before: ShownZombie | undefined, pose: ZombiePose, seconds: number): ShownZombie {
  const { id, kind, action, feet, yaw, hasHelmet, hasLegs } = pose;
  const body = { ...WHOLE, hasLegs };
  const last = before?.stance;
  const isArmoured = hasHelmet && ZOMBIE_TRAITS[kind].armour > 0;
  if (last === undefined || seconds <= 0) {
    const stance = { feet, yaw, kind, action, age: 0, stride: id, effort: 0, fall: 0, luck: luckOf(id), isArmoured };
    return { stance: last ?? stance, body, hasHelmet };
  }
  const metres = Math.hypot(feet[0] - last.feet[0], feet[2] - last.feet[2]);
  const eased = 1 - EASING_LEFT_PER_SECOND ** seconds;
  const effort = Math.min(1, metres / seconds / ZOMBIE_TRAITS[kind].speed);
  const age = last.action === action ? last.age + seconds : 0;
  return {
    stance: {
      ...last,
      kind,
      feet,
      yaw,
      action,
      age: action === ZombieAction.swipe && age > SWIPE_SECONDS ? 0 : age,
      stride: last.stride + (metres * STRIDE_RADIANS_PER_METRE) / ZOMBIE_TRAITS[kind].size,
      effort: last.effort + (effort - last.effort) * eased,
      isArmoured,
    },
    body,
    hasHelmet,
  };
}

function above([x, y, z]: Position, metres: number): Position {
  return [x, y + metres, z];
}

/** Always the same number from 0 to 1 for the same id. */
function luckOf(id: number): number {
  const mixed = Math.imul(id + 1, 0x9e_37_79_b1);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 0x1_00_00_00_00;
}
