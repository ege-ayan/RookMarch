import { CATALOGUE, SECTION_IDS } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { Showcase } from "@rookmarch/client/armoury/showcase";
import { Heights, reliefAt } from "@rookmarch/client/map/relief";
import type { Area } from "@rookmarch/shared/maps/game-map";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { pictureOf, planOf } from "../src/addresses.ts";
import { plannedArea } from "../src/plan-area.ts";

/** Takes the pictures of the site in a browser, as `window.studio`. `shoot.ts` opens it and saves them. */
export type Studio = {
  /** The name of every picture, without its ending. */
  names: readonly string[];
  /** Those of vehicles, of which there are cards. */
  cards: readonly string[];
  /** Takes one and gives it as the address of a WebP. */
  take: (name: string) => Promise<string>;
  /** The same for the cards in the game from which players choose a vehicle. */
  takeCard: (name: string) => Promise<string>;
};

/** How much is left empty around an exhibit, in pixels. */
const MARGIN = 4;

const canvas = document.querySelector("canvas");
if (canvas === null) {
  throw new Error("There is no canvas to take pictures on.");
}
/** Pixels across a card in the game. */
const CARD_WIDTH = 240;
const CARD_QUALITY = 0.8;

const cards = new Map<string, () => Promise<string>>();
const shots = new Map<string, () => Promise<string>>();
const showcase = openShowcase(canvas);
for (const id of SECTION_IDS) {
  for (const entry of CATALOGUE[id]) {
    const name = nameOf(pictureOf(id, entry.id));
    shots.set(name, () => trimmed(showcase.still(entry.exhibit)));
    if (entry.exhibit.type === ExhibitType.tank || entry.exhibit.type === ExhibitType.plane) {
      cards.set(name, () => trimmed(showcase.still(entry.exhibit), CARD_WIDTH));
    }
  }
}
for (const id of MAP_IDS) {
  shots.set(nameOf(planOf(id)), () => Promise.resolve(plan(buildStage(mapOf(id)).world, plannedArea(mapOf(id)))));
}

const studio: Studio = {
  names: Array.from(shots.keys()),
  cards: Array.from(cards.keys()),
  take: (name) => shots.get(name)?.() ?? Promise.reject(new Error(`There is no picture called ${name}.`)),
  takeCard: (name) => cards.get(name)?.() ?? Promise.reject(new Error(`There is no card called ${name}.`)),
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

/** Cuts off whatever is empty around an exhibit, and makes it at most so many pixels wide. */
async function trimmed(address: string, widest = Number.POSITIVE_INFINITY): Promise<string> {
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
  const [across, down] = [right - left + 1 + MARGIN * 2, bottom - top + 1 + MARGIN * 2];
  const scale = Math.min(1, widest / across);
  const cut = sheet(Math.round(across * scale), Math.round(down * scale));
  cut.scale(scale, scale);
  cut.drawImage(picture, MARGIN - left, MARGIN - top);
  return cut.canvas.toDataURL("image/webp", scale < 1 ? CARD_QUALITY : 1);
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
  const heights = new Heights(world);
  for (let pixel = 0; pixel < width * depth; pixel += 1) {
    const [x, z] = [left + (pixel % width), north + Math.floor(pixel / width)];
    image.data.set([...reliefAt(world, heights, [x, z]), 255], pixel * 4);
  }
  context.putImageData(image, 0, 0);
  return context.canvas.toDataURL("image/webp", 0.78);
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
