import { FULL_HEALTH } from "@rookmarch/shared/combat/soldier";
import { BANDAGED_HEALTH, PLATES, StrongholdKind } from "@rookmarch/shared/strongholds";

import type { Outline } from "../icons/outline.ts";
import { ARMS, BANDAGE, MAST, PLATE } from "../icons/pixel-icons.ts";

/** What each of them is called, and what everybody has of it while their team holds it. */
export const STRONGHOLDS: Readonly<Record<StrongholdKind, { name: string; effect: string; icon: Outline }>> = {
  [StrongholdKind.hospital]: {
    name: "Hospital",
    effect: `${FULL_HEALTH + BANDAGED_HEALTH} health for the whole team`,
    icon: BANDAGE,
  },
  [StrongholdKind.armoury]: { name: "Armoury", effect: `${PLATES} plates for the whole team`, icon: PLATE },
  [StrongholdKind.armsDealer]: {
    name: "Arms dealer",
    effect: "A magazine and a utility more for the whole team",
    icon: ARMS,
  },
  [StrongholdKind.radioMast]: {
    name: "Radio mast",
    effect: "Tells the whole team where the enemies are",
    icon: MAST,
  },
};
