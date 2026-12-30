const ACT_NAMES = ["Check-In", "Full Board", "Late Departure", "Extended Stay"] as const;

/** What an act of the night is called. They count from 1. */
export function actName(act: number): string {
  return ACT_NAMES[act - 1] ?? "";
}
