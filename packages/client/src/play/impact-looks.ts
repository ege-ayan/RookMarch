import { Material } from "@rookmarch/shared/world/material";

import type { Burst } from "../scene/effects/effects-view.ts";
import type { Impact } from "./bullets-in-flight.ts";

const BLOOD = "#7d1a16";

const DUST: Readonly<Record<Material, string>> = {
  [Material.air]: "#ffffff",
  [Material.core]: "#5a5a5a",
  [Material.grass]: "#6b7a3c",
  [Material.soil]: "#6a4f35",
  [Material.gravel]: "#9b8a6c",
  [Material.stone]: "#8d8c86",
  [Material.brick]: "#9c4a38",
  [Material.plaster]: "#d8ceb0",
  [Material.wood]: "#8a6238",
  [Material.roofTile]: "#7a3228",
  [Material.concrete]: "#9a9d9e",
  [Material.sandbag]: "#b09a68",
  [Material.foliage]: "#4d6430",
};

export function impactBurst({ place, normal, material }: Impact): Burst {
  const color = material === null ? BLOOD : DUST[material];
  return { place, towards: normal, color, count: 14, size: 0.09, speed: 3.2, seconds: 0.6 };
}
