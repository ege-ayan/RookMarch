import type { PlaneKind } from "./plane-kinds.ts";
import { VehicleKind } from "./seats.ts";
import type { TankKind } from "./tank-kinds.ts";
import type { VehicleModel } from "./vehicle-model.ts";

/** What a player wants to come back in. Null for coming back on foot. */
export type Arrival =
  { type: typeof VehicleKind.tank; kind: TankKind } | { type: typeof VehicleKind.plane; kind: PlaneKind } | null;

/** What a team has of one of its vehicles. None of them stands about: they are there once somebody comes in one. */
export type Stock = {
  model: VehicleModel;
  /** How many somebody could come in now. */
  ready: number;
  total: number;
  /** The tick at which there is one more, null while all others are in the field. */
  nextAt: number | null;
};

export function arrivalIn(model: VehicleModel): NonNullable<Arrival> {
  return model.type === VehicleKind.tank
    ? { type: model.type, kind: model.kind }
    : { type: model.type, kind: model.kind };
}

export function isArrivalIn({ type, kind }: VehicleModel, arrival: Arrival): boolean {
  return arrival !== null && arrival.type === type && arrival.kind === kind;
}
