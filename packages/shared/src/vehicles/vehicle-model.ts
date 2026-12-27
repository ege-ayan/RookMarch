import type { Team } from "../team.ts";
import type { PlaneKind } from "./plane-kinds.ts";
import { VehicleKind } from "./seats.ts";
import type { TankKind } from "./tank-kinds.ts";

/** What a vehicle is, whoever has it now. `make` is the side that built it. */
export type VehicleModel =
  | { type: typeof VehicleKind.tank; kind: TankKind; make: Team }
  | { type: typeof VehicleKind.plane; kind: PlaneKind; make: Team };

export function isSameModel(one: VehicleModel, other: VehicleModel): boolean {
  return one.type === other.type && one.kind === other.kind && one.make === other.make;
}

export function tankModel({ kind, make }: { kind: TankKind; make: Team }): VehicleModel {
  return { type: VehicleKind.tank, kind, make };
}

export function planeModel({ kind, make }: { kind: PlaneKind; make: Team }): VehicleModel {
  return { type: VehicleKind.plane, kind, make };
}
