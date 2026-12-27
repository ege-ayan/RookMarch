import type { Stock } from "@rookmarch/shared/vehicles/arrival";
import { isSameModel, type VehicleModel } from "@rookmarch/shared/vehicles/vehicle-model";

/** One vehicle of a team. Nobody sees it before somebody comes in it. */
export type Kept = {
  model: VehicleModel;
  /** Whether somebody could come in it now. */
  isReady: boolean;
  /** Ticks until then. Null while it is in the field. */
  waitTicks: number | null;
};

/** What there is of each model. */
export function stocksOf(vehicles: readonly Kept[], tick: number): Stock[] {
  const models = vehicles
    .map(({ model }) => model)
    .filter((model, index, all) => all.findIndex((other) => isSameModel(model, other)) === index);
  return models.map((model) => {
    const same = vehicles.filter((vehicle) => isSameModel(vehicle.model, model));
    const waits = same.flatMap(({ isReady, waitTicks }) => (isReady || waitTicks === null ? [] : [waitTicks]));
    return {
      model,
      ready: same.filter(({ isReady }) => isReady).length,
      total: same.length,
      nextAt: waits.length === 0 ? null : tick + Math.min(...waits),
    };
  });
}
