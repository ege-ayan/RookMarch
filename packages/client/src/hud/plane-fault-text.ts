import { type PlaneFault, PlanePart } from "@rookmarch/shared/vehicles/plane-faults";

const NAMES: Readonly<Record<PlaneFault, string>> = {
  [PlanePart.leftWing]: "Left wing gone",
  [PlanePart.rightWing]: "Right wing gone",
  [PlanePart.engine]: "Losing oil",
  [PlanePart.tail]: "Tail shot up",
};

/** What a pilot is told of a broken part, with the seconds that an engine without oil has left. */
export function planeFaultText(fault: PlaneFault, seconds: number | null): string {
  if (seconds === null) {
    return NAMES[fault];
  }
  return seconds === 0 ? "Engine dead" : `${NAMES[fault]} ${seconds}`;
}
