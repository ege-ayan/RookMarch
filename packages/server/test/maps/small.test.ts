import { HOTEL_MORGENRUH } from "@rookmarch/shared/maps/hotel-morgenruh/hotel-morgenruh";
import { VILLAGE } from "@rookmarch/shared/testing/village";
import { describe } from "vitest";

import { checkBattlefield, checkMemory } from "./checks.ts";

describe("the village of the tests", () => {
  checkMemory(VILLAGE);
  checkBattlefield(VILLAGE);
});

describe("Hotel Morgenruh", () => {
  checkMemory(HOTEL_MORGENRUH);
});
