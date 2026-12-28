import { Climate } from "@rookmarch/shared/maps/game-map";
import { Material } from "@rookmarch/shared/world/material";

import type { Repaint } from "./chunks/block-textures.ts";
import type { Air } from "./sun/sun.ts";

/** The colours of the land around a map, and of the air above it. */
export type ClimateLook = {
  haze: string;
  air: Air;
  /** As in the world of blocks, where that ends. */
  common: string;
  fields: readonly string[];
  woods: readonly string[];
  /** The edge of the world of blocks. */
  rim: string;
  /** Materials that look different there. */
  repaint?: Repaint;
  isSnowing?: boolean;
  /** What the clouds are seen through. White where it is left out. */
  clouds?: string;
  night: NightAir;
};

/** The air of a battle by night. `moonlight` is what a white wall looks like in it. */
export type NightAir = { haze: string; air: Air; moonlight: string };

const CLEAR_NIGHT: NightAir = {
  haze: "#1d2738",
  air: { zenith: "#070b18", glow: "#2c3444", shade: 0.75 },
  moonlight: "#8093b6",
};

const GRASS = "#6a743e";

const SUMMER: ClimateLook = {
  haze: "#c3bf9f",
  air: { zenith: "#6d95b8", glow: "#6b5a34", shade: 1 },
  common: GRASS,
  // Meadows, corn, stubble and ploughed soil.
  fields: [GRASS, "#727c44", "#9a8a4c", "#8d8450", "#7a6444", "#667040"],
  woods: ["#46582c", "#3f5128", "#4d6031"],
  rim: "#70583c",
  night: CLEAR_NIGHT,
};

export const CLIMATE_LOOKS: Readonly<Record<Climate, ClimateLook>> = {
  [Climate.summer]: SUMMER,
  [Climate.smoke]: {
    ...SUMMER,
    haze: "#a9a496",
    air: { zenith: "#7c8790", glow: "#59422a", shade: 0.8 },
    fields: [GRASS, "#6f7046", "#7f7650", "#75694b", "#665a42", "#626441"],
    // The sky over a burning town.
    night: { haze: "#3a2820", air: { zenith: "#0c0a10", glow: "#2e2a2c", shade: 0.6 }, moonlight: "#a69a9e" },
  },
  [Climate.desert]: {
    haze: "#dcc89c",
    air: { zenith: "#7fa3b8", glow: "#6b542c", shade: 1 },
    common: "#c4ac7a",
    fields: ["#c4ac7a", "#bfa672", "#c9b283", "#b99f6c", "#c4ac7a", "#b59a68"],
    woods: ["#7d7a45"],
    rim: "#b0986a",
    night: { ...CLEAR_NIGHT, haze: "#222a3e", moonlight: "#838fac" },
  },
  [Climate.winter]: {
    haze: "#a9b6c4",
    air: { zenith: "#74869c", glow: "#3a3a3c", shade: 0.7 },
    common: "#dfe6ec",
    fields: ["#dfe6ec", "#d8e0e8", "#e4eaef", "#d2dbe4", "#dbe3ea"],
    woods: ["#5c6f6c", "#53665f", "#74868a", "#8b9ba1"],
    rim: "#8a8c8e",
    repaint: new Map([
      // Needles, frozen earth and trodden snow on it.
      [Material.foliage, [48, 68, 60]],
      [Material.soil, [104, 92, 80]],
      [Material.mud, [112, 104, 98]],
      [Material.gravel, [150, 150, 150]],
    ]),
    isSnowing: true,
    clouds: "#b4c4e4",
    night: { haze: "#28344a", air: { zenith: "#0a1020", glow: "#262c38", shade: 0.6 }, moonlight: "#6c7c98" },
  },
};
