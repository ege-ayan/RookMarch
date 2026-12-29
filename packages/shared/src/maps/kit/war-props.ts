import { Material } from "#/world/material.ts";

import { scatter } from "../terrain.ts";
import type { Plot } from "./plot.ts";

/** What armies leave in fields and streets. `props.ts` says how much ground each takes. All in blocks. */

/** Three beams through each other. A tank does not get past, a man lies behind it. */
export function setHedgehog(plot: Plot): void {
  plot.fill([0, 0, 1], [1, 1, 2], Material.rust);
  plot.fill([1, 0, 1], [2, 3, 2], Material.metal);
  plot.fill([2, 0, 1], [3, 1, 2], Material.rust);
  plot.fill([1, 1, 0], [2, 2, 3], Material.rust);
  plot.fill([0, 2, 1], [3, 3, 2], Material.rust);
}

export function setTeeth(plot: Plot): void {
  for (const [along, back] of [
    [0, 0],
    [4, 2],
    [8, 0],
    [12, 2],
  ] as const) {
    plot.fill([along, -1, back], [along + 2, 2, back + 2], Material.concrete);
    plot.column(along, back, [2, 3], Material.concrete);
  }
}

/** On crossed posts. It has to be jumped, or cut by a shell. */
export function stretchWire(plot: Plot): void {
  for (let along = 0; along < plot.width; along += 3) {
    plot.column(along, along % 2, [0, 2], Material.wood);
  }
  plot.fill([0, 1, 0], [plot.width, 2, 1], Material.rust);
  for (let along = 1; along < plot.width; along += 2) {
    plot.column(along, 1, [0, 1], Material.rust);
  }
}

/** Whatever was in the houses, across a street. */
export function buildBarricade(plot: Plot): void {
  const { width, depth, seed } = plot;
  for (let along = 0; along < width; along += 1) {
    for (let back = 0; back < depth; back += 1) {
      const luck = scatter(along + seed, back);
      const height = back === 0 || back === depth - 1 ? 1 + (luck % 2) : 2 + (luck % 3);
      const material = [Material.wood, Material.rubble, Material.sandbag, Material.rust, Material.stone][
        (luck >>> 4) % 5
      ];
      plot.column(along, back, [0, height], material ?? Material.rubble);
    }
  }
}

/** A small car, without its wheels by now. */
export function buildCar(plot: Plot): void {
  const paint = [Material.slate, Material.copper, Material.rust, Material.metal][plot.seed % 4] ?? Material.slate;
  plot.fill([0, 0, 0], [8, 2, 4], paint);
  plot.fill([2, 2, 0], [6, 3, 4], Material.air);
  plot.fill([2, 3, 0], [6, 4, 4], paint);
  for (const along of [2, 5]) {
    plot.column(along, 0, [2, 3], paint);
    plot.column(along, 3, [2, 3], paint);
  }
  plot.fill([0, 0, 1], [1, 1, 3], Material.metal);
}

/** Two decks and no glass left. */
export function buildBus(plot: Plot): void {
  const paint = plot.seed % 2 === 0 ? Material.ochre : Material.roofTile;
  plot.fill([0, 1, 0], [18, 3, 5], paint);
  plot.fill([0, 3, 0], [18, 5, 5], Material.air);
  plot.fill([0, 5, 0], [18, 7, 5], paint);
  plot.fill([0, 7, 0], [18, 9, 5], Material.air);
  for (const along of [0, 4, 8, 12, 17]) {
    for (const back of [0, 4]) {
      plot.column(along, back, [3, 9], paint);
    }
  }
  plot.fill([0, 9, 0], [18, 10, 5], paint);
  for (const along of [2, 13]) {
    plot.fill([along, 0, 0], [along + 3, 2, 5], Material.metal);
  }
}

/** For posters, as thick as a man is wide. */
export function buildColumn(plot: Plot): void {
  plot.fill([0, 0, 0], [3, 6, 3], Material.plaster);
  plot.fill([0, 2, 0], [3, 4, 3], plot.seed % 2 === 0 ? Material.cloth : Material.ochre);
  plot.fill([-1, 6, -1], [4, 7, 4], Material.copper);
  plot.column(1, 1, [7, 8], Material.copper);
}

export function buildBench(plot: Plot): void {
  plot.fill([0, 0, 1], [5, 1, 2], Material.wood);
  plot.fill([0, 0, 0], [5, 2, 1], Material.wood);
}

/** A gun that nobody will fire any more: a shield, a trail and one wheel. */
export function buildFieldGun(plot: Plot): void {
  plot.fill([5, 0, 0], [6, 3, 6], Material.metal);
  plot.fill([4, 0, 0], [6, 2, 1], Material.rust);
  plot.fill([4, 0, 5], [6, 2, 6], Material.rust);
  plot.fill([5, 1, 2], [12, 2, 4], Material.metal);
  plot.fill([0, 0, 1], [5, 1, 2], Material.rust);
  plot.fill([0, 0, 4], [5, 1, 5], Material.rust);
}

/** Shot down: its tail stands higher than its nose. */
export function buildFallenPlane(plot: Plot): void {
  const skin = plot.seed % 2 === 0 ? Material.metal : Material.copper;
  plot.fill([3, 0, 9], [17, 2, 12], skin);
  plot.fill([9, 2, 9], [17, 3, 12], skin);
  plot.fill([0, 0, 9], [3, 2, 12], Material.rust);
  plot.fill([5, 1, 0], [9, 2, 9], skin);
  plot.fill([5, 0, 12], [9, 1, 17], skin);
  plot.fill([7, 2, 10], [9, 3, 11], Material.air);
  plot.fill([15, 2, 6], [17, 3, 15], skin);
  plot.fill([16, 3, 10], [17, 6, 11], skin);
  plot.fill([11, 0, 18], [15, 1, 20], Material.rust);
}

/** Round, and higher than a man. Hay stops a bullet no better than it hides one. */
export function buildHaystack(plot: Plot): void {
  for (const [up, inset] of [
    [0, 0],
    [2, 0],
    [4, 1],
    [6, 2],
  ] as const) {
    plot.fill([inset + 1, up, inset], [7 - inset, up + 2, 8 - inset], Material.hay);
    plot.fill([inset, up, inset + 1], [8 - inset, up + 2, 7 - inset], Material.hay);
  }
}

/** Upside down on two beams. */
export function buildBoat(plot: Plot): void {
  plot.fill([1, 0, 0], [2, 1, 5], Material.wood);
  plot.fill([8, 0, 0], [9, 1, 5], Material.wood);
  plot.fill([0, 1, 1], [11, 2, 4], Material.copper);
  plot.fill([1, 1, 0], [9, 2, 5], Material.whitewash);
  plot.fill([1, 2, 1], [9, 3, 4], Material.whitewash);
}

export function standReel(plot: Plot): void {
  for (const back of [0, 3]) {
    plot.fill([0, 1, back], [5, 4, back + 1], Material.wood);
    plot.fill([1, 0, back], [4, 5, back + 1], Material.wood);
  }
  plot.fill([1, 1, 1], [4, 4, 3], Material.rust);
}

/** Shells in their cases, and some that lie loose. */
export function stackShells(plot: Plot): void {
  plot.fill([0, 0, 0], [4, 2, 2], Material.wood);
  plot.fill([1, 2, 0], [4, 3, 2], Material.wood);
  plot.fill([5, 0, 0], [7, 1, 2], Material.wood);
  plot.fill([5, 1, 0], [6, 2, 2], Material.metal);
}

/** Beams and tiles of a house that is gone. */
export function dropBeams(plot: Plot): void {
  plot.fill([0, 0, 2], [10, 1, 3], Material.wood);
  plot.fill([3, 1, 0], [4, 2, 6], Material.wood);
  plot.fill([6, 0, 3], [9, 1, 6], Material.rubble);
  plot.fill([1, 0, 0], [3, 1, 2], Material.rubble);
  plot.fill([7, 1, 1], [8, 2, 5], Material.wood);
}

export function raiseGraves(plot: Plot): void {
  for (let along = 0; along < plot.width; along += 3) {
    for (let back = 0; back < plot.depth; back += 4) {
      const luck = scatter(plot.seed + along, back);
      if (luck % 5 !== 0) {
        plot.fill([along, 0, back], [along + 1 + (luck % 2), 2 + ((luck >>> 3) % 2), back + 1], Material.stone);
      }
    }
  }
}

/** A cross of birch with a helmet on it. */
export function raiseCross(plot: Plot): void {
  plot.column(1, 0, [0, 4], Material.birch);
  plot.fill([0, 2, 0], [3, 3, 1], Material.birch);
}

/** On a plinth, twice as large as life. */
export function buildStatue(plot: Plot): void {
  plot.fill([0, 0, 0], [6, 1, 6], Material.stone);
  plot.fill([1, 1, 1], [5, 5, 5], Material.stone);
  plot.fill([2, 5, 2], [4, 8, 4], Material.copper);
  plot.fill([1, 8, 2], [5, 11, 4], Material.copper);
  plot.fill([2, 11, 2], [4, 13, 4], Material.copper);
  plot.fill([5, 9, 2], [6, 13, 3], Material.copper);
}

/** Goods in a net on a quay. */
export function stackBales(plot: Plot): void {
  plot.fill([0, 0, 0], [6, 2, 4], Material.canvas);
  plot.fill([1, 2, 0], [5, 4, 4], Material.canvas);
  plot.fill([6, 0, 1], [8, 2, 4], Material.wood);
}
