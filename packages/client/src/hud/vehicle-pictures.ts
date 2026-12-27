import type { VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

import { slugOf } from "../armoury/slug.ts";
import { vehicleName } from "./vehicle-names.ts";

/** Taken by the studio of the website, whose pictures show the same models. */
const PICTURES = import.meta.glob<string>("./pictures/*.webp", { eager: true, query: "?url", import: "default" });

/** The address of a picture of a vehicle. */
export function vehiclePicture(model: VehicleModel): string {
  return PICTURES[`./pictures/${slugOf(vehicleName(model))}.webp`] ?? "";
}
