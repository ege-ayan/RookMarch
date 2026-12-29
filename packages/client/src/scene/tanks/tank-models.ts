import { Team } from "@rookmarch/shared/team";
import { TankKind } from "@rookmarch/shared/vehicles/tank-kinds";

import type { VehicleModels } from "../solid/fleet.ts";
import { JEEP, LORRY, SIDECAR } from "./cars.ts";
import { SKINK, WIRBELWIND, ZSU_37 } from "./flak-tanks.ts";
import { IS_2 } from "./is-2.ts";
import { PANZER_4 } from "./panzer-4.ts";
import { PERSHING } from "./pershing.ts";
import { SHERMAN } from "./sherman.ts";
import { T_34 } from "./t-34.ts";
import type { TankModel } from "./tank-parts.ts";
import { TIGER } from "./tiger.ts";

export const TANK_MODELS: VehicleModels<TankKind, TankModel> = {
  [TankKind.medium]: { [Team.allies]: SHERMAN, [Team.axis]: PANZER_4, [Team.comintern]: T_34 },
  [TankKind.heavy]: { [Team.allies]: PERSHING, [Team.axis]: TIGER, [Team.comintern]: IS_2 },
  [TankKind.flak]: { [Team.allies]: SKINK, [Team.axis]: WIRBELWIND, [Team.comintern]: ZSU_37 },
  [TankKind.car]: { [Team.allies]: JEEP, [Team.axis]: SIDECAR, [Team.comintern]: LORRY },
};

/** Something about every tank, worked out from its model. */
export function eachTank<Found>(find: (model: TankModel) => Found): VehicleModels<TankKind, Found> {
  const ofKind = (kind: TankKind): Readonly<Record<Team, Found>> => {
    const { [Team.allies]: allies, [Team.axis]: axis, [Team.comintern]: comintern } = TANK_MODELS[kind];
    return { [Team.allies]: find(allies), [Team.axis]: find(axis), [Team.comintern]: find(comintern) };
  };
  return {
    [TankKind.medium]: ofKind(TankKind.medium),
    [TankKind.heavy]: ofKind(TankKind.heavy),
    [TankKind.flak]: ofKind(TankKind.flak),
    [TankKind.car]: ofKind(TankKind.car),
  };
}
