import { Climate } from "@rookmarch/shared/maps/game-map";

/** The colours of the land around a map, and of the air above it. */
export type ClimateLook = {
  haze: string;
  /** As in the world of blocks, where that ends. */
  common: string;
  fields: readonly string[];
  woods: readonly string[];
  /** The edge of the world of blocks. */
  rim: string;
};

const GRASS = "#6a743e";

const SUMMER: ClimateLook = {
  haze: "#b9b38f",
  common: GRASS,
  // Meadows, corn, stubble and ploughed soil.
  fields: [GRASS, "#727c44", "#9a8a4c", "#8d8450", "#7a6444", "#667040"],
  woods: ["#46582c", "#3f5128", "#4d6031"],
  rim: "#70583c",
};

export const CLIMATE_LOOKS: Readonly<Record<Climate, ClimateLook>> = {
  [Climate.summer]: SUMMER,
  [Climate.smoke]: {
    ...SUMMER,
    haze: "#a9a496",
    fields: [GRASS, "#6f7046", "#7f7650", "#75694b", "#665a42", "#626441"],
  },
  [Climate.desert]: {
    haze: "#dcc89c",
    common: "#c4ac7a",
    fields: ["#c4ac7a", "#bfa672", "#c9b283", "#b99f6c", "#c4ac7a", "#b59a68"],
    woods: ["#7d7a45"],
    rim: "#b0986a",
  },
};
