import { STALINGRAD } from "@rookmarch/shared/maps/stalingrad/stalingrad";
import { describe } from "vitest";

import { checkLargeBattlefield, checkMemory } from "./checks.ts";

describe("Stalingrad", () => {
  checkMemory(STALINGRAD);
  checkLargeBattlefield(STALINGRAD);
});
