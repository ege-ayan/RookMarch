import { EL_GUETTAR } from "@rookmarch/shared/maps/el-guettar/el-guettar";
import { describe } from "vitest";

import { checkLargeBattlefield, checkMemory } from "./checks.ts";

describe("El Guettar", () => {
  checkMemory(EL_GUETTAR);
  checkLargeBattlefield(EL_GUETTAR);
});
