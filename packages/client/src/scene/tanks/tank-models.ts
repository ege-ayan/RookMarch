import { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import type { VehicleModels } from "../solid/fleet.ts";
import { SKINK, WIRBELWIND } from "./flak-tanks.ts";
import { PERSHING, TIGER } from "./heavy-tanks.ts";
import { PANZER_4, SHERMAN } from "./medium-tanks.ts";
import type { TankPart } from "./tank-parts.ts";

export const TANK_MODELS: VehicleModels<TankKind, TankPart> = {
  [TankKind.medium]: { [Team.allies]: SHERMAN, [Team.axis]: PANZER_4 },
  [TankKind.heavy]: { [Team.allies]: PERSHING, [Team.axis]: TIGER },
  [TankKind.flak]: { [Team.allies]: SKINK, [Team.axis]: WIRBELWIND },
};
