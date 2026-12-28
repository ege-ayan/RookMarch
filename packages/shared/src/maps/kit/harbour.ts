import { Material } from "#/world/material.ts";
import type { VoxelWorld } from "#/world/voxel-world.ts";

import type { FlatPlace } from "../game-map.ts";
import { BLOCKS } from "../layout.ts";
import { disc } from "./landmarks.ts";
import { raiseDome } from "./medina.ts";
import type { Plot } from "./plot.ts";

/** What stands in a harbour, and what lies in it. */

export type ShipLook = {
  hull: Material;
  /** Of the band around its funnel. */
  band: Material;
};

/** From the water to the deck, in blocks: as high as a quay. */
export const DECK = 6;
const CASTLE = { from: 58, to: 84 } as const;
/** Where one comes on board, on both sides. */
export const GANGWAY = { from: 40, to: 46 } as const;

/**
 * A freighter, 20 blocks wide and 100 long, whose bow is at the front of its plot: two holds with stairs of crates, a
 * bridge that a ladder leads to, and holes at the waterline to swim in through.
 */
export function buildFreighter(plot: Plot, { hull, band }: ShipLook): void {
  const { width, depth } = plot;
  for (let back = 0; back < depth; back += 1) {
    const slack = Math.max(0, 8 - back, back - depth + 5);
    plot.fill([slack, 0, back], [width - slack, 2, back + 1], Material.rust);
    plot.fill([slack, 2, back], [width - slack, DECK, back + 1], hull);
    plot.fill([slack, DECK, back], [width - slack, DECK + 2, back + 1], hull);
    plot.fill([slack + 1, DECK, back], [width - slack - 1, DECK + 2, back + 1], back === 0 ? hull : Material.air);
    plot.fill([slack + 1, DECK - 1, back], [width - slack - 1, DECK, back + 1], Material.wood);
  }
  plot.fill([1, 0, 14], [width - 1, DECK - 1, CASTLE.from - 2], Material.air);
  plot.fill([1, 0, 34], [width - 1, DECK - 1, 35], hull);
  plot.fill([8, 0, 34], [12, DECK - 1, 35], Material.air);
  for (const hold of [18, 38]) {
    openHold(plot, hold);
  }
  for (const along of [0, width - 1]) {
    plot.fill([along, 0, 24], [along + 1, 4, 29], Material.air);
    plot.fill([along, DECK, GANGWAY.from], [along + 1, DECK + 2, GANGWAY.to], Material.air);
  }
  raiseBridge(plot, band);
  raiseMast(plot, 14);
  raiseMast(plot, 35);
  // Whoever has fallen into the sea climbs back at the stern.
  plot.ladder(width / 2, depth, [0, -1], [0, DECK + 2]);
}

function openHold(plot: Plot, from: number): void {
  plot.fill([5, DECK - 1, from], [15, DECK, from + 13], Material.air);
  for (let step = 0; step < DECK; step += 1) {
    plot.fill([5, 0, from + step * 2], [8, step + 1, from + step * 2 + 2], Material.wood);
  }
  plot.fill([11, 0, from + 2], [15, 3, from + 6], Material.wood);
  plot.fill([12, 0, from + 8], [14, 2, from + 11], Material.rust);
}

function raiseBridge(plot: Plot, band: Material): void {
  const { width } = plot;
  const { from, to } = CASTLE;
  const [first, second] = [DECK + 6, DECK + 12];
  plot.fill([2, DECK, from], [width - 2, first, to], Material.whitewash);
  plot.fill([3, DECK, from + 1], [width - 3, first - 1, to - 1], Material.air);
  plot.fill([4, first, from + 1], [width - 4, second, from + 14], Material.whitewash);
  plot.fill([5, first, from + 2], [width - 5, second - 1, from + 13], Material.air);
  for (const back of [from, to - 1]) {
    plot.fill([8, DECK, back], [12, DECK + 5, back + 1], Material.air);
  }
  for (let back = from + 4; back < to - 4; back += 5) {
    plot.fill([2, DECK + 2, back], [width - 2, DECK + 4, back + 2], Material.air);
  }
  plot.fill([5, first + 2, from + 1], [width - 5, first + 4, from + 2], Material.air);
  plot.fill([4, first + 2, from + 4], [width - 4, first + 4, from + 10], Material.air);
  plot.fill([8, first, from + 13], [12, first + 5, from + 14], Material.air);
  // Up inside to the bridge, and outside to its roof.
  plot.fill([4, first - 1, to - 5], [7, first, to - 2], Material.air);
  plot.ladder(5, to - 3, [0, 1], [DECK, first]);
  plot.fill([5, first - 1, to - 2], [6, first, to - 1], Material.whitewash);
  plot.ladder(6, from + 14, [0, -1], [first, second]);
  plot.fill([7, first, from + 17], [13, first + 14, from + 23], Material.rust);
  plot.fill([7, first + 9, from + 17], [13, first + 12, from + 23], band);
}

/** With two booms that lie ready over the holds. */
function raiseMast(plot: Plot, back: number): void {
  const middle = plot.width / 2;
  plot.fill([middle - 1, DECK, back], [middle + 1, DECK + 22, back + 2], Material.metal);
  plot.fill([middle - 5, DECK + 18, back], [middle + 5, DECK + 19, back + 1], Material.metal);
  for (let along = 0; along < 14; along += 1) {
    const up = DECK + 9 + Math.floor(along / 2);
    plot.fill([middle - 4, up, back + 2 + along], [middle - 3, up + 1, back + 3 + along], Material.rust);
    plot.fill([middle + 3, up, back + 2 + along], [middle + 4, up + 1, back + 3 + along], Material.rust);
  }
}

/** A crane on four legs that lorries drive through, 14 blocks wide. Its arm reaches out over the front of its plot. */
export function buildCrane(plot: Plot): void {
  const { width, depth } = plot;
  const top = 12;
  for (const along of [0, width - 2]) {
    for (const back of [0, depth - 2]) {
      plot.fill([along, 0, back], [along + 2, top, back + 2], Material.core);
    }
  }
  plot.fill([0, top - 1, 0], [width, top, depth], Material.metal);
  plot.fill([3, top, 4], [width - 3, top + 7, depth - 1], Material.rust);
  plot.fill([4, top, 5], [width - 4, top + 6, depth - 2], Material.air);
  plot.fill([4, top + 2, 4], [width - 4, top + 5, 5], Material.air);
  plot.fill([5, top, depth - 2], [9, top + 5, depth - 1], Material.air);
  const middle = width / 2;
  for (let out = 0; out < 26; out += 1) {
    const up = top + 6 + Math.floor(out * 0.7);
    plot.fill([middle - 1, up, 3 - out], [middle + 1, up + 2, 4 - out], out % 4 === 0 ? Material.metal : Material.rust);
  }
  // The hook hangs from the end of the arm.
  plot.fill([middle, top + 4, -22], [middle + 1, top + 23, -21], Material.metal);
  plot.fill([middle - 1, top + 2, -23], [middle + 2, top + 4, -20], Material.rust);
  plot.ladder(1, depth, [0, -1], [0, top]);
}

/** A white tower that is seen from all over the bay. A ladder leads up its northern side. */
export function buildLighthouse(world: VoxelWorld, [x, z]: FlatPlace): void {
  const middle = [x * BLOCKS, z * BLOCKS] as const;
  const ground = world.groundAt(...middle);
  const top = ground + 42;
  disc(world, middle, 12, [ground - 4, ground + 1], Material.stone);
  disc(world, middle, 5, [ground, top], Material.whitewash);
  for (const band of [12, 24, 36]) {
    disc(world, middle, 5, [ground + band, ground + band + 4], Material.brick);
  }
  disc(world, middle, 3, [ground, top], Material.core);
  disc(world, middle, 8, [top, top + 1], Material.stone);
  disc(world, middle, 8, [top + 1, top + 2], Material.metal);
  disc(world, middle, 7, [top + 1, top + 2], Material.air);
  const ladder = { x: middle[0], z: middle[1] - 6 };
  world.fill({ from: [ladder.x - 1, top, ladder.z - 1], to: [ladder.x + 2, top + 1, ladder.z + 1] }, Material.air);
  world.addLadder({ ...ladder, wall: [0, 1], bottom: ground + 1, top: top + 1 });
  disc(world, middle, 3, [top + 1, top + 6], Material.lamp);
  raiseDome(world, middle, top + 6, 4);
}
