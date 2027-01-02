import { Find } from "@rookmarch/shared/last-stand/finds";

import type { Outline } from "../icons/outline.ts";
import { BANDAGE, BOTTLE, BULLET } from "../icons/pixel-icons.ts";
import { BANDOLIER, BOOT, COFFEE, CROWBAR, PLIERS, TOOLBOX, VEST } from "../icons/stand-icons.ts";

export const FIND_ICONS: Readonly<Record<Find, Outline>> = {
  [Find.vest]: VEST,
  [Find.boots]: BOOT,
  [Find.coffee]: COFFEE,
  [Find.steelCores]: BULLET,
  [Find.flask]: BOTTLE,
  [Find.bandolier]: BANDOLIER,
  [Find.pliers]: PLIERS,
  [Find.toolbox]: TOOLBOX,
  [Find.crowbar]: CROWBAR,
  [Find.bandages]: BANDAGE,
};
