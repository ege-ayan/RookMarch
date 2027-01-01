import type { Position } from "@rookmarch/shared/movement/collision";
import type { PlayerPose } from "@rookmarch/shared/protocol/poses";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { MathUtils } from "three";

/** Somebody on foot. */
export type Walker = Pick<
  PlayerPose,
  "id" | "feet" | "isAlive" | "isCrouched" | "isProne" | "isSwimming" | "isParachuting"
>;

/** A foot that comes down. `strength` is from 0 to 1. */
export type Footfall = { id: number; place: Position; ground: Material; strength: number };

/** What was heard of people since the last frame: their steps, and who has fallen dead where. */
type Heard = { steps: readonly Footfall[]; falls: readonly { id: number; place: Position }[] };

/** Whoever goes at a walk and whoever runs, in metres per second, and how far each comes with a step, in metres. */
const PACE = { walk: 3, run: 6.5 } as const;
const STRIDE = { walk: 1.35, run: 2 } as const;
const STRENGTH = { walk: 0.55, run: 1, crouched: 0.22, prone: 0.14 } as const;
/** Slower than this nobody takes a step, and faster than this nobody runs. */
const SPEED = { least: 0.7, most: 12 } as const;
/** The ground is looked for this far under the feet, in metres. */
const UNDER_METRES = 0.12;

type Seen = { feet: Position; isAlive: boolean /** The share of the next step that is done. */; share: number };

/** Listens to how everybody walks. */
export class Footfalls {
  readonly #world: VoxelWorld;
  #seen = new Map<number, Seen>();

  constructor(world: VoxelWorld) {
    this.#world = world;
  }

  advance(walkers: readonly Walker[], seconds: number): Heard {
    const before = this.#seen;
    this.#seen = new Map();
    const steps = walkers.flatMap((walker) => this.#follow(walker, before.get(walker.id), seconds) ?? []);
    const falls = walkers
      .filter(({ id, isAlive }) => !isAlive && before.get(id)?.isAlive === true)
      .map(({ id, feet }) => ({ id, place: feet }));
    return { steps, falls };
  }

  /** Their step, if they have just taken one. */
  #follow(walker: Walker, before: Seen | undefined, seconds: number): Footfall | null {
    const { id, feet, isAlive, isCrouched, isProne, isSwimming, isParachuting } = walker;
    const seen = { feet, isAlive, share: before?.share ?? 0 };
    this.#seen.set(id, seen);
    if (before === undefined || !isAlive || isSwimming || isParachuting || seconds <= 0) {
      return null;
    }
    const metres = Math.hypot(feet[0] - before.feet[0], feet[2] - before.feet[2]);
    const speed = metres / seconds;
    const ground = this.#groundUnder(feet);
    if (speed < SPEED.least || speed > SPEED.most || ground === Material.air) {
      return null;
    }
    const haste = MathUtils.clamp(MathUtils.inverseLerp(PACE.walk, PACE.run, speed), 0, 1);
    seen.share += metres / MathUtils.lerp(STRIDE.walk, STRIDE.run, haste);
    if (seen.share < 1) {
      return null;
    }
    seen.share %= 1;
    const low = isProne ? STRENGTH.prone : STRENGTH.crouched;
    const strength = isCrouched ? low : MathUtils.lerp(STRENGTH.walk, STRENGTH.run, haste);
    return { id, place: feet, ground, strength };
  }

  /** What they stand on, or in. Air for whoever jumps. */
  #groundUnder([x, y, z]: Position): Material {
    const at = (height: number): Material => {
      const [column, row, depth] = [x, height, z].map((metres) => Math.floor(metres / BLOCK_METRES));
      return this.#world.materialAt(column ?? 0, row ?? 0, depth ?? 0);
    };
    return at(y + UNDER_METRES) === Material.water ? Material.water : at(y - UNDER_METRES);
  }
}
