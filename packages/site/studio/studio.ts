import { CATALOGUE, SECTION_IDS } from "@rookmarch/client/armoury/catalogue";
import { Showcase } from "@rookmarch/client/armoury/showcase";
import { colorOf } from "@rookmarch/client/scene/chunks/block-textures";
import type { Area } from "@rookmarch/shared/maps/game-map";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import { Material } from "@rookmarch/shared/world/material";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { pictureOf, planOf } from "../src/addresses.ts";
import { plannedArea } from "../src/plan-area.ts";

/** Takes the pictures of the site in a browser, as `window.studio`. `shoot.ts` opens it and saves them. */
export type Studio = {
  /** The name of every picture, without its ending. */
  names: readonly string[];
  /** Takes one and gives it as the address of a WebP. */
  take: (name: string) => Promise<string>;
};

/** How much is left empty around an exhibit, in pixels. */
const MARGIN = 4;
/** How much lighter or darker the ground gets with every block that it rises. */
const LIGHT = { perBlock: 0.022, slope: 0.09, level: 40, most: 1.2 } as const;
const HIGHEST_BLOCK = 127;

const canvas = document.querySelector("canvas");
if (canvas === null) {
  throw new Error("There is no canvas to take pictures on.");
}
const shots = new Map<string, () => Promise<string>>();
const showcase = openShowcase(canvas);
for (const id of SECTION_IDS) {
  for (const entry of CATALOGUE[id]) {
    shots.set(nameOf(pictureOf(id, entry.id)), () => trimmed(showcase.still(entry.exhibit)));
  }
}
for (const id of MAP_IDS) {
  shots.set(nameOf(planOf(id)), () => Promise.resolve(plan(buildStage(mapOf(id)).world, plannedArea(mapOf(id)))));
}

const studio: Studio = {
  names: Array.from(shots.keys()),
  take: (name) => shots.get(name)?.() ?? Promise.reject(new Error(`There is no picture called ${name}.`)),
};
Object.assign(window, { studio });

/** Where the studio puts a picture, in the folder of all of them and without its ending. */
function nameOf(address: string): string {
  return address.replace("/src/pictures/", "").replace(".webp", "");
}

function openShowcase(stage: HTMLCanvasElement): Showcase {
  const [first] = CATALOGUE.weapons;
  if (first === undefined) {
    throw new Error("The armoury is empty.");
  }
  return new Showcase(stage, first.exhibit);
}

/** Cuts off whatever is empty around an exhibit. */
async function trimmed(address: string): Promise<string> {
  const picture = new Image();
  picture.src = address;
  await picture.decode();
  const { width, height } = picture;
  const context = sheet(width, height);
  context.drawImage(picture, 0, 0);
  const { data } = context.getImageData(0, 0, width, height);
  const filled = Array.from({ length: width * height }, (_, pixel) => pixel).filter(
    (pixel) => (data[pixel * 4 + 3] ?? 0) > 0,
  );
  const columns = filled.map((pixel) => pixel % width);
  const rows = filled.map((pixel) => Math.floor(pixel / width));
  const [left, right] = rangeOf(columns);
  const [top, bottom] = rangeOf(rows);
  const cut = sheet(right - left + 1 + MARGIN * 2, bottom - top + 1 + MARGIN * 2);
  cut.drawImage(picture, MARGIN - left, MARGIN - top);
  return cut.canvas.toDataURL("image/webp", 1);
}

function rangeOf(values: readonly number[]): [least: number, most: number] {
  return values.reduce<[number, number]>(
    ([least, most], value) => [Math.min(least, value), Math.max(most, value)],
    [Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY],
  );
}

/** The world from straight above, a pixel for every block, lit from the north-west. */
function plan(world: VoxelWorld, area: Area): string {
  const [left, north] = [area.x / BLOCK_METRES, area.z / BLOCK_METRES];
  const [width, depth] = [area.width / BLOCK_METRES, area.depth / BLOCK_METRES];
  const context = sheet(width, depth);
  const image = context.createImageData(width, depth);
  const tops = Array.from({ length: width * depth }, (_, place) =>
    topOf(world, left + (place % width), north + Math.floor(place / width)),
  );
  for (const [place, top] of tops.entries()) {
    const [x, z] = [place % width, Math.floor(place / width)];
    const northWest = x === 0 || z === 0 ? top : (tops[place - width - 1] ?? top);
    const rise = Math.max(-3, Math.min(3, top - northWest));
    const light = Math.min(LIGHT.most, 1 + (top - LIGHT.level) * LIGHT.perBlock) + rise * LIGHT.slope;
    const color = colorOf(world.materialAt(left + x, top, north + z)).map((channel) => Math.min(255, channel * light));
    image.data.set([...color, 255], place * 4);
  }
  context.putImageData(image, 0, 0);
  return context.canvas.toDataURL("image/webp", 0.92);
}

function topOf(world: VoxelWorld, x: number, z: number): number {
  let y = HIGHEST_BLOCK;
  while (y > 0 && world.materialAt(x, y, z) === Material.air) {
    y -= 1;
  }
  return y;
}

function sheet(width: number, height: number): CanvasRenderingContext2D {
  const page = document.createElement("canvas");
  page.width = width;
  page.height = height;
  const context = page.getContext("2d");
  if (context === null) {
    throw new Error("This browser cannot draw.");
  }
  return context;
}
