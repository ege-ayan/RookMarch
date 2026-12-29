import type { HandWeapon, ThrownWeapon } from "@rookmarch/shared/combat/arsenal";
import type { MapId } from "@rookmarch/shared/maps/game-map";
import { mapOf } from "@rookmarch/shared/maps/maps";
import type { Mode } from "@rookmarch/shared/rules";
import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import { slugOf } from "../armoury/slug.ts";
import { vehicleName } from "../hud/vehicle-names.ts";
import { WEAPON_NAMES } from "../hud/weapon-names.ts";

/** Taken by the studio of the website, whose pictures show the same models. They are files, as few are seen at first. */
const PICTURES = import.meta.glob<string>("./*/*.webp", { eager: true, query: "?url&no-inline", import: "default" });

export const ALL_PICTURES: readonly string[] = Object.values(PICTURES);

export function vehiclePicture(model: VehicleModel): string {
  return addressOf("vehicles", vehicleName(model));
}

/** Of something that somebody can put into their loadout. */
export function weaponPicture(weapon: HandWeapon | ThrownWeapon): string {
  return addressOf("weapons", WEAPON_NAMES[weapon]);
}

export function mapPicture(id: MapId): string {
  return addressOf("maps", mapOf(id).name);
}

export function gamePicture(mode: Mode): string {
  return addressOf("games", mode);
}

function addressOf(folder: string, name: string): string {
  return PICTURES[`./${folder}/${slugOf(name)}.webp`] ?? "";
}
