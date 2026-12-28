import { Material } from "#/world/material.ts";

import { scatter } from "../terrain.ts";
import { layFoundation } from "./house.ts";
import type { Plot } from "./plot.ts";
import { Roof, raiseRoof } from "./roofs.ts";
import { type Wear, wearDown } from "./wear.ts";

export type TownhouseLook = {
  storeys: number;
  walls: Material;
  /** Its foot, its corners and what frames its windows. */
  trim: Material;
  roof: Roof;
  tiles: Material;
  /** A shop has wide windows on the ground floor, and an awning. */
  isShop?: boolean;
  hasBalconies?: boolean;
  wear: Wear;
};

/** From one floor to the next, in blocks. */
const STOREY = 6;
/** The stairs lie behind the right end of the front, in a well of their own. */
const WELL = 4;
const ROOM = 14;
const DOOR = { width: 4, height: 5 } as const;
const WINDOW_EVERY = 5;

/**
 * A house of a town, at least 14 blocks wide and 20 deep, with as many floors as one likes. All of them can be walked to by
 * its stairs, and a flat roof too. It has a door in its front and one in its back.
 */
export function buildTownhouse(plot: Plot, look: TownhouseLook): void {
  const { width, depth } = plot;
  const top = look.storeys * STOREY;
  layFoundation(plot, Material.concrete);
  plot.fill([0, 0, -1], [width, top + 8, depth + 1], Material.air);
  plot.fill([0, 0, 0], [width, top, depth], look.walls);
  plot.fill([1, 0, 1], [width - 1, top, depth - 1], Material.air);
  for (let storey = 0; storey < look.storeys; storey += 1) {
    furnishStorey(plot, look, storey);
  }
  dressFront(plot, look, top);
  const high = raiseRoof(plot, look, top);
  climbStairs(plot, look.storeys, look.roof === Roof.flat);
  cutEntrances(plot, look);
  wearDown(plot, look.wear, { top, roof: high, storey: STOREY });
}

/** A floor with its walls, doors, windows and whatever stands in its rooms. */
function furnishStorey(plot: Plot, look: TownhouseLook, storey: number): void {
  const { width, depth } = plot;
  const floor = storey * STOREY;
  if (storey > 0) {
    plot.fill([1, floor - 1, 1], [width - 1, floor, depth - 1], Material.wood);
  }
  plot.fill([1, floor + STOREY - 1, 1], [width - 1, floor + STOREY, depth - 1], Material.wood);
  cutWindows(plot, look, storey);
  // The well of the stairs, and walls between rooms with a door in turns at the front and at the back.
  const inner = width - 1 - WELL;
  const middle = Math.floor(depth / 2);
  plot.fill([inner, floor, 1], [inner + 1, floor + STOREY - 1, depth - 1], look.walls);
  // Flights begin at the front on every other floor, and end at the back: whoever goes on has to walk around them.
  const doors = storey % 2 === 0 ? [1, depth - 4] : [middle - 2];
  for (const door of doors) {
    plot.fill([inner, floor, door], [inner + 1, floor + DOOR.height, door + 3], Material.air);
  }
  for (let along = ROOM; along < inner - 5; along += ROOM) {
    plot.fill([along, floor, 1], [along + 1, floor + STOREY - 1, depth - 1], Material.plaster);
    const door = storey % 2 === 0 ? 3 : depth - 7;
    plot.fill([along, floor, door], [along + 1, floor + DOOR.height, door + 4], Material.air);
  }
  for (let along = 1; along < inner - 4; along += ROOM) {
    furnishRoom(plot, [along, floor], scatter(plot.seed + along, storey));
  }
}

function cutWindows(plot: Plot, { trim, hasBalconies = false }: TownhouseLook, storey: number): void {
  const { width, depth } = plot;
  const sill = storey * STOREY + 1;
  for (let along = 2; along < width - 3; along += WINDOW_EVERY) {
    for (const back of [0, depth - 1]) {
      plot.fill([along - 1, sill, back], [along + 3, sill + 4, back + 1], trim);
      plot.fill([along, sill + (storey === 0 ? 1 : 0), back], [along + 2, sill + 3, back + 1], Material.air);
    }
    const isBalcony = hasBalconies && storey > 0 && (Math.floor(along / WINDOW_EVERY) + storey) % 2 === 0;
    if (isBalcony) {
      plot.fill([along - 1, sill - 2, -2], [along + 3, sill - 1, 0], Material.concrete);
      plot.fill([along - 1, sill - 1, -2], [along + 3, sill, -1], Material.metal);
      plot.fill([along, sill - 1, 0], [along + 2, sill + 3, 1], Material.air);
    }
  }
}

/** A plinth, a line at every floor, corners, and a cornice that stands out under the roof. */
function dressFront(plot: Plot, { trim }: TownhouseLook, top: number): void {
  const { width, depth } = plot;
  for (const back of [0, depth - 1]) {
    for (let level = STOREY; level < top; level += STOREY) {
      plot.fill([0, level - 1, back], [width, level, back + 1], trim);
    }
    for (const along of [0, width - 1]) {
      plot.column(along, back, [0, top], trim);
    }
  }
  plot.fill([0, top - 1, -1], [width, top, 0], trim);
  plot.fill([0, top - 1, depth], [width, top, depth + 1], trim);
}

/** Flights that turn back on themselves, one over the other. */
function climbStairs(plot: Plot, storeys: number, leadsToRoof: boolean): void {
  const { width, depth } = plot;
  const [from, to] = [width - WELL, width - 1];
  const starts = [3, depth - 4 - STOREY];
  for (let storey = 0; storey < storeys - (leadsToRoof ? 0 : 1); storey += 1) {
    const floor = storey * STOREY;
    const start = starts[storey % 2] ?? 3;
    plot.fill([from, floor + STOREY - 1, start - 1], [to, floor + STOREY, start + STOREY], Material.air);
    for (let step = 0; step < STOREY; step += 1) {
      plot.fill([from, floor, start + step], [to, floor + step + 1, start + step + 1], Material.concrete);
    }
  }
}

function cutEntrances(plot: Plot, { trim, isShop = false, walls }: TownhouseLook): void {
  const { width, depth } = plot;
  const along = Math.min(6, Math.floor((width - WELL) / 2) - 1);
  for (const back of [0, depth - 1]) {
    plot.fill([along - 1, 0, back], [along + DOOR.width + 1, DOOR.height + 1, back + 1], trim);
    plot.fill([along, 0, back], [along + DOOR.width, DOOR.height, back + 1], Material.air);
  }
  if (!isShop) {
    return;
  }
  for (let from = 1; from + 4 < width - WELL; from += 6) {
    const isDoor = from < along + DOOR.width + 1 && from + 4 > along - 1;
    if (!isDoor) {
      plot.fill([from, 1, 0], [from + 4, 4, 1], Material.air);
      plot.fill([from - 1, 4, 0], [from + 5, 5, 1], walls);
    }
  }
  plot.fill([1, 5, -3], [width - WELL, 6, 0], plot.seed % 3 === 0 ? Material.cloth : Material.wood);
}

/** Along the walls, so that nobody runs into anything on their way from door to door. */
function furnishRoom(plot: Plot, [along, floor]: readonly [number, number], luck: number): void {
  const { depth } = plot;
  const far = depth - 2;
  switch (luck % 5) {
    case 0:
      // A bed and a wardrobe.
      plot.fill([along, floor, far - 3], [along + 2, floor + 1, far + 1], Material.cloth);
      plot.fill([along + 10, floor, far], [along + 12, floor + 4, far + 1], Material.wood);
      return;
    case 1:
      plot.fill([along + 9, floor, 6], [along + 12, floor + 2, 8], Material.wood);
      plot.fill([along, floor, 1], [along + 1, floor + 3, 3], Material.brick);
      return;
    case 2:
      // Shelves along the wall.
      plot.fill([along, floor, 8], [along + 1, floor + 4, far - 2], Material.wood);
      return;
    case 3:
      plot.fill([along, floor, 5], [along + 1, floor + 2, 9], Material.metal);
      plot.fill([along + 9, floor, far - 1], [along + 12, floor + 2, far + 1], Material.wood);
      return;
    default:
      plot.fill([along + 9, floor, far - 3], [along + 11, floor + 1 + (luck % 2), far - 1], Material.rubble);
  }
}
