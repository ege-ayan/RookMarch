import { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import type { VehicleModels } from "../solid/fleet.ts";
import { SKINK, WIRBELWIND, ZSU_37 } from "./flak-tanks.ts";
import { IS_2, PERSHING, TIGER } from "./heavy-tanks.ts";
import { PANZER_4, SHERMAN, T_34 } from "./medium-tanks.ts";
import type { TankPart } from "./tank-parts.ts";

export const TANK_MODELS: VehicleModels<TankKind, TankPart> = {
  [TankKind.medium]: { [Team.allies]: SHERMAN, [Team.axis]: PANZER_4, [Team.comintern]: T_34 },
  [TankKind.heavy]: { [Team.allies]: PERSHING, [Team.axis]: TIGER, [Team.comintern]: IS_2 },
  [TankKind.flak]: { [Team.allies]: SKINK, [Team.axis]: WIRBELWIND, [Team.comintern]: ZSU_37 },
};
