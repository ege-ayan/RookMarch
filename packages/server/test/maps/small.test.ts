import { CROSSROADS } from "@rookmarch/shared/maps/crossroads";
import { VAUCLAIR_MILL } from "@rookmarch/shared/maps/vauclair-mill/vauclair-mill";
import { describe } from "vitest";

import { checkBattlefield, checkMemory } from "./checks.ts";

describe("Crossroads", () => {
  checkMemory(CROSSROADS);
  checkBattlefield(CROSSROADS);
});

describe("Vauclair Mill", () => {
  checkMemory(VAUCLAIR_MILL);
});
