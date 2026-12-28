import { Material } from "#/world/material.ts";

import type { Grounds } from "../kit/grounds.ts";
import { WALL_THICK } from "../kit/ramparts.ts";
import { scatter } from "../terrain.ts";
import { EDGES } from "./castle.ts";
import { HALL } from "./walls.ts";

/** In blocks: the gallery in the north, the top of the walls, and how far the roof rises above them. */
const HEIGHT = { gallery: 8, eaves: 15, roof: 14 } as const;
/** The sills of the windows at its sides. The dead climb to them, and people do not. */
const WINDOW = { sill: 6, height: 6, wide: 2.5 } as const;

const THICK = WALL_THICK;
/** The four sides of the hall within its walls, in metres. */
const INSIDE = {
  west: HALL.west + THICK,
  east: HALL.east,
  north: EDGES.upper,
  south: EDGES.middle - THICK,
} as const;
const GALLERY_ENDS = INSIDE.north + 5.5;
const RIDGE = (HALL.west + HALL.east + THICK) / 2;

/** Where knights ate, under a roof that has a hole. The generator stands on the dais. Call it once its walls stand. */
export function buildGreatHall(ward: Grounds): void {
  raiseSides(ward);
  layFloor(ward);
  raiseRoof(ward);
  buildGallery(ward);
  setTables(ward);
  lightFire(ward);
  hangBanners(ward);
}

/** The walls of the ward are part of it, and are built higher here. */
function raiseSides(ward: Grounds): void {
  const { west, east, north, south } = INSIDE;
  const outer = { west: HALL.west, east: HALL.east + THICK };
  for (const [from, to] of [
    [
      [outer.west, 9, north],
      [west, HEIGHT.eaves, south],
    ],
    [
      [east, 9, north],
      [outer.east, HEIGHT.eaves, south],
    ],
    [
      [outer.west, 9, south],
      [outer.east, HEIGHT.eaves, south + THICK],
    ],
    [
      [outer.west, 9, north - THICK],
      [outer.east, HEIGHT.eaves, north],
    ],
  ] as const) {
    ward.fill(from, to, Material.stone);
  }
  const { sill, height, wide } = WINDOW;
  for (const [at, wall] of [
    [43.5, HALL.west],
    [50, HALL.west],
    [44.5, HALL.east],
    [57, HALL.east],
  ] as const) {
    ward.fill([wall, sill, at], [wall + THICK, sill + height, at + wide], Material.air);
  }
  // High over the gate ward, where nothing climbs to.
  for (const at of [39, 43, 52, 56]) {
    ward.fill([at, 6, south], [at + 1.5, 13, south + THICK], Material.air);
  }
}

function layFloor(ward: Grounds): void {
  const { west, east, north, south } = INSIDE;
  for (let x = west; x < east; x += 1) {
    for (let z = north; z < south; z += 1) {
      const isDark = (Math.floor(x) + Math.floor(z)) % 2 === 0;
      ward.fill(
        [x, -1, z],
        [Math.min(east, x + 1), 0, Math.min(south, z + 1)],
        isDark ? Material.slate : Material.stone,
      );
    }
  }
}

/** Two blocks aside for every one up. A shell has gone through its eastern side. */
function raiseRoof(ward: Grounds): void {
  const [front, back] = [INSIDE.north - THICK - 0.5, INSIDE.south + THICK + 0.5];
  const half = RIDGE - HALL.west + 1;
  for (let layer = 0; layer < HEIGHT.roof; layer += 1) {
    const [up, aside] = [HEIGHT.eaves + layer, half - layer];
    const [left, right] = [RIDGE - aside, RIDGE + aside];
    for (const end of [INSIDE.north - THICK, INSIDE.south]) {
      ward.fill([left + 1, up, end], [right - 1, up + 1, end + THICK], Material.stone);
    }
    ward.fill([left, up, front], [left + 1.5, up + 1, back], Material.slate);
    ward.fill([right - 1.5, up, front], [right, up + 1, back], Material.slate);
  }
  for (let row = 42; row < 58; row += 0.5) {
    const reach = 5 + (scatter(row * 2, 7) % 5) / 2 - Math.abs(row - 50) * 0.6;
    if (reach > 0) {
      ward.fill([54 - reach, HEIGHT.eaves, row], [54 + reach, HEIGHT.eaves + HEIGHT.roof, row + 0.5], Material.air);
    }
  }
  for (const at of [41, 47, 53, 59]) {
    ward.fill([INSIDE.west, HEIGHT.eaves - 1, at], [INSIDE.east, HEIGHT.eaves, at + 0.5], Material.wood);
    ward.fill([RIDGE - 0.5, HEIGHT.eaves, at], [RIDGE, HEIGHT.eaves + HEIGHT.roof - 1, at + 0.5], Material.wood);
  }
}

/** Over the dais, with stairs at one end and a ladder at the other. */
function buildGallery(ward: Grounds): void {
  const { west, east, north } = INSIDE;
  const up = HEIGHT.gallery;
  ward.fill([west, up - 1, north], [east, up, GALLERY_ENDS], Material.wood);
  ward.fill([west, up, GALLERY_ENDS - 0.5], [east - 2.5, up + 2, GALLERY_ENDS], Material.wood);
  ward.fill([west + 1, up, GALLERY_ENDS - 0.5], [west + 2, up + 2, GALLERY_ENDS], Material.air);
  for (const at of [west + 1, 42, 47.5, 53, east - 3]) {
    ward.fill([at, 0, GALLERY_ENDS - 1], [at + 0.5, up - 1, GALLERY_ENDS - 0.5], Material.wood);
  }
  ward.fill([west + 1, 0, GALLERY_ENDS - 0.5], [west + 2, up - 1, GALLERY_ENDS], Material.wood);
  ward.ladder([west + 1, 0, GALLERY_ENDS], [0, -1], up);
  for (let step = 0; step < up; step += 1) {
    const south = GALLERY_ENDS + (up - step) * 0.8;
    ward.fill([east - 2.5, 0, south - 0.8], [east, step + 1, south], Material.wood);
  }
  ward.lamp([40, up + 4, north]);
  ward.lamp([55, up + 4, north]);
  ward.lamp([47.5, up - 2, north + 3]);
}

/** Two long ones with benches, and a way between them. */
function setTables(ward: Grounds): void {
  for (const [table, from, to] of [
    [41.5, 47, 55],
    [51.5, 44, 53],
  ] as const) {
    ward.fill([table, 1, from], [table + 1.5, 2, to], Material.wood);
    for (const end of [from + 0.5, to - 1]) {
      ward.fill([table + 0.5, 0, end], [table + 1, 1, end + 0.5], Material.wood);
    }
    for (const bench of [table - 1, table + 2]) {
      ward.fill([bench, 0, from + 0.5], [bench + 0.5, 1, to - 0.5], Material.wood);
    }
    ward.lamp([table + 0.5, 2, (from + to) / 2]);
  }
  for (const [x, z] of [
    [42, 49],
    [53, 48],
    [47.5, 58],
  ] as const) {
    ward.fill([x - 0.5, 10, z - 0.5], [x + 1, 11, z + 1], Material.rust);
    ward.lamp([x, 9, z]);
    ward.post([x, 11, z], HEIGHT.eaves - 11, Material.metal);
  }
}

/** A hearth in the southern wall that one could roast an ox in. */
function lightFire(ward: Grounds): void {
  const { south } = INSIDE;
  ward.fill([45.5, 0, south - 1], [51, 7, south], Material.sootyBrick);
  ward.fill([46.5, 0, south - 1], [50, 5, south - 0.5], Material.air);
  ward.fill([46.5, 0, south - 0.5], [50, 1, south], Material.wood);
  ward.fill([47, 1, south - 0.5], [49.5, 3, south], Material.lamp);
  ward.fill([47, 7, south - 1], [49.5, HEIGHT.eaves, south], Material.sootyBrick);
}

function hangBanners(ward: Grounds): void {
  const { west, east } = INSIDE;
  for (const at of [47.5, 53.5]) {
    ward.fill([west, 7, at], [west + 0.5, 14, at + 1.5], Material.cloth);
  }
  ward.fill([east - 0.5, 7, 54.8], [east, 14, 56.2], Material.cloth);
}
