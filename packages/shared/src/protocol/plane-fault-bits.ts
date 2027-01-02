import { PLANE_FAULTS, type PlaneFault, type PlaneFaults, PlanePart } from "../vehicles/plane-faults.ts";

/** What is broken in an aircraft, in one byte. */
export function faultBits(faults: PlaneFaults): number {
  return PLANE_FAULTS.reduce((bits, fault) => (faults[fault] ? bits | (1 << fault) : bits), 0);
}

export function faultsFrom(bits: number): PlaneFaults {
  const isBroken = (fault: PlaneFault): boolean => (bits & (1 << fault)) !== 0;
  return {
    [PlanePart.leftWing]: isBroken(PlanePart.leftWing),
    [PlanePart.rightWing]: isBroken(PlanePart.rightWing),
    [PlanePart.engine]: isBroken(PlanePart.engine),
    [PlanePart.tail]: isBroken(PlanePart.tail),
  };
}
