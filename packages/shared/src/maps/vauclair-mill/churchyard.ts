import { Material } from "#/world/material.ts";

import type { FlatPlace } from "../game-map.ts";
import { bite, buildHouse, layFoundation, raiseGable, State } from "../kit/house.ts";
import { Front, type Lot, type Plot } from "../kit/plot.ts";
import { heapRubble, Prop } from "../kit/props.ts";
import { growTree } from "../plants.ts";
import { scatter } from "../terrain.ts";
import { boxBetween, type Village } from "./village.ts";

const NAVE: Lot = [13, 4, 24, 10];
const TOWER = { x: 7, z: 6, size: 6 } as const;
/** In blocks: the gallery with the organ and the ringers' floor beside it, the bells, and the top of the walls. */
const HEIGHT = { eaves: 14, gallery: 8, bells: 22, tower: 29 } as const;

export function buildChurchyard(village: Village): void {
  buildNave(village);
  buildTower(village);
  buildHouse(village.plot([41, 4, 7, 7], Front.south), {
    storeys: 1,
    walls: Material.plaster,
    trim: Material.stone,
    roof: Material.slate,
    state: State.whole,
  });
  layGraves(village);
  for (const [east, south] of [
    [45, 30],
    [9, 30],
  ] as const) {
    const [x, , z] = boxBetween([east, 0, south], [east, 0, south]).from;
    growTree(village.world, x, z);
  }
  village.prop(Prop.cart, [36.5, 16.5], Front.east);
  for (const at of [
    [22, 16.5],
    [33.5, 30],
    [47, 26.5],
    [6.5, 18],
    [39, 9],
  ] as const) {
    village.lampPost(at);
  }
}

/** Doors in both long walls and to the tower, and a hole where the altar was. */
function buildNave(village: Village): void {
  const plot = village.plot(NAVE, Front.north);
  const { width, depth } = plot;
  layFoundation(plot, Material.stone);
  plot.fill([0, 0, 0], [width, HEIGHT.eaves, depth], Material.stone);
  plot.fill([1, 0, 1], [width - 1, HEIGHT.eaves, depth - 1], Material.air);
  for (let along = 7; along < width - 4; along += 7) {
    for (const back of [0, depth - 1]) {
      plot.fill([along, 4, back], [along + 2, 11, back + 1], Material.air);
      plot.fill([along - 3, 0, back === 0 ? -1 : depth], [along - 1, 9, back === 0 ? 0 : depth + 1], Material.stone);
    }
  }
  raiseGable(plot, { walls: Material.stone, roof: Material.slate }, HEIGHT.eaves);
  for (const back of [0, depth - 1]) {
    plot.fill([20, 0, back], [24, 6, back + 1], Material.air);
  }
  village.fill([22, 6, 14], [26, 7, 15.5], Material.slate);
  furnishNave(village, plot);
}

function furnishNave(village: Village, plot: Plot): void {
  const { width, depth } = plot;
  // Benches on both sides of the aisle.
  for (let along = 12; along < width - 10; along += 4) {
    if (along < 18 || along > 24) {
      plot.fill([along, 0, 2], [along + 1, 2, 8], Material.wood);
      plot.fill([along, 0, depth - 8], [along + 1, 2, depth - 2], Material.wood);
    }
  }
  plot.fill([width - 7, 0, 7], [width - 5, 2, depth - 7], Material.stone);
  bite(plot, [width - 1, 3, 6], 5);
  heapRubble(plot, [width + 2, 5], 3);
  // The gallery, and the organ over it with a pipe for every note.
  plot.fill([1, HEIGHT.gallery - 1, 1], [8, HEIGHT.gallery, depth - 1], Material.wood);
  plot.fill([7, HEIGHT.gallery, 1], [8, HEIGHT.gallery + 2, depth - 1], Material.wood);
  plot.fill([7, HEIGHT.gallery, 4], [8, HEIGHT.gallery + 2, 6], Material.air);
  plot.column(7, 4, [0, HEIGHT.gallery - 1], Material.wood);
  plot.column(7, 5, [0, HEIGHT.gallery - 1], Material.wood);
  plot.ladder(8, 4, [-1, 0], [0, HEIGHT.gallery]);
  for (let back = 13; back < depth - 1; back += 1) {
    plot.column(
      1,
      back,
      [HEIGHT.gallery, HEIGHT.gallery + 5 + (scatter(back, 1) % 5)],
      back % 2 === 0 ? Material.metal : Material.rust,
    );
  }
  plot.fill([2, HEIGHT.gallery, 14], [3, HEIGHT.gallery + 2, 18], Material.wood);
  for (const x of [20, 28, 34]) {
    village.lamp([x, 9, 9]);
    village.fill([x, 10, 9], [x + 0.5, 20, 9.5], Material.metal);
  }
}

/** Two ladders inside and two outside. From its top one sees everything, and everything climbs up to it. */
function buildTower(village: Village): void {
  const { x, z, size } = TOWER;
  const [right, front] = [x + size, z + size];
  const { gallery, bells, tower } = HEIGHT;
  village.fill([x, -5, z], [right, tower, front], Material.stone);
  village.fill([x + 1, 0, z + 1], [right - 1, tower, front - 1], Material.air);
  // Ringers stand on the eastern half, beside the gallery, and the bells hang over all of it.
  village.fill([x + 3, gallery - 1, z + 1], [right - 1, gallery, front - 1], Material.wood);
  village.fill([x + 1, bells - 1, z + 1], [right - 1, bells, front - 1], Material.wood);
  // From the west, on to the nave, and from the gallery.
  village.fill([x, 0, z + 2], [x + 1, 6, z + 4], Material.air);
  village.fill([right - 1, 0, z + 2], [right + 0.5, 6, z + 4], Material.air);
  village.fill([right - 1, gallery, z + 1], [right + 0.5, gallery + 5, z + 3], Material.air);
  village.post([x + 3, 0, z + 4.5], gallery - 1, Material.wood);
  village.ladder([x + 2.5, 0, z + 4.5], [1, 0], gallery);
  // Up through a hatch to the bells.
  village.fill([x + 4, bells - 1, z + 1], [x + 5, bells, z + 2], Material.air);
  village.fill([x + 3.5, gallery, z + 1.5], [x + 4, bells - 1, z + 2], Material.wood);
  village.ladder([x + 4, gallery, z + 1.5], [-1, 0], bells - gallery);
  // Open to all sides, over a low wall that two ladders lead to.
  village.fill([x + 1.5, bells, z], [right - 1.5, tower - 2, front], Material.air);
  village.fill([x, bells, z + 1.5], [right, tower - 2, front - 1.5], Material.air);
  for (const [fromX, fromZ, toX, toZ] of [
    [x + 1.5, z, right - 1.5, z + 0.5],
    [right - 0.5, z + 1.5, right, front - 1.5],
  ] as const) {
    village.fill([fromX, bells, fromZ], [toX, bells + 2, toZ], Material.stone);
  }
  village.ladder([x + 3, 0, front], [0, -1], bells);
  village.ladder([x - 0.5, 0, z + 4], [1, 0], bells);
  village.fill([x + 2.5, tower - 4, z + 2.5], [x + 3.5, tower - 2, z + 3.5], Material.rust);
  village.fill([x + 1, tower - 2, z + 1], [right - 1, tower - 1, front - 1], Material.wood);
  for (let layer = 0; layer < size; layer += 1) {
    const inset = layer / 2;
    village.fill(
      [x + inset, tower + layer * 2, z + inset],
      [right - inset, tower + layer * 2 + 2, front - inset],
      Material.slate,
    );
  }
  village.lamp([x + 1.5, bells + 4, z + 1.5]);
  village.lamp([x + 1, 5, z + 1]);
}

/** Rows with a path between any two of them, and none on the way from the gate to the porch. */
function layGraves(village: Village): void {
  for (let south = 18; south < 32; south += 3.5) {
    for (let east = 10; east < 48; east += 3) {
      const lot = scatter(east * 2, south * 2);
      const isOnTheWay =
        isNear([east, south], [28, 32], 5) || isNear([east, south], [24, 18], 4) || Math.abs(east - 26) < 2;
      const isByTheGate = east > 42 && south > 20 && south < 27;
      if (lot % 5 !== 0 && !isOnTheWay && !isByTheGate) {
        layGrave(village, [east, Math.floor(south)], lot);
      }
    }
  }
}

function layGrave(village: Village, [east, south]: FlatPlace, lot: number): void {
  const stone = lot % 3 === 0 ? Material.slate : Material.stone;
  village.fill([east, 0, south], [east + 1, 2 + (lot % 2), south + 0.5], stone);
  if (lot % 4 === 0) {
    village.fill([east, 3, south], [east + 1, 4, south + 0.5], Material.air);
    village.post([east, 2, south], 1 + (lot % 2), stone);
  }
  village.fill([east, -1, south + 0.5], [east + 1, 0, south + 2], lot % 7 === 0 ? Material.mud : Material.soil);
}

function isNear([x, z]: FlatPlace, [toX, toZ]: FlatPlace, metres: number): boolean {
  return Math.hypot(x - toX, z - toZ) < metres;
}
