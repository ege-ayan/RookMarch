import { TRIESTE } from "@rookmarch/shared/maps/trieste/trieste";
import { describe } from "vitest";

import { checkLargeBattlefield, checkMemory } from "./checks.ts";

describe("Trieste", () => {
  checkMemory(TRIESTE);
  checkLargeBattlefield(TRIESTE);
});
