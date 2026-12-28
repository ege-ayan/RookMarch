import { PROKHOROVKA } from "@rookmarch/shared/maps/prokhorovka/prokhorovka";
import { describe } from "vitest";

import { checkLargeBattlefield, checkMemory } from "./checks.ts";

describe("Prokhorovka", () => {
  checkMemory(PROKHOROVKA);
  checkLargeBattlefield(PROKHOROVKA);
});
