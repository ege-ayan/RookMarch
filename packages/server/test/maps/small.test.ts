import { VAUCLAIR_MILL } from "@rookmarch/shared/maps/vauclair-mill/vauclair-mill";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { describe } from "vitest";

import { checkBattlefield, checkMemory } from "./checks.ts";

describe("the village of the tests", () => {
  checkMemory(VILLAGE);
  checkBattlefield(VILLAGE);
});

describe("Vauclair Mill", () => {
  checkMemory(VAUCLAIR_MILL);
});
