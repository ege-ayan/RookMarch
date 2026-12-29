import { SectionId } from "@rookmarch/client/armoury/catalogue";
import { slugOf } from "@rookmarch/client/armoury/slug";
import { TRADE_NAMES } from "@rookmarch/client/hud/weapon-names";
import type { Trade } from "@rookmarch/shared/combat/loadouts";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";

export const GAME = "https://play.rookmarch.party/";
export const ORIGIN = "https://rookmarch.party";
/** The path of the first page. */
export const HOME = "/";

/** The studio draws them, for the website and for the game. */
export const ICONS = {
  svg: "/icon.svg",
  ico: "/favicon.ico",
  touch: "/apple-touch-icon.png",
  small: "/icon-192.png",
  large: "/icon-512.png",
} as const;

/** Under which part of the site each section of the armoury is found. */
const SECTION_PATHS: Readonly<Record<SectionId, string>> = {
  [SectionId.weapons]: "/weapons/",
  [SectionId.equipment]: "/equipment/",
  [SectionId.loadouts]: "/loadouts/",
  [SectionId.tanks]: "/vehicles/tanks/",
  [SectionId.aircraft]: "/vehicles/aircraft/",
  [SectionId.guns]: "/vehicles/guns/",
  [SectionId.dead]: "/night-shift/",
};

/** Where the page of an entry of the armoury is. */
export function pathOf(section: SectionId, id: string): string {
  return `${SECTION_PATHS[section]}${id}/`;
}

/** The picture that the studio has taken of it. */
export function pictureOf(section: SectionId, id: string): string {
  return `/src/pictures/exhibits/${section}/${id}.webp`;
}

export function scene(name: string): string {
  return `/src/pictures/scenes/${name}.webp`;
}

/** The name of a map in an address: El Guettar is found under `el-guettar`. */
export function mapSlug(id: MapId): string {
  return slugOf(mapOf(id).name);
}

export function mapPath(id: MapId): string {
  return `/maps/${mapSlug(id)}/`;
}

/** Every block of a map from above, a pixel each. */
export function planOf(id: MapId): string {
  return `/src/pictures/plans/${mapSlug(id)}.webp`;
}

/** A loadout has one page for all three uniforms. */
export function loadoutPath(trade: Trade): string {
  return `/loadouts/${slugOf(TRADE_NAMES[trade])}/`;
}
