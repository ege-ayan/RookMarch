import { MORTAIN } from "@rookmarch/shared/maps/mortain/mortain";
import { describe } from "vitest";

import { checkLargeBattlefield, checkMemory } from "./checks.ts";

describe("Mortain", () => {
  checkMemory(MORTAIN);
  checkLargeBattlefield(MORTAIN);
});
