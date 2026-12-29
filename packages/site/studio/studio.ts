import { CATALOGUE, SECTION_IDS } from "@rookmarch/client/armoury/catalogue";
import { ExhibitType } from "@rookmarch/client/armoury/exhibit";
import { Showcase } from "@rookmarch/client/armoury/showcase";
import { Heights, reliefAt } from "@rookmarch/client/map/relief";
import { ARSENAL } from "@rookmarch/shared/combat/arsenal";
import { STORES } from "@rookmarch/shared/combat/loadouts";
import { type Area, MapId } from "@rookmarch/shared/maps/game-map";
import { MAP_IDS, mapOf } from "@rookmarch/shared/maps/maps";
import { buildStage } from "@rookmarch/shared/maps/stage";
import { Mode } from "@rookmarch/shared/rules";
import { TEAMS } from "@rookmarch/shared/team";
import { BLOCK_METRES } from "@rookmarch/shared/world/dimensions";
import type { VoxelWorld } from "@rookmarch/shared/world/voxel-world";

import { mapSlug, pictureOf, planOf, scene } from "../src/addresses.ts";
import { plannedArea } from "../src/plan-area.ts";

/** Takes the pictures of the site in a browser, as `window.studio`. `shoot.ts` opens it and saves them. */
export type Studio = {
  /** The name of every picture, without its ending. */
  names: readonly string[];
  /** The same for the small ones in the game, from which players choose. */
  cards: readonly string[];
  /** Takes one and gives it as the address of a WebP. */
  take: (name: string) => Promise<string>;
  takeCard: (name: string) => Promise<string>;
};

/** How much is left empty around an exhibit, in pixels. */
const MARGIN = 4;

const canvas = document.querySelector("canvas");
if (canvas === null) {
  throw new Error("There is no canvas to take pictures on.");
}
/** Pixels across the small pictures in the game. */
const CARD_WIDTHS = { vehicle: 240, weapon: 200, scene: 320 } as const;
const CARD_QUALITY = 0.8;
/** Blades are drawn upright, and lie almost flat on a card. In radians. */
const BLADE_TURN = 1.25;

/** What stands for each map and each game where players choose one. */
const SCENES: readonly (readonly [card: string, scene: string])[] = [
  [mapCard(MapId.stalingrad), "stalingrad"],
  [mapCard(MapId.elGuettar), "guettar"],
  [mapCard(MapId.berlin), "berlin"],
  [mapCard(MapId.mortain), "mortain"],
  [mapCard(MapId.prokhorovka), "prokhorovka"],
  [mapCard(MapId.trieste), "trieste"],
  [mapCard(MapId.vauclairMill), "mill-yard"],
  [mapCard(MapId.hollenfels), "hollenfels"],
  [mapCard(MapId.saltgrave), "saltgrave"],
  [`games/${Mode.battle}`, "mortain-square"],
  [`games/${Mode.zones}`, "flag"],
  [`games/${Mode.night}`, "horde"],
];

/** Whatever somebody can put into their loadout. */
const ISSUED = new Set<number>(TEAMS.flatMap((team) => Object.values(STORES[team]).flat()));

const cards = new Map<string, () => Promise<string>>();
const shots = new Map<string, () => Promise<string>>();
const showcase = openShowcase(canvas);
for (const id of SECTION_IDS) {
  for (const entry of CATALOGUE[id]) {
    const name = nameOf(pictureOf(id, entry.id));
    shots.set(name, () => trimmed(showcase.still(entry.exhibit)));
    const { exhibit } = entry;
    if (exhibit.type === ExhibitType.tank || exhibit.type === ExhibitType.plane) {
      cards.set(`vehicles/${entry.id}`, () => trimmed(showcase.still(exhibit), CARD_WIDTHS.vehicle));
    }
    if ((exhibit.type === ExhibitType.weapon || exhibit.type === ExhibitType.equipment) && ISSUED.has(exhibit.weapon)) {
      const isBlade = ARSENAL[exhibit.weapon].isBlade;
      const isFromTheSide = exhibit.type === ExhibitType.weapon && !isBlade;
      cards.set(`weapons/${entry.id}`, () => {
        return trimmed(showcase.still(exhibit, isFromTheSide), CARD_WIDTHS.weapon, isBlade ? BLADE_TURN : 0);
      });
    }
  }
}
for (const [card, name] of SCENES) {
  cards.set(card, () => shrunken(scene(name), CARD_WIDTHS.scene));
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

function mapCard(id: MapId): string {
  return `maps/${mapSlug(id)}`;
}

/** The middle of a picture of the site, twice as wide as it is high and so many pixels across. */
async function shrunken(address: string, width: number): Promise<string> {
  const picture = new Image();
  picture.src = address;
  await picture.decode();
  const height = width / 2;
  const context = sheet(width, height);
  context.imageSmoothingQuality = "high";
  const down = (picture.height / picture.width) * width;
  context.drawImage(picture, 0, (height - down) / 2, width, down);
  return context.canvas.toDataURL("image/webp", CARD_QUALITY);
}

/** Turns an exhibit, cuts off whatever is empty around it, and makes it at most so many pixels wide. */
async function trimmed(address: string, widest = Number.POSITIVE_INFINITY, turn = 0): Promise<string> {
  const image = new Image();
  image.src = address;
  await image.decode();
  const { width, height } = image;
  const context = sheet(width, height);
  context.translate(width / 2, height / 2);
  context.rotate(turn);
  context.drawImage(image, -width / 2, -height / 2);
  const picture = context.canvas;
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
