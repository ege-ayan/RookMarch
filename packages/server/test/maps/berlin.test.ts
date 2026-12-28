import { BERLIN } from "@rookmarch/shared/maps/berlin/berlin";
import { describe } from "vitest";

import { checkLargeBattlefield, checkMemory } from "./checks.ts";

describe("Berlin", () => {
  checkMemory(BERLIN);
  checkLargeBattlefield(BERLIN);
});
