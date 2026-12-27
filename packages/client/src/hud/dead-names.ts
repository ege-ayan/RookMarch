import { ZombieKind } from "@rookmarch/shared/night/zombie-kinds";

type DeadName = { name: string; hint: string };

const NOBODY: DeadName = { name: "The dead", hint: "" };

/** What the largest of the dead are called, and what to do about them. */
export const HEAVY_NAMES: Readonly<Record<ZombieKind, DeadName>> = {
  [ZombieKind.shambler]: NOBODY,
  [ZombieKind.jogger]: NOBODY,
  [ZombieKind.sprinter]: NOBODY,
  [ZombieKind.drowned]: NOBODY,
  [ZombieKind.howler]: NOBODY,
  [ZombieKind.leaper]: NOBODY,
  [ZombieKind.doorman]: NOBODY,
  [ZombieKind.ox]: { name: "The Ox", hint: "Step aside when it charges, and shoot the lantern on its back" },
  [ZombieKind.oldIron]: { name: "Old Iron", hint: "Blow its plates off, or shoot the furnace on its back" },
};
