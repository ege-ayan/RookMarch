import type { Area } from "@rookmarch/shared/maps/game-map";
import type { Position } from "@rookmarch/shared/movement/collision";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { BlockPlace, VoxelWorld } from "@rookmarch/shared/world/voxel-world";
import { Color } from "three";

import { type Light, MOST_LIGHTS } from "../scene/night/night-light.ts";

const LAMPLIGHT = new Color("#ffb45a").multiplyScalar(0.95);
/** What a lamp leaves in the dark is as important as what it lights up. */
const REACH_METRES = 6.8;
/** This share of them never burns quietly: a loose bulb, or worse. Each stutters for a while and then burns again. */
const FAULTY = { share: 0.22, everySeconds: 7, least: 0.05 } as const;
/** Those further away are hidden by the haze. */
const SEEN_METRES = 75;
/** What should not be there disturbs the lamps so far around it, in metres, and dims them to this share at worst. */
const DISTURBED = { metres: 11, least: 0.12 } as const;
/** The last share of the way to the furthest light that is shown, over which lights fade, so that none goes out at once. */
const FADING = 0.25;

/** All lamps of a map that still burn. What breaks one puts it out for good. */
export class Lamps {
  readonly #world: VoxelWorld;
  readonly #blocks: readonly BlockPlace[];

  /** `area` is where it is night, null for all of the map. */
  constructor(world: VoxelWorld, area: Area | null) {
    this.#world = world;
    this.#blocks = world
      .placesOf(Material.lamp)
      .filter(([x, , z]) => area === null || isWithin(area, x * BLOCK_METRES, z * BLOCK_METRES))
      // Several blocks beside each other are one lamp.
      .filter(([x, y, z]) => !(this.#burns([x - 1, y, z]) || this.#burns([x, y - 1, z]) || this.#burns([x, y, z - 1])));
  }

  #burns([x, y, z]: BlockPlace): boolean {
    return this.#world.materialAt(x, y, z) === Material.lamp;
  }

  /**
   * The light of those that matter to someone's eyes and of `others`, the nearest first. Only of these while the lamps
   * are out. Near `troubles` they flicker.
   */
  lights(
    eyes: Position,
    others: readonly Light[],
    { areOut = false, troubles = [] }: { areOut?: boolean; troubles?: readonly Position[] } = {},
  ): Light[] {
    const near: { light: Light; metres: number }[] = others.map((light) => ({
      light,
      metres: apart(eyes, light.place),
    }));
    for (const block of areOut ? [] : this.#blocks) {
      const [x, y, z] = block;
      const place: Position = [(x + 0.5) * BLOCK_METRES, (y + 0.5) * BLOCK_METRES, (z + 0.5) * BLOCK_METRES];
      const metres = apart(eyes, place);
      if (metres < SEEN_METRES && this.#burns(block)) {
        const color = LAMPLIGHT.clone().multiplyScalar(steadiness(place, troubles) * soundness(block));
        near.push({ light: { place, metres: REACH_METRES, color }, metres });
      }
    }
    const shown = near.filter(({ metres }) => metres < SEEN_METRES).toSorted((one, other) => one.metres - other.metres);
    const end = Math.min(SEEN_METRES, shown[MOST_LIGHTS]?.metres ?? SEEN_METRES);
    return shown.slice(0, MOST_LIGHTS).map(({ light, metres }) => {
      const strength = Math.min(1, (end - metres) / (end * FADING));
      return { ...light, color: light.color.clone().multiplyScalar(strength) };
    });
  }
}

/** From 1 for a lamp that burns quietly to hardly anything. */
function steadiness(place: Position, troubles: readonly Position[]): number {
  const metres = Math.min(...troubles.map((other) => apart(place, other)));
  if (metres > DISTURBED.metres) {
    return 1;
  }
  const trouble = 1 - metres / DISTURBED.metres;
  return Math.random() < trouble * 0.6 ? DISTURBED.least + Math.random() * 0.4 : 1 - trouble * 0.3;
}

/** How bright a lamp burns by itself now. */
function soundness([x, y, z]: BlockPlace): number {
  const luck = (Math.sin(x * 12.9898 + y * 4.1414 + z * 78.233) * 43758.5453) % 1;
  const seconds = performance.now() / 1000;
  const isStuttering = (seconds / FAULTY.everySeconds + Math.abs(luck) * 9) % 1 < 0.16;
  return Math.abs(luck) < FAULTY.share && isStuttering && Math.random() < 0.6 ? FAULTY.least : 1;
}

function isWithin({ x, z, width, depth }: Area, placeX: number, placeZ: number): boolean {
  return placeX >= x && placeX < x + width && placeZ >= z && placeZ < z + depth;
}

function apart(eyes: Position, [x, y, z]: Position): number {
  return Math.hypot(x - eyes[0], y - eyes[1], z - eyes[2]);
}
