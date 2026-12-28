/** What each hour of the night is called, from eight in the evening on. */
const HOUR_NAMES = [
  "The lamps are lit",
  "Evensong",
  "High water",
  "The guns wake",
  "Midnight flight",
  "The stoke hole",
  "Blue storm",
  "The tall hour",
  "First frost",
  "The miller's hour",
] as const;

/** `hour` is from 1 on. */
export function hourName(hour: number): string {
  return HOUR_NAMES[hour - 1] ?? "";
}
